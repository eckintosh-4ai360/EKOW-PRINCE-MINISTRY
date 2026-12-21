import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { AdminShell, RecordForm } from '../../../components';
export const dynamic = 'force-dynamic';
export default async function EditRecord({ params }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const result = await db().query(
    "SELECT w.id,w.full_name,to_char(w.dob,'YYYY-MM-DD') AS dob,w.phone,w.community,w.address,w.emergency_name,w.emergency_relationship,w.emergency_phone,w.status,w.notes,w.number_of_children,w.children_names,w.gender,w.emergency_priority,w.occupation,w.denomination,EXISTS(SELECT 1 FROM beneficiary_photos p WHERE p.widow_id=w.id) AS has_photo FROM widows w WHERE w.id=$1 AND w.archived=false",
    [id]
  );
  if (!result.rowCount) notFound();
  return (
    <AdminShell active="records" email={user.email}>
      <div className="admin-content form-content">
        <Link className="back-link" href={`/admin/records/${id}`}>
          <ArrowLeft size={16} /> Back to profile
        </Link>
        <div className="admin-page-head">
          <div>
            <div className="eyebrow">
              <span /> UPDATE DETAILS
            </div>
            <h1>Edit record.</h1>
            <p>Keep this beneficiary’s information up to date.</p>
          </div>
        </div>
        <RecordForm record={result.rows[0]} />
      </div>
    </AdminShell>
  );
}
