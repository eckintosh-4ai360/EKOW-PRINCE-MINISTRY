import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { validOrigin } from '@/lib/auth';
export async function POST(request) {
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  (await cookies()).delete('epm_session');
  return NextResponse.json({ ok: true });
}
