import crypto from 'node:crypto';
import { readDb, writeDb, mode } from './_db.js';

const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return res.status(500).json({ ok: false, error: 'ADMIN_PASSWORD belum di-set di Vercel' });
  if (!same(req.headers['x-admin-password'] || '', pass)) {
    return res.status(401).json({ ok: false, error: 'Password salah' });
  }
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    if (b.action === 'save') {
      const key = String(b.key || '').trim();
      const e = b.entry || {};
      if (!key || !/^[\w\-.]{3,64}$/.test(key)) throw new Error('Key 3-64 karakter (huruf/angka/-_.)');
      if (Number.isNaN(Date.parse(e.expiresAt))) throw new Error('Tanggal expired tidak valid');
      const entry = {
        active: e.active === true,
        expiresAt: new Date(e.expiresAt).toISOString().replace('.000Z', 'Z'),
        hwid: String(e.hwid || '').trim(),
        note: String(e.note || '').slice(0, 200)
      };
      const db = await writeDb((d) => {
        if (b.oldKey && b.oldKey !== key) delete d[b.oldKey];
        d[key] = entry;
      });
      return res.json({ ok: true, licenses: db, serverTime: Math.floor(Date.now() / 1000), mode: mode() });
    }
    if (b.action === 'delete') {
      const db = await writeDb((d) => { delete d[String(b.key)]; });
      return res.json({ ok: true, licenses: db, serverTime: Math.floor(Date.now() / 1000), mode: mode() });
    }
    const { db } = await readDb();
    return res.json({ ok: true, licenses: db, serverTime: Math.floor(Date.now() / 1000), mode: mode() });
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message || 'Error' });
  }
}
