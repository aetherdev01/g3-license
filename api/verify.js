import crypto from 'node:crypto';
import { readDb } from './_db.js';

const DEFAULT_SECRET = 'G3M0ds_S3cr3t_K3y_Ch4ng3_M3_2026!';

async function loadLicenses() {
  return (await readDb()).db;
}

function parseExpiry(val) {
  if (typeof val === 'number') return Math.floor(val);
  if (typeof val === 'string') {
    const ms = Date.parse(val);
    if (!Number.isNaN(ms)) return Math.floor(ms / 1000);
  }
  return 0;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const key = String(body.key || '').trim();
    const hwid = String(body.hwid || '').trim();
    const nonce = String(body.nonce || '').trim();

    if (!key || !hwid || !nonce) {
      return res.status(400).json({ ok: false, error: 'Parameter tidak lengkap' });
    }

    const db = await loadLicenses();
    const entry = db[key];
    if (!entry || entry.active !== true) {
      return res.status(403).json({ ok: false, error: 'License key tidak valid atau nonaktif' });
    }

    if (entry.hwid && String(entry.hwid).trim() !== '' && String(entry.hwid).trim() !== hwid) {
      return res.status(403).json({ ok: false, error: 'Key terikat ke perangkat lain' });
    }

    const serverTime = Math.floor(Date.now() / 1000);
    const expiresAt = parseExpiry(entry.expiresAt);
    if (!expiresAt || serverTime >= expiresAt) {
      return res.status(403).json({ ok: false, error: 'Lisensi sudah kadaluarsa' });
    }

    const secret = process.env.LICENSE_HMAC_SECRET || DEFAULT_SECRET;
    const payload = `${key}|${hwid}|${expiresAt}|${serverTime}|${nonce}`;
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    return res.status(200).json({
      ok: true,
      key,
      hwid,
      expiresAt,
      serverTime,
      nonce,
      sig
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Server error' });
  }
}
