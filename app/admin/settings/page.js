import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { AdminShell } from '../components';
import SettingsForm from './settings-form';
export const dynamic = 'force-dynamic';
export default async function Settings() {
  const user = await requireUser();
  const result = await db().query('SELECT sender_id FROM mnotify_settings WHERE id=true');
  const key = process.env.SETTINGS_ENCRYPTION_KEY || '';
  const encryptionReady =
    /^[A-Za-z0-9+/]{43}=$/.test(key) &&
    Buffer.from(key, 'base64').length === 32 &&
    Buffer.from(key, 'base64').toString('base64') === key;
  return (
    <AdminShell active="settings" email={user.email}>
      <div className="admin-content form-content">
        <div className="admin-page-head">
          <div>
            <div className="eyebrow">
              <span /> ADMINISTRATION
            </div>
            <h1>Settings.</h1>
            <p>Manage the ministry’s SMS provider.</p>
          </div>
        </div>
        <SettingsForm
          senderId={result.rows[0]?.sender_id || ''}
          hasKey={result.rowCount > 0}
          encryptionReady={encryptionReady}
        />
      </div>
    </AdminShell>
  );
}
