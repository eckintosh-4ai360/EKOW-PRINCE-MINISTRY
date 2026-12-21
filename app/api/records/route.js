import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateRecord } from '@/lib/records';
import { readProfilePhoto } from '@/lib/profile-photo';

export async function POST(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });

  let input, photo;
  try {
    if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
      const form = await request.formData();
      input = JSON.parse(form.get('record'));
      const file = form.get('profile_photo');
      if (file) {
        photo = await readProfilePhoto(file);
        if (photo.error) return NextResponse.json({ error: photo.error }, { status: 400 });
      }
    } else {
      input = await request.json();
    }
  } catch {
    return NextResponse.json({ error: 'Invalid registration data.' }, { status: 400 });
  }
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return NextResponse.json({ error: 'Invalid registration data.' }, { status: 400 });
  const { clean: d, error } = validateRecord(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO widows (full_name,dob,phone,community,address,emergency_name,emergency_relationship,emergency_phone,status,notes,created_by,number_of_children,children_names,gender,emergency_priority,occupation,denomination) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
      [
        d.full_name,
        d.dob,
        d.phone,
        d.community,
        d.address,
        d.emergency_name,
        d.emergency_relationship,
        d.emergency_phone,
        d.status,
        d.notes,
        user.id,
        d.number_of_children,
        d.children_names,
        d.gender,
        d.emergency_priority,
        d.occupation,
        d.denomination,
      ]
    );
    const id = result.rows[0].id;
    if (photo)
      await client.query(
        'INSERT INTO beneficiary_photos (widow_id,content_type,data,created_by) VALUES ($1,$2,$3,$4)',
        [id, photo.contentType, photo.data, user.id]
      );
    await client.query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
      user.id,
      'Created record',
      id,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ id });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return NextResponse.json({ error: 'Unable to save record.' }, { status: 500 });
  } finally {
    client.release();
  }
}
