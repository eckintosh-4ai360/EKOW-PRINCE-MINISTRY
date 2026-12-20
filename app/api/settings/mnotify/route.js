import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { encryptApiKey } from '@/lib/mnotify-server';

export async function PUT(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid settings.' }, { status: 400 });
  }
  if (
    !input ||
    typeof input !== 'object' ||
    typeof input.sender_id !== 'string' ||
    typeof input.api_key !== 'string'
  ) {
    return NextResponse.json({ error: 'Enter a valid sender ID and API key.' }, { status: 400 });
  }
  const sender = input.sender_id.trim();
  const apiKey = input.api_key.trim();
  if (!sender || Array.from(sender).length > 11 || /[\x00-\x1f\x7f]/.test(sender)) {
    return NextResponse.json(
      { error: 'Enter a sender ID of 1 to 11 characters.' },
      { status: 400 }
    );
  }
  if (apiKey.length > 1024 || /[\x00-\x1f\x7f]/.test(apiKey)) {
    return NextResponse.json({ error: 'Enter a valid API key.' }, { status: 400 });
  }
  let encrypted;
  try {
    if (apiKey) encrypted = encryptApiKey(apiKey);
  } catch {
    return NextResponse.json(
      { error: 'Server encryption is not configured. Contact your administrator.' },
      { status: 503 }
    );
  }
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT id FROM mnotify_settings WHERE id=true FOR UPDATE');
    if (!existing.rowCount && !encrypted) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'Enter the API key when setting up mNotify.' },
        { status: 400 }
      );
    }
    if (existing.rowCount && !encrypted) {
      await client.query(
        'UPDATE mnotify_settings SET sender_id=$1,updated_by=$2,updated_at=now() WHERE id=true',
        [sender, user.id]
      );
    } else {
      await client.query(
        `INSERT INTO mnotify_settings (id,sender_id,api_key_ciphertext,api_key_iv,api_key_tag,updated_by) VALUES (true,$1,$2,$3,$4,$5)
        ON CONFLICT (id) DO UPDATE SET sender_id=EXCLUDED.sender_id,api_key_ciphertext=EXCLUDED.api_key_ciphertext,api_key_iv=EXCLUDED.api_key_iv,api_key_tag=EXCLUDED.api_key_tag,updated_by=EXCLUDED.updated_by,updated_at=now()`,
        [sender, encrypted.ciphertext, encrypted.iv, encrypted.tag, user.id]
      );
    }
    await client.query('INSERT INTO audit_logs (user_id,action) VALUES ($1,$2)', [
      user.id,
      'Updated mNotify settings',
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    await client.query('ROLLBACK');
    return NextResponse.json({ error: 'Unable to save settings.' }, { status: 500 });
  } finally {
    client.release();
  }
}
