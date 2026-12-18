import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { AdminShell, RecordForm } from '../../components';
export default async function NewRecord() {
  const user = await requireUser();
  return (
    <AdminShell active="records" email={user.email}>
      <div className="admin-content form-content">
        <Link className="back-link" href="/admin/records">
          <ArrowLeft size={16} /> Back to records
        </Link>
        <div className="admin-page-head">
          <div>
            <div className="eyebrow">
              <span /> NEW REGISTRATION
            </div>
            <h1>Add a beneficiary.</h1>
            <p>Every detail helps us provide more thoughtful care.</p>
          </div>
        </div>
        <RecordForm />
      </div>
    </AdminShell>
  );
}
