import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { submitBeneficiarySms } from '@/lib/mnotify-server';

export async function POST(request, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ message: 'Invalid request origin.' }, { status: 403 });
  const { id } = await params;
  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid message.' }, { status: 400 });
  }
  if (
    !/^\d+$/.test(id) ||
    !input ||
    typeof input.message !== 'string' ||
    typeof input.expected_phone !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      input.request_id || ''
    )
  )
    return NextResponse.json({ message: 'Invalid message request.' }, { status: 400 });
  const message = input.message.trim();
  if (!message || message.length > 480)
    return NextResponse.json(
      { message: 'Enter a message of up to 480 characters.' },
      { status: 400 }
    );
  const record = await db().query('SELECT phone FROM widows WHERE id=$1 AND archived=false', [id]);
  if (!record.rowCount)
    return NextResponse.json({ message: 'Beneficiary not found.' }, { status: 404 });
  if (input.expected_phone !== record.rows[0].phone)
    return NextResponse.json(
      { message: 'The phone number has changed. Reload the profile before sending.' },
      { status: 409 }
    );
  const rawPhone = String(record.rows[0].phone).trim();
  if (!/^[+\d\s().-]+$/.test(rawPhone))
    return NextResponse.json(
      {
        message: 'Update the beneficiary’s phone number to a valid Ghanaian number before sending.',
      },
      { status: 400 }
    );
  const digits = rawPhone.replace(/[\s().-]/g, '');
  const recipient = /^(?:\+?233)\d{9}$/.test(digits) ? `0${digits.replace(/^\+?233/, '')}` : digits;
  if (!/^0\d{9}$/.test(recipient))
    return NextResponse.json(
      {
        message: 'Update the beneficiary’s phone number to a valid Ghanaian number before sending.',
      },
      { status: 400 }
    );
  const attempt = await db().query(
    "INSERT INTO sms_attempts (id,widow_id,requested_by,status) VALUES ($1,$2,$3,'pending') ON CONFLICT DO NOTHING RETURNING id",
    [input.request_id, id, user.id]
  );
  if (!attempt.rowCount)
    return NextResponse.json(
      {
        status: 'unknown',
        message:
          'This request has already been attempted. Check SMS history and the mNotify dashboard before trying again.',
      },
      { status: 409 }
    );
  let result;
  try {
    result = await submitBeneficiarySms(recipient, message);
  } catch {
    result = { status: 'unknown' };
  }
  try {
    await db().query(
      'UPDATE sms_attempts SET status=$1,provider_reference=$2,updated_at=now() WHERE id=$3',
      [result.status, result.reference || null, input.request_id]
    );
    await db().query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
      user.id,
      `SMS ${result.status}`,
      id,
    ]);
  } catch {
    return NextResponse.json(
      {
        status: 'unknown',
        message:
          'The result could not be recorded. Check the mNotify dashboard before trying again.',
      },
      { status: 503 }
    );
  }
  if (result.status === 'submitted')
    return NextResponse.json({
      status: 'submitted',
      message: 'mNotify accepted the message. Delivery to the phone is not yet confirmed.',
    });
  if (result.status === 'rejected')
    return NextResponse.json(
      {
        status: 'rejected',
        message:
          result.reason === 'settings'
            ? 'Check the saved mNotify settings and server encryption key.'
            : 'mNotify did not accept the message. Check the phone number, sender approval and account balance.',
      },
      { status: 422 }
    );
  return NextResponse.json(
    {
      status: 'unknown',
      message: 'The sending result is unknown. Check the mNotify dashboard before trying again.',
    },
    { status: 503 }
  );
}
