import 'server-only';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { db } from '@/lib/db';

function encryptionKey() {
  const encoded = process.env.SETTINGS_ENCRYPTION_KEY;
  if (!encoded || !/^[A-Za-z0-9+/]{43}=$/.test(encoded)) {
    throw new Error('SETTINGS_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
  }
  const key = Buffer.from(encoded, 'base64');
  if (key.length !== 32 || key.toString('base64') !== encoded) {
    throw new Error('SETTINGS_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
  }
  return key;
}

export function encryptApiKey(apiKey) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  };
}

function decryptApiKey(settings) {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    encryptionKey(),
    Buffer.from(settings.api_key_iv, 'base64')
  );
  decipher.setAuthTag(Buffer.from(settings.api_key_tag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(settings.api_key_ciphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

// Server-only: never return the decrypted API key or provider response to a browser.
export async function checkSenderStatus() {
  const result = await db().query(
    'SELECT sender_id,api_key_ciphertext,api_key_iv,api_key_tag FROM mnotify_settings WHERE id=true'
  );
  if (!result.rowCount) return { ok: false, message: 'Save your sender ID and API key first.' };
  const settings = result.rows[0];
  const apiKey = decryptApiKey(settings);
  const url = new URL('https://api.mnotify.com/api/senderid/status/');
  url.searchParams.set('key', apiKey);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender_name: settings.sender_id }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    return {
      ok: false,
      message: 'mNotify could not verify these settings. Check your API key and sender ID.',
    };
  const payload = await response.json();
  if (String(payload.status).toLowerCase() !== 'success')
    return {
      ok: false,
      message: 'mNotify could not verify these settings. Check your API key and sender ID.',
    };
  const status = String(payload.summary?.status || '').toLowerCase();
  if (status === 'approved') return { ok: true, message: 'Connected. The sender ID is approved.' };
  if (status === 'pending')
    return { ok: true, message: 'Connected. The sender ID is pending approval.' };
  if (status === 'rejected')
    return {
      ok: true,
      message: 'Connected. The sender ID was rejected; check your mNotify account.',
    };
  return { ok: true, message: 'Connected. Check the sender ID status in your mNotify account.' };
}
