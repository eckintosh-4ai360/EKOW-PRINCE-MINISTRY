import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export async function POST(request, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { id } = await params;
  const form = await request.formData();
  const file = form.get('file');
  if (
    !/^\d+$/.test(id) ||
    !file ||
    typeof file === 'string' ||
    !allowed.includes(file.type) ||
    file.size === 0 ||
    file.size > 5 * 1024 * 1024
  )
    return NextResponse.json(
      { error: 'Choose a JPG, PNG, WebP or PDF file up to 5 MB.' },
      { status: 400 }
    );
  const client = await db().connect();
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const signatures = {
      'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
      'image/png': (b) => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
      'image/webp': (b) =>
        b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP',
      'application/pdf': (b) => b.subarray(0, 5).toString() === '%PDF-',
    };
    if (!signatures[file.type](bytes))
      return NextResponse.json(
        { error: 'The file does not match its declared type.' },
        { status: 400 }
      );
    await client.query('BEGIN');
    const result = await client.query(
      'INSERT INTO attachments (widow_id,filename,content_type,data,created_by) SELECT id,$2,$3,$4,$5 FROM widows WHERE id=$1 AND archived=false RETURNING id',
      [id, file.name.slice(0, 200), file.type, bytes, user.id]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    await client.query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
      user.id,
      'Uploaded attachment',
      id,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return NextResponse.json({ error: 'Unable to upload file.' }, { status: 500 });
  } finally {
    client.release();
  }
}
