'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SettingsForm({ senderId, hasKey, encryptionReady }) {
  const router = useRouter();
  const [sender, setSender] = useState(senderId);
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch('/api/settings/mnotify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender_id: sender, api_key: apiKey }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage({ error: true, text: result.error });
        return;
      }
      setApiKey('');
      setMessage({ error: false, text: 'Settings saved.' });
      router.refresh();
    } catch {
      setMessage({ error: true, text: 'Unable to save settings. Please try again.' });
    } finally {
      setBusy(false);
    }
  }
  async function test() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch('/api/settings/mnotify/test', { method: 'POST' });
      const result = await response.json();
      setMessage({
        error: !response.ok,
        text: result.message || result.error || 'Connection test failed.',
      });
    } catch {
      setMessage({ error: true, text: 'Unable to test the connection. Please try again.' });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-panel settings-form" onSubmit={save}>
      <div className="panel-heading">
        <span>SMS PROVIDER</span>
        <h2>mNotify settings</h2>
        <p>
          Use an approved mNotify sender ID and an active API key. Testing checks your settings; it
          does not send an SMS.
        </p>
      </div>
      {!encryptionReady && (
        <p className="form-error" role="alert">
          Server encryption must be configured before an API key can be saved.
        </p>
      )}
      <label>
        Sender ID{' '}
        <input
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          maxLength={11}
          autoComplete="off"
          placeholder="Your sender ID"
          required
        />
        <small>Maximum 11 characters; register and approve it with mNotify.</small>
      </label>
      <label>
        API key{' '}
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          autoComplete="new-password"
          maxLength={1024}
          placeholder={
            hasKey ? 'Leave blank to keep the existing key' : 'Enter your mNotify API key'
          }
          required={!hasKey}
        />
        <small>
          {hasKey
            ? 'An API key is saved. Enter a new one only when replacing it.'
            : 'The key is stored encrypted and cannot be viewed after saving.'}
        </small>
      </label>
      {message && (
        <p className={message.error ? 'form-error' : 'settings-success'} role="status">
          {message.text}
        </p>
      )}
      <div className="settings-actions">
        <button className="button button-dark" disabled={busy || !encryptionReady}>
          {busy ? 'Please wait…' : 'Save settings'}
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={test}
          disabled={busy || !hasKey || !encryptionReady}
        >
          Test saved settings
        </button>
      </div>
    </form>
  );
}
