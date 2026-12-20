import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { AdminShell } from '../components';
import EventForm from './event-form';
export const dynamic = 'force-dynamic';
export default async function Events() {
  const user = await requireUser();
  const events = await db().query(
    "SELECT id,title,to_char(event_date,'YYYY-MM-DD') AS event_date,location,details,published FROM outreach_events ORDER BY event_date DESC,id DESC"
  );
  return (
    <AdminShell active="events" email={user.email}>
      <div className="admin-content">
        <div className="admin-page-head">
          <div>
            <div className="eyebrow">
              <span /> MINISTRY UPDATES
            </div>
            <h1>Events & news.</h1>
            <p>Manage upcoming events and choose which appear on the website.</p>
          </div>
        </div>
        <EventForm />
        <div className="events-admin-list">
          <h2>Saved events</h2>
          {events.rowCount ? (
            events.rows.map((event) => (
              <details className="form-panel event-editor" key={event.id}>
                <summary>
                  <strong>{event.title}</strong>
                  <span>
                    {event.event_date} · {event.published ? 'Published' : 'Draft'}
                  </span>
                </summary>
                <EventForm
                  key={`${event.id}-${event.title}-${event.event_date}-${event.location}-${event.details}-${event.published}`}
                  event={event}
                />
              </details>
            ))
          ) : (
            <div className="form-panel muted">No events added yet.</div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
