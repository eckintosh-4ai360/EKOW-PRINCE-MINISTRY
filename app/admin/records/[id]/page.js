import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Pencil, FileDown, Heart, ChevronDown } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ageFromDob } from '@/lib/records';
import { formatBeneficiaryId } from '@/lib/beneficiary-id';
import { AdminShell, RecordActions, ArchiveRecordButton } from '../../components';
import SmsForm from './sms-form';
export const dynamic = 'force-dynamic';
export default async function Profile({ params }) {
  const user = await requireUser(),
    { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [result, assistance, attachments, smsHistory] = await Promise.all([
    db().query(
      "SELECT w.*,to_char(w.dob,'YYYY-MM-DD') AS date_of_birth,to_char(w.created_at,'DD Mon YYYY') AS registered,EXISTS(SELECT 1 FROM beneficiary_photos p WHERE p.widow_id=w.id) AS has_photo FROM widows w WHERE w.id=$1 AND w.archived=false",
      [id]
    ),
    db().query(
      "SELECT *,to_char(assistance_date,'DD Mon YYYY') AS date FROM assistance WHERE widow_id=$1 ORDER BY assistance_date DESC, id DESC",
      [id]
    ),
    db().query(
      "SELECT id,filename,to_char(created_at,'DD Mon YYYY') AS date FROM attachments WHERE widow_id=$1 ORDER BY created_at DESC",
      [id]
    ),
    db().query(
      "SELECT id,status,provider_reference,to_char(created_at AT TIME ZONE 'Africa/Accra','DD Mon YYYY HH24:MI') AS date FROM sms_attempts WHERE widow_id=$1 ORDER BY created_at DESC LIMIT 20",
      [id]
    ),
  ]);
  if (!result.rowCount) notFound();
  const r = result.rows[0];
  await db().query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
    user.id,
    'Viewed record',
    id,
  ]);
  return (
    <AdminShell active="records" email={user.email}>
      <div className="admin-content">
        <Link className="back-link" href="/admin/records">
          <ArrowLeft size={16} /> Back to records
        </Link>
        <div className="admin-page-head profile-head">
          <div className="profile-identity">
            {r.has_photo && (
              <img
                className="profile-photo"
                src={`/api/records/${id}/photo`}
                alt={`Profile photo of ${r.full_name}`}
              />
            )}
            <div>
              <div className="eyebrow">
                <span /> BENEFICIARY PROFILE · {formatBeneficiaryId(r.id)}
              </div>
              <h1>{r.full_name}</h1>
              <p>
                Registered {r.registered} <span className="status-pill">{r.status}</span>
              </p>
            </div>
          </div>
          <div className="profile-controls">
            <ArchiveRecordButton id={id} name={r.full_name} />
            <Link href={`/admin/records/${id}/edit`} className="button button-outline">
              <Pencil size={16} /> Edit record
            </Link>
          </div>
        </div>
        <div className="profile-grid">
          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <span>PERSONAL DETAILS</span>
                <h2>About {r.full_name.split(' ')[0]}</h2>
              </div>
            </div>
            <dl className="details-grid">
              <div>
                <dt>Date of birth</dt>
                <dd>{r.date_of_birth}</dd>
              </div>
              <div>
                <dt>Age</dt>
                <dd>{ageFromDob(r.date_of_birth)} years</dd>
              </div>
              <div>
                <dt>Gender</dt>
                <dd>{['Female', 'Male'].includes(r.gender) ? r.gender : 'Update required'}</dd>
              </div>
              <div>
                <dt>Emergency priority</dt>
                <dd>{r.emergency_priority}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{r.phone}</dd>
              </div>
              <div>
                <dt>Occupation</dt>
                <dd>{r.occupation || '—'}</dd>
              </div>
              <div>
                <dt>Denomination</dt>
                <dd>{r.denomination || '—'}</dd>
              </div>
              <div>
                <dt>Community</dt>
                <dd>{r.community || '—'}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{r.address || '—'}</dd>
              </div>
              <div>
                <dt>Number of children</dt>
                <dd>{r.number_of_children ?? 'Not recorded'}</dd>
              </div>
              <div>
                <dt>Children’s names</dt>
                <dd>{r.children_names?.length ? r.children_names.join(', ') : 'Not recorded'}</dd>
              </div>
            </dl>
          </section>
          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <span>EMERGENCY CONTACT</span>
                <h2>A trusted person</h2>
              </div>
            </div>
            <dl className="details-grid">
              <div>
                <dt>Name</dt>
                <dd>{r.emergency_name}</dd>
              </div>
              <div>
                <dt>Relationship</dt>
                <dd>{r.emergency_relationship || '—'}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{r.emergency_phone}</dd>
              </div>
            </dl>
          </section>
        </div>
        {r.notes && (
          <section className="form-panel notes-panel">
            <div className="panel-heading">
              <div>
                <span>PRIVATE</span>
                <h2>Internal notes</h2>
              </div>
            </div>
            <p>{r.notes}</p>
          </section>
        )}
        <details className="benefits-accordion">
          <summary>
            <span className="benefits-title">
              <span>SUPPORT PROVIDED</span>
              <strong>Benefits history</strong>
              <small>
                {assistance.rowCount}{' '}
                {assistance.rowCount === 1 ? 'benefit recorded' : 'benefits recorded'}
              </small>
            </span>
            <ChevronDown className="benefits-chevron" size={20} />
          </summary>
          <div className="benefits-content">
            <section className="benefits-list">
              <h3>Support received</h3>
              {assistance.rowCount ? (
                assistance.rows.map((a) => (
                  <div className="history-item" key={a.id}>
                    <span>
                      <Heart size={16} />
                    </span>
                    <div>
                      <b>{a.type}</b>
                      <small>{a.date}</small>
                      {a.description && <p>{a.description}</p>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted">No benefits recorded yet.</p>
              )}
            </section>
            <RecordActions id={id} kind="assistance" />
          </div>
        </details>
        <section className="form-panel sms-panel">
          <div className="panel-heading">
            <div>
              <span>COMMUNICATION</span>
              <h2>SMS messages</h2>
              <p>Send a message to the phone number on this profile.</p>
            </div>
          </div>
          <div className="sms-grid">
            <SmsForm id={id} name={r.full_name} phone={r.phone} />
            <div>
              <h3>Recent attempts</h3>
              {smsHistory.rowCount ? (
                smsHistory.rows.map((s) => (
                  <div className="sms-history" key={s.id}>
                    <strong>
                      {s.status === 'submitted'
                        ? 'Submitted — delivery unconfirmed'
                        : s.status === 'rejected'
                          ? 'Not accepted'
                          : 'Result unknown'}
                    </strong>
                    <small>
                      {s.date} GMT
                      {s.provider_reference ? ` · mNotify reference: ${s.provider_reference}` : ''}
                    </small>
                  </div>
                ))
              ) : (
                <p className="muted">No SMS attempts yet.</p>
              )}
            </div>
          </div>
        </section>
        <div className="profile-grid">
          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <span>PRIVATE FILES</span>
                <h2>Documents & photos</h2>
              </div>
            </div>
            {attachments.rowCount ? (
              attachments.rows.map((a) => (
                <a className="attachment-item" href={`/api/attachments/${a.id}`} key={a.id}>
                  <FileDown size={17} />
                  <span>
                    {a.filename}
                    <small>{a.date}</small>
                  </span>
                  ↓
                </a>
              ))
            ) : (
              <p className="muted">No files uploaded yet.</p>
            )}
          </section>
          <RecordActions id={id} kind="upload" />
        </div>
      </div>
    </AdminShell>
  );
}
