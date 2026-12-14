import fs from 'node:fs';
import path from 'node:path';

const repo = process.env.GITHUB_REPO;
const branch = process.env.GITHUB_BRANCH || 'main';
const FILE = 'licenses.json';
export const mode = () => (repo && process.env.GITHUB_TOKEN ? 'github' : 'local');

const gh = (method, body) =>
  fetch(`https://api.github.com/repos/${repo}/contents/${FILE}` + (method === 'GET' ? `?ref=${branch}` : ''), {
    method,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'User-Agent': 'G3Mods-License',
      Accept: 'application/vnd.github+json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

export async function readDb() {
  if (mode() === 'github') {
    const r = await gh('GET');
    if (!r.ok) throw new Error('GitHub read gagal: ' + r.status);
    const j = await r.json();
    return { db: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')), sha: j.sha };
  }
  const p = path.join(process.cwd(), FILE);
  return { db: JSON.parse(fs.readFileSync(p, 'utf8')), sha: null };
}

// mutate(db) -> ubah objek db di tempat. Retry sekali jika bentrok (409/422).
export async function writeDb(mutate) {
  if (mode() !== 'github') throw new Error('Set GITHUB_REPO & GITHUB_TOKEN di Vercel untuk bisa menyimpan');
  for (let i = 0; i < 2; i++) {
    const { db, sha } = await readDb();
    mutate(db);
    const r = await gh('PUT', {
      message: 'license panel update',
      branch,
      sha,
      content: Buffer.from(JSON.stringify(db, null, 2) + '\n').toString('base64')
    });
    if (r.ok) return db;
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write gagal: ' + r.status);
  }
  throw new Error('Bentrok update, coba lagi');
}
