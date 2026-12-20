'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare } from 'lucide-react';

export default function SmsForm({ id, name, phone }) {
  const router = useRouter();
  const requestId = useRef(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [uncertain, setUncertain] = useState(false);
  async function send(event) {
    event.preventDefault();
    if (!window.confirm(`Send this SMS to ${name} at ${phone}?`)) return;
    setBusy(true);
    setResult(null);
    if (!requestId.current) requestId.current = crypto.randomUUID();
    try {
      const response = await fetch(`/api/records/${id}/sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, request_id: requestId.current, expected_phone: phone }),
      });
      const body = await response.json();
      const unknown = body.status === 'unknown' || response.status >= 500;
      setResult({ error: !response.ok, text: body.message || 'Unable to send the message.' });
      setUncertain(unknown);
      if (!unknown) requestId.current = null;
      if (response.ok) setMessage('');
      router.refresh();
    } catch {
      setUncertain(true);
      setResult({
        error: true,
        text: 'The result is unknown. Check the mNotify dashboard before trying again.',
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  function startAgain() {
    requestId.current = null;
    setUncertain(false);
    setResult(null);
  }
  return (
    <form className="sms-form compact-form" onSubmit={send}>
      <h3>Send an SMS</h3>
      <p>
        To {name}: {phone}
      </p>
      <label>
        Message
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={480}
          required
          disabled={busy || uncertain}
          placeholder="Write a message to this beneficiary"
        />
        <small>{message.length}/480 characters. Longer messages may use more SMS credits.</small>
      </label>
      {result && (
        <p className={result.error ? 'form-error' : 'settings-success'} role="status">
          {result.text}
        </p>
      )}
      <div className="sms-actions">
        <button
          className="button button-dark"
          type="submit"
          disabled={busy || uncertain || !message.trim()}
        >
          <MessageSquare size={16} />
          {busy ? 'Sending…' : 'Send SMS'}
        </button>
        {uncertain && (
          <button type="button" className="button button-outline" onClick={startAgain}>
            Start a new message
          </button>
        )}
      </div>
    </form>
  );
}
