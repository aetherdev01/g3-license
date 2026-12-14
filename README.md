# G3Mods License Server (GitHub + Vercel)

## Cara Setup
1. Upload seluruh isi folder ini ke repository **GitHub** baru (boleh Private atau Public).
2. Buka **Vercel** -> **Add New Project** -> Import repository GitHub tersebut -> **Deploy**.
3. Di **Vercel Project Settings -> Environment Variables**, tambahkan:
   - `LICENSE_HMAC_SECRET`: isi sama persis dengan `kHmacSecretPlain` di `src/core/license.h` (lalu compile ulang `libG3Mods.so`).
   - (Opsional) `GITHUB_RAW_URL`: link raw `licenses.json` di GitHub agar edit key langsung terbaca tanpa redeploy Vercel.
   - (Opsional, jika repo Private) `GITHUB_TOKEN`: GitHub Personal Access Token (read-only).
4. Salin URL Vercel kamu (misal `https://nama-project.vercel.app/api/verify`), lalu masukkan ke `kVerifyUrlPlain` di `src/core/license.h`, kemudian compile ulang `libG3Mods.so` di Termux.

## Web Panel Lisensi (baru)
Buka `https://NAMA-PROJECT.vercel.app/` -> login pakai password admin. Tambah/edit/hapus key, atur expired, status, HWID.
Tambahkan Environment Variables di Vercel (lalu Redeploy sekali):
- `ADMIN_PASSWORD`: password login panel.
- `GITHUB_REPO`: `username/nama-repo`
- `GITHUB_TOKEN`: token GitHub dengan izin **Contents: Read and write** pada repo tsb.
- `GITHUB_BRANCH`: (opsional) default `main`.

Panel menyimpan perubahan ke `licenses.json` di GitHub, dan `/api/verify` (yang dipanggil mod) membaca file yang sama secara langsung,
jadi perubahan langsung berlaku di mod tanpa compile ulang. `GITHUB_RAW_URL` tidak dipakai lagi.
