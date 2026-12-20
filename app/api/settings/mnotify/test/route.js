import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { checkSenderStatus } from '@/lib/mnotify-server';

export async function POST(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const result = await checkSenderStatus();
    return NextResponse.json(result, {
      status: result.ok ? 200 : 400,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Unable to connect to mNotify. Check your settings and try again.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
