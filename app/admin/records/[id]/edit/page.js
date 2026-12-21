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
    "SELECT id,full_name,to_char(dob,'YYYY-MM-DD') AS dob,phone,community,address,emergency_name,emergency_relationship,emergency_phone,status,notes,number_of_children,children_names,gender,emergency_priority,occupation,denomination FROM widows WHERE id=$1 AND archived=false",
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
