import Link from 'next/link';
import { Plus, Search, Download, ArrowUpRight } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ageFromDob } from '@/lib/records';
import { formatBeneficiaryId, parseBeneficiaryId } from '@/lib/beneficiary-id';
import { AdminShell, ArchiveRecordButton } from '../components';
export const dynamic = 'force-dynamic';
export default async function Records({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = String(params.q || '').slice(0, 200);
  const status = String(params.status || '');
  const archived = params.view === 'archived';
  const priority = ['Urgent', 'Critical'].includes(params.priority)
    ? params.priority
    : params.priority === 'any'
      ? 'any'
      : '';
  const missingGender = params.gender === 'missing';
  const beneficiaryId = parseBeneficiaryId(q);
  const result = await db().query(
    `SELECT id,full_name,to_char(dob,'YYYY-MM-DD') AS dob,phone,community,status,emergency_priority FROM widows WHERE archived=$3 AND ($1='' OR full_name ILIKE '%'||$1||'%' OR phone ILIKE '%'||$1||'%' OR community ILIKE '%'||$1||'%' OR notes ILIKE '%'||$1||'%' OR id::text=$4) AND ($2='' OR status=$2) AND ($5='' OR ($5='any' AND emergency_priority IN ('Urgent','Critical')) OR emergency_priority=$5) AND (NOT $6::boolean OR gender NOT IN ('Female','Male') OR gender IS NULL) ORDER BY CASE emergency_priority WHEN 'Critical' THEN 0 WHEN 'Urgent' THEN 1 ELSE 2 END, full_name`,
    [q, status, archived, beneficiaryId, priority, missingGender]
  );
  return (
    <AdminShell active="records" email={user.email}>
      <div className="admin-content">
        <div className="admin-page-head">
          <div>
            <div className="eyebrow">
              <span /> PEOPLE FIRST
            </div>
            <h1>Widow records.</h1>
            <p>Manage the people and stories at the heart of our work.</p>
          </div>
          <Link className="button button-dark" href="/admin/records/new">
            <Plus size={17} /> Add a beneficiary
          </Link>
        </div>
        <div className="table-panel">
          <div className="table-heading">
            <div>
              <h2>
                {archived ? 'Archived records' : 'Beneficiaries'}{' '}
                <span className="count-badge">{result.rowCount}</span>
              </h2>
              <p>
                {archived
                  ? 'Deleted records can be restored here.'
                  : 'Search and manage beneficiary records.'}
              </p>
            </div>
            <div className="export-links">
              <Link href={archived ? '/admin/records' : '/admin/records?view=archived'}>
                {archived ? 'Active records' : 'Archived records'}
              </Link>
              {!archived && (
                <>
                  <a href="/api/export?format=excel">
                    <Download size={15} /> Excel
                  </a>
                  <a href="/api/export?format=pdf">
                    <Download size={15} /> PDF
                  </a>
                </>
              )}
            </div>
          </div>
          <form className="search-bar">
            {archived && <input type="hidden" name="view" value="archived" />}
            <div>
              <Search size={18} />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search name, ID, phone, community or notes"
              />
            </div>
            <select name="status" defaultValue={status}>
              <option value="">All statuses</option>
              <option>Active</option>
              <option>Under review</option>
              <option>Temporarily inactive</option>
              <option>No longer receiving support</option>
            </select>
            <select name="priority" defaultValue={priority} aria-label="Emergency priority">
              <option value="">All priorities</option>
              <option value="any">Needs response</option>
              <option>Urgent</option>
              <option>Critical</option>
            </select>
            <select
              name="gender"
              defaultValue={missingGender ? 'missing' : ''}
              aria-label="Gender information"
            >
              <option value="">All gender records</option>
              <option value="missing">Needs gender update</option>
            </select>
            <button>Search</button>
          </form>
          {result.rowCount ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>NAME / ID</th>
                    <th>AGE</th>
                    <th>PHONE</th>
                    <th>COMMUNITY</th>
                    <th>STATUS</th>
                    <th>PRIORITY</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        {archived ? (
                          <span className="table-name">{r.full_name}</span>
                        ) : (
                          <Link className="table-name" href={`/admin/records/${r.id}`}>
                            {r.full_name}
                          </Link>
                        )}
                        <small className="table-id">{formatBeneficiaryId(r.id)}</small>
                      </td>
                      <td>{ageFromDob(r.dob)}</td>
                      <td>{r.phone}</td>
                      <td>{r.community || '—'}</td>
                      <td>
                        <span className="status-pill">{r.status}</span>
                      </td>
                      <td>
                        {r.emergency_priority === 'None' ? (
                          '—'
                        ) : (
                          <span className="priority-pill">{r.emergency_priority}</span>
                        )}
                      </td>
                      <td>
                        {archived ? (
                          <ArchiveRecordButton id={r.id} name={r.full_name} restore />
                        ) : (
                          <Link href={`/admin/records/${r.id}`} aria-label={`View ${r.full_name}`}>
                            <ArrowUpRight size={16} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>
                {archived
                  ? 'No archived records found.'
                  : 'No records found. Try a different search or add a beneficiary.'}
              </p>
            </div>
          )}
        </div>
        <p className="privacy-foot">
          🔒 Records are private and intended for authorised staff only.
        </p>
      </div>
    </AdminShell>
  );
}
