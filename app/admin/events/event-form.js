'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function EventForm({ event }) {
  const router = useRouter();
  const [data, setData] = useState(
    event || { title: '', event_date: '', location: '', details: '', published: false }
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(event ? `/api/events/${event.id}` : '/api/events', {
        method: event ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error);
        return;
      }
      if (!event)
        setData({ title: '', event_date: '', location: '', details: '', published: false });
      router.refresh();
    } catch {
      setError('Unable to save event. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-panel event-form" onSubmit={submit}>
      <h2>{event ? 'Edit event' : 'Add an upcoming event'}</h2>
      <div className="form-grid">
        <label>
          Event title{' '}
          <input
            value={data.title}
            maxLength={150}
            onChange={(e) => setData({ ...data, title: e.target.value })}
            required
          />
        </label>
        <label>
          Event date{' '}
          <input
            type="date"
            value={data.event_date}
            onChange={(e) => setData({ ...data, event_date: e.target.value })}
            required
          />
        </label>
        <label className="full">
          Location{' '}
          <input
            value={data.location}
            maxLength={200}
            onChange={(e) => setData({ ...data, location: e.target.value })}
          />
        </label>
        <label className="full">
          Event details{' '}
          <textarea
            rows={4}
            value={data.details}
            maxLength={4000}
            onChange={(e) => setData({ ...data, details: e.target.value })}
          />
        </label>
      </div>
      <label className="event-publish">
        <input
          type="checkbox"
          checked={data.published}
          onChange={(e) => setData({ ...data, published: e.target.checked })}
        />{' '}
        Publish on the website
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-dark" disabled={busy}>
        {busy ? 'Saving…' : 'Save event'}
      </button>
    </form>
  );
}
