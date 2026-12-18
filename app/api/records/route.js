import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateRecord } from '@/lib/records';
export async function POST(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { clean: d, error } = validateRecord(await request.json());
  if (error) return NextResponse.json({ error }, { status: 400 });
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(`INSERT INTO widows (full_name,dob,phone,community,address,emergency_name,emergency_relationship,emergency_phone,status,notes,created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`, [d.full_name,d.dob,d.phone,d.community,d.address,d.emergency_name,d.emergency_relationship,d.emergency_phone,d.status,d.notes,user.id]);
    await client.query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [user.id,'Created record',result.rows[0].id]);
    await client.query('COMMIT');
    return NextResponse.json({ id: result.rows[0].id });
  } catch (e) { await client.query('ROLLBACK'); console.error(e); return NextResponse.json({ error: 'Unable to save record.' }, { status: 500 }); } finally { client.release(); }
}
