import Link from 'next/link';
import {
  ArrowUpRight,
  UsersRound,
  UserRound,
  HeartHandshake,
  CalendarDays,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatBeneficiaryId } from '@/lib/beneficiary-id';
import { AdminShell } from './components';
export const dynamic = 'force-dynamic';
export default async function Dashboard() {
  const user = await requireUser();
  const [stats, recent] = await Promise.all([
    db().query(
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE status='Active')::int AS active, count(*) FILTER (WHERE created_at >= date_trunc('month',now()))::int AS monthly, count(*) FILTER (WHERE emergency_priority IN ('Urgent','Critical'))::int AS emergency FROM widows WHERE archived=false`
    ),
    db().query(
      "SELECT w.id,w.full_name,w.denomination,w.status,to_char(w.created_at,'DD Mon YYYY') AS added,EXISTS(SELECT 1 FROM beneficiary_photos p WHERE p.widow_id=w.id) AS has_photo FROM widows w WHERE w.archived=false ORDER BY w.created_at DESC LIMIT 5"
    ),
  ]);
  const s = stats.rows[0];
  return (
    <AdminShell email={user.email}>
      <div className="admin-content">
        <div className="admin-page-head">
          <div>
            <div className="eyebrow">
              <span /> YOUR MINISTRY AT A GLANCE
            </div>
            <h1>Welcome back.</h1>
            <p>Here’s a look at the care your community is building.</p>
          </div>
          <Link className="button button-dark" href="/admin/records/new">
            <Plus size={17} /> Add a beneficiary
          </Link>
        </div>
        <div className="stats-grid">
          <div className="stat-card">
            <span>
              <UsersRound size={20} /> TOTAL BENEFICIARIES
            </span>
            <strong>{s.total}</strong>
            <small>Registered records</small>
          </div>
          <div className="stat-card">
            <span>
              <HeartHandshake size={20} /> ACTIVE CASES
            </span>
            <strong>{s.active}</strong>
            <small>Currently receiving support</small>
          </div>
          <div className="stat-card">
            <span>
              <CalendarDays size={20} /> NEW THIS MONTH
            </span>
            <strong>{s.monthly}</strong>
            <small>New registrations</small>
          </div>
        </div>
        <Link className="emergency-banner" href="/admin/records?priority=any">
          <strong>{s.emergency}</strong>
          <span>
            Beneficiaries flagged for urgent or critical response
            <br />
            <small>View priority records →</small>
          </span>
        </Link>
        <div className="table-panel">
          <div className="table-heading">
            <div>
              <h2>Recent registrations</h2>
              <p>The latest additions to your community.</p>
            </div>
            <Link href="/admin/records">
              View all records <ArrowRight size={16} />
            </Link>
          </div>
          {recent.rows.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>NAME</th>
                    <th>DENOMINATION</th>
                    <th>STATUS</th>
                    <th>DATE ADDED</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {recent.rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="dashboard-beneficiary">
                          <Link
                            href={`/admin/records/${r.id}`}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="dashboard-avatar"
                          >
                            {r.has_photo ? (
                              <img
                                src={`/api/records/${r.id}/photo`}
                                alt=""
                                width={42}
                                height={42}
                              />
                            ) : (
                              <UserRound size={21} />
                            )}
                          </Link>
                          <div>
                            <Link className="table-name" href={`/admin/records/${r.id}`}>
                              {r.full_name}
                            </Link>
                            <small className="table-id">{formatBeneficiaryId(r.id)}</small>
                          </div>
                        </div>
                      </td>
                      <td>{r.denomination || '—'}</td>
                      <td>
                        <span className="status-pill">{r.status}</span>
                      </td>
                      <td>{r.added}</td>
                      <td>
                        <Link href={`/admin/records/${r.id}`}>
                          <ArrowUpRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <UsersRound size={30} />
              <h3>Your community starts here.</h3>
              <p>New beneficiary records will appear in this space.</p>
              <Link href="/admin/records/new">Add your first record →</Link>
            </div>
          )}
        </div>
        <div className="admin-reminder">
          <span>✳</span>
          <p>
            <b>Every record represents a life.</b>
            <br />
            Thank you for handling their information with care.
          </p>
        </div>
      </div>
    </AdminShell>
  );
}
