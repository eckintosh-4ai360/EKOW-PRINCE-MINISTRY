import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { createSession, validOrigin } from '@/lib/auth';

export async function POST(request) {
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const { email, password } = await request.json();
    const result = await db().query('SELECT * FROM users WHERE email = $1 AND active = true', [
      String(email || '')
        .trim()
        .toLowerCase(),
    ]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(String(password || ''), user.password_hash)))
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    await createSession(user);
    await db().query('INSERT INTO audit_logs (user_id, action) VALUES ($1, $2)', [
      user.id,
      'Signed in',
    ]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'Unable to sign in. Check the server configuration.' },
      { status: 500 }
    );
  }
}
