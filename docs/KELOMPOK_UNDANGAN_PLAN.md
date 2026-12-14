# Plan: Undangan Kelompok (Partner NPM tanpa pilih track)

## Pembaruan setelah implementasi ketua dan kunci kelompok

- Jalankan migrasi backend `034_kelompok_ketua_dan_permohonan.sql` setelah 033 sebelum menjalankan backend baru. Kelompok lama mulai dalam keadaan terkunci. Bila data lama tidak menyimpan pembuat, migrasi memilih anggota aktif paling awal sebagai ketua.
- Ketua dapat mengunci atau membuka kelompok satu anggota. Undangan NPM tetap bisa dikirim saat terkunci. Kelompok terbuka muncul bagi mahasiswa tanpa kelompok pada track dan periode yang sama.
- `POST /api/mahasiswa/kelompok/permohonan` membuat permohonan gabung yang menunggu keputusan ketua. Endpoint `/kelompok/join` juga membuat permohonan setelah backend diperbarui. Tombol konfirmasi penerimaan atau penolakan memakai endpoint undangan yang ada.
- Proyek tanpa partner dapat memilih **Lanjut sendiri** untuk membuat kelompok satu anggota yang terkunci. Proposal proyek memerlukan kelompok. Internship tetap individual.
- Ketua dapat mengeluarkan anggota. Keluar atau dikeluarkan mempertahankan enrollment proyek. Jika ketua keluar, anggota yang tersisa menjadi ketua. Pengajuan proposal membatasi perubahan keanggotaan, dan aturan aktivitas akademik yang mengikat kelompok tetap berlaku.

Bagian berikut menyimpan rancangan undangan sebelumnya.

Status: **draf, menunggu ACC** · Disusun 8 Des 2026 · Belum ada kode yang diubah.

Tujuan: mahasiswa A cukup memasukkan NPM partner (B). B **tidak perlu memilih
track sendiri** — B hanya menerima undangan, memvalidasi, lalu memutuskan
bergabung atau tidak. Bisa keluar bila salah join.

## 1. Keputusan yang sudah dikunci

| # | Keputusan |
|---|---|
| 1 | Kelompok **dibuat saat B menerima**, bukan saat A mengundang |
| 2 | B menolak / undangan kedaluwarsa → **enrollment A tetap aktif**, A bisa mengundang orang lain |
| 3 | A hanya boleh punya **satu undangan aktif** pada satu waktu |
| 4 | Masa berlaku: **7 hari atau sampai akhir periode, mana yang lebih dulu** |
| 5 | Saat B menerima, sistem **memeriksa ulang**: kelayakan track, periode, batas 2 enrollment aktif, riwayat kelulusan |
| 6 | Bila B sudah terdaftar pada track + periode yang sama dan belum punya kelompok → **pakai enrollment itu**, jangan buat baru |
| 7 | Validasi gagal → undangan **ditolak dengan alasan yang bisa ditindaklanjuti** |
| 8 | Keluar kelompok **diblokir sejak proposal diajukan** (proposal & penetapan pembimbing terikat ke kelompok), juga bila sudah ada bimbingan disetujui, laporan, sidang, atau pengumpulan luaran |
| 9 | Alur lama (dua mahasiswa saling memasukkan NPM → kelompok langsung terbentuk) **tetap berjalan** |

## 2. Kondisi sekarang (fakta kode)

| Hal | Kenyataan | Lokasi |
|---|---|---|
| Input NPM partner | disimpan ke `mahasiswa_track_enrollments.pending_partner_npm` | `services/enrollmentService.js:469` |
| Pembentukan kelompok | hanya lewat **mutual match**: B ikut memilih track yang sama + memasukkan NPM A → kelompok langsung dibuat otomatis | `controllers/mahasiswaController.js:160-215` |
| Endpoint pilih track | `PATCH /api/mahasiswa/track` → `setTrack` | `routes/mahasiswaRoutes.js:23` |
| Kelompok | `POST /kelompok`, `POST /kelompok/join`, `GET /kelompok`, `GET /kelompok/available` | `routes/mahasiswaRoutes.js:29-32` |
| Konfirmasi saat join | tidak ada — klik langsung gabung | `controllers/kelompokController.js:105` |
| Keluar kelompok | **tidak ada endpoint** | — |
| Tabel `kelompok` | `id, nama, track, created_at` (tanpa status/pemilik) | `SQL/bimbingan_online.sql:312` |
| Kelayakan track | `resolveEligibility(mahasiswaId)` → array `{track, enrollment_type, jalur_pengambilan, jadwal_id, jadwal_nama}` | `services/enrollmentService.js:148` |
| Buat enrollment | `createEnrollment({mahasiswaId, track, enrollmentType, jalurPengambilan, jadwalId, partnerNpm})` | `services/enrollmentService.js:420` |
| Notifikasi in-app | `createAppNotifications(recipients, payload)` | `services/appNotificationService.js:34` |

## 3. Aturan bisnis baru

### 3.1 Siklus undangan
```
A: pilih track → PATCH /track {partner_npm: B}
        └─ enrollment A dibuat (seperti sekarang, tanpa kelompok)
        └─ undangan status 'pending' dibuat (bila B valid)

B: lihat undangan → Terima / Tolak
        ├─ Terima + validasi lolos → kelompok dibuat, A & B masuk, undangan 'accepted'
        ├─ Terima + validasi gagal → undangan 'rejected' + alasan; enrollment A tetap
        └─ Tolak → 'rejected'; A dapat notifikasi, boleh mengundang lagi

Kedaluwarsa (7 hari / akhir periode) → status 'expired' saat dibaca
A batalkan → 'cancelled'
```

### 3.2 Kedaluwarsa
`kedaluwarsa_pada = MIN(created_at + 7 hari, jadwal_proyek.end_date)`.
`jadwal_id` diambil dari enrollment A saat undangan dibuat; bila A tidak punya
`jadwal_id`, dipakai 7 hari. Status `pending` yang sudah lewat batas diubah
menjadi `expired` secara *lazy* saat endpoint undangan dibaca (tidak perlu cron).

### 3.3 Satu undangan aktif
Constraint di level database, bukan hanya pengecekan aplikasi:

```sql
aktif_pengundang varchar(32)
  GENERATED ALWAYS AS (CASE WHEN status = 'pending' THEN pengundang_mahasiswa_id END) STORED,
UNIQUE KEY uq_undangan_aktif (aktif_pengundang)
```

Kolom `NULL` tidak dihitung unik di MySQL, sehingga riwayat undangan
(`rejected`/`expired`/`cancelled`) tetap tersimpan.

### 3.4 Koeksistensi dengan alur "isi NPM bersama" (tetap jalan)
Bila B juga memasukkan NPM A (mutual) sebelum undangan diputuskan, alur lama di
`mahasiswaController.setTrack` tetap membuat kelompok seperti sekarang. Setelah
itu undangan yang masih `pending` (dari A ke B maupun B ke A) otomatis ditandai
`cancelled` dengan catatan "kelompok terbentuk lewat isi NPM bersama".

### 3.5 Saat B menerima — urutan validasi (dalam satu transaksi)

| # | Pemeriksaan | Bila gagal |
|---|---|---|
| 1 | Undangan milik B, status `pending`, belum kedaluwarsa (row `FOR UPDATE`) | `409 UNDANGAN_TIDAK_AKTIF` |
| 2 | B belum tergabung kelompok lain pada track itu | undangan `cancelled` + `409 SUDAH_PUNYA_KELOMPOK` |
| 3 | `resolveEligibility(B)` punya entri `track` + `jadwal_id` yang sama dengan undangan | undangan `rejected` + alasan spesifik |
| 4 | Belum pernah lulus track tsb (`hasCompletedTrack`) | `rejected`, alasan: sudah lulus track |
| 5 | Bila belum punya enrollment pada track+periode itu: `createEnrollment` (ikut memeriksa batas 2 enrollment aktif & duplikat) | `rejected` + pesan dari service |
| 6 | Bila sudah ada enrollment pada track+periode itu dengan `kelompok_id IS NULL` → **pakai itu** | bila `kelompok_id` terisi → kembali ke #2 |
| 7 | Buat `kelompok` (nama otomatis), isi `kelompok_id` pada enrollment A + B dan `mahasiswa.kelompok_id` (legacy) | rollback |
| 8 | Undangan `accepted`; undangan lain milik A dan milik B → `cancelled` | rollback |

Semua kegagalan mengisi `alasan_penolakan` (teks yang bisa dibaca mahasiswa),
dan kegagalan #3–#5 mengubah status menjadi `rejected` agar B dapat mengundang/
memilih ulang.

### 3.6 Keluar kelompok — blokir

Keluar `POST /kelompok/leave` ditolak (`409 KELUAR_DIBLOKIR`) bila salah satu
kondisi berikut benar untuk enrollment milik mahasiswa yang keluar:

| Kode | Kondisi | Sumber |
|---|---|---|
| `PROPOSAL_DIAJUKAN` | `file_proposal IS NOT NULL` atau `judul_proyek IS NOT NULL`, kecuali `status_proposal = 'rejected'` | `mahasiswa_track_enrollments` |
| `PEMBIMBING_DITETAPKAN` | `dosen_id IS NOT NULL` | `mahasiswa_track_enrollments` |
| `BIMBINGAN_DISETUJUI` | ada `bimbingan` `status = 'approved'` | `bimbingan` |
| `LAPORAN_ADA` | ada `laporan_sidang` (kecuali `rejected`) | `laporan_sidang` |
| `SIDANG_ADA` | ada `sidang` | `sidang` |
| `LUARAN_ADA` | ada `proyek_luaran_submission` untuk enrollment itu | `proyek_luaran_submission` |

Bila lolos: `kelompok_id = NULL` pada enrollment + legacy, undangan terkait
`cancelled`. Kelompok yang tersisa 0 anggota dihapus; bila masih 1 anggota,
kelompok tetap ada dan anggota itu boleh mengundang lagi.

## 4. Model data

Migrasi baru `migrations/033_kelompok_undangan.sql` — **tabel baru saja, tidak
mengubah tabel lama**:

```sql
CREATE TABLE IF NOT EXISTS kelompok_undangan (
  id varchar(32) NOT NULL,
  kelompok_track enum('proyek1','proyek2','proyek3','internship1','internship2') NOT NULL,
  jadwal_id varchar(32) DEFAULT NULL,
  pengundang_mahasiswa_id varchar(32) NOT NULL,
  pengundang_enrollment_id varchar(32) NOT NULL,
  diundang_mahasiswa_id varchar(32) NOT NULL,
  diundang_npm varchar(32) NOT NULL,
  status enum('pending','accepted','rejected','expired','cancelled') NOT NULL DEFAULT 'pending',
  alasan_penolakan varchar(255) DEFAULT NULL,
  kedaluwarsa_pada datetime NOT NULL,
  dibuat_pada datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diputuskan_pada datetime DEFAULT NULL,
  aktif_pengundang varchar(32) GENERATED ALWAYS AS
    (CASE WHEN status = 'pending' THEN pengundang_mahasiswa_id END) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_undangan_aktif (aktif_pengundang),
  UNIQUE KEY uq_undangan_pasangan (pengundang_mahasiswa_id, diundang_mahasiswa_id),
  KEY idx_diundang_status (diundang_mahasiswa_id, status),
  CONSTRAINT fk_undangan_pengundang FOREIGN KEY (pengundang_mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE,
  CONSTRAINT fk_undangan_diundang FOREIGN KEY (diundang_mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

Catatan: `uq_undangan_pasangan` mencegah A mengirim undangan berulang ke B yang
sama; untuk undangan baru setelah `rejected`, baris lama di-*update* (bukan
insert baru) menjadi `pending` dengan `kedaluwarsa_pada` baru.

## 5. Endpoint

| Method | Path | Body | Sukses | Galat utama |
|---|---|---|---|---|
| POST | `/api/mahasiswa/kelompok/undang` | `{ npm }` | `201 {id, diundang:{nama,npm}, kedaluwarsa_pada}` | `400 VALIDASI`, `404 TARGET_TIDAK_DITEMUKAN`, `409 UNDANGAN_AKTIF_ADA`, `409 TARGET_SUDAH_PUNYA_KELOMPOK`, `400 TRACK_TIDAK_LAYAK` |
| GET | `/api/mahasiswa/kelompok/undangan` | – | `{masuk:[], keluar:[]}` (lazy expire) | – |
| POST | `/api/mahasiswa/kelompok/undangan/:id/terima` | – | `200 {kelompok_id, enrollment_id, nama}` | `403 BUKAN_PENERIMA`, `409 UNDANGAN_TIDAK_AKTIF`, `409 SUDAH_PUNYA_KELOMPOK`, `400 TIDAK_LAYAK` (+alasan) |
| POST | `/api/mahasiswa/kelompok/undangan/:id/tolak` | `{alasan?}` | `200` | `403`, `409` |
| DELETE | `/api/mahasiswa/kelompok/undangan/:id` | – | `200` (hanya pengundang) | `403`, `409` |
| POST | `/api/mahasiswa/kelompok/leave` | `{enrollment_id?}` | `200` | `409 KELUAR_DIBLOKIR {kode, alasan}` |
| GET | `/api/mahasiswa/kelompok` *(diubah)* | – | + `undangan_masuk`, `undangan_keluar`, `bisa_keluar`, `blokir_keluar[]` | – |

Semua mutasi: `invalidateCacheByPrefixes(['GET::/api/mahasiswa/kelompok', 'GET::/api/mahasiswa/kelompok/undangan', 'GET::/api/mahasiswa/profile', 'GET::/api/koordinator/', 'GET::/api/kaprodi/'])` + `auditLog`.

## 6. Berkas backend yang disentuh

| Berkas | Perubahan |
|---|---|
| `migrations/033_kelompok_undangan.sql` | baru |
| `utils/undanganKelompok.js` | baru — fungsi murni: hitung kedaluwarsa, label status, susun alasan blokir keluar |
| `services/undanganKelompokService.js` | baru — undang, terima (transaksi), tolak, batalkan, expire, cek blokir keluar |
| `controllers/kelompokController.js` | + 5 handler baru, `getMyKelompok` diperluas |
| `routes/mahasiswaRoutes.js` | + 5 route |
| `controllers/mahasiswaController.js` | `setTrack`: setelah enrollment dibuat, **buat undangan** (bukan auto-match saja); saat mutual match terjadi → batalkan undangan `pending` terkait |
| `tests/unit/undanganKelompok.test.js` | baru — kedaluwarsa, satu-undangan-aktif, pemetaan alasan |

## 7. Berkas frontend yang disentuh

| Berkas | Perubahan |
|---|---|
| `src/app/dashboard/mahasiswa/track/page.jsx` | setelah isi NPM: tampilkan "Undangan terkirim ke <nama>, berlaku sampai <tanggal>" + tombol **Batalkan undangan**; hapus pesan "kelompok otomatis terbentuk" untuk jalur undangan |
| `src/app/dashboard/mahasiswa/kelompok/page.jsx` | bagian **Undangan masuk** (Terima/Tolak + dialog konfirmasi berisi nama kelompok, track, periode, pengundang, jumlah anggota), bagian **Undangan terkirim**, tombol **Keluar kelompok** + dialog + daftar alasan blokir |
| `src/lib/api.js` | `undangKelompok`, `getUndanganKelompok`, `terimaUndangan`, `tolakUndangan`, `batalkanUndangan`, `keluarKelompok` |
| badge notifikasi | tipe `kelompok_undangan` memakai `app_notifications` yang sudah ada |

## 8. Dampak ke sistem yang sudah ada (dinyatakan eksplisit)

1. **Alur lama tetap**: dua mahasiswa saling memasukkan NPM → kelompok langsung
   terbentuk (tidak dihapus), hanya ditambah pembatalan undangan `pending`.
2. `pending_partner_npm` **masih ditulis** seperti sekarang; perannya berubah
   menjadi "NPM yang diundang", bukan pemicu pembentukan kelompok.
3. Tidak ada perubahan pada `migrations/001-032`, tabel `kelompok`, `bimbingan`,
   `laporan_sidang`, `sidang`, `proyek_luaran*`, maupun authorization.
4. `mahasiswa.kelompok_id` (legacy) tetap disinkronkan agar query lama
   (bimbingan, luaran, rekap) tidak perlu diubah.

## 9. Rencana uji

**Unit (vitest)** — `undanganKelompok.test.js`: perhitungan kedaluwarsa
(7 hari vs akhir periode), penentuan alasan blokir keluar per kondisi, pemetaan
kode galat ke pesan.

**Integrasi (stack lokal `3200`/`3307`)**:
1. A undang B → undangan `pending`, enrollment A aktif, **belum ada kelompok**.
2. B terima → kelompok dibuat, dua enrollment terisi, undangan `accepted`.
3. B tolak → `rejected`, enrollment A tetap, A boleh undang C.
4. Undangan lewat 7 hari → `expired`, A boleh undang lagi.
5. B sudah punya kelompok → `409 SUDAH_PUNYA_KELOMPOK`, undangan `cancelled`.
6. B sudah lulus track → `rejected` + alasan "sudah lulus track".
7. B sudah enrollment pada track+periode sama tanpa kelompok → **tidak** membuat
   enrollment baru (hitung `COUNT(*)` sebelum/sesudah).
8. Keluar: tanpa syarat → sukses; setelah proposal diajukan → `409 KELUAR_DIBLOKIR`
   dengan kode `PROPOSAL_DIAJUKAN`.
9. Mutual (A isi NPM B, B isi NPM A) → kelompok langsung, undangan `pending` batal.

**Playwright** (UI, 360 px & 1366 px): alur A undang → B terima + dialog
konfirmasi; tolak; batalkan; keluar saat diblokir (pesan alasan tampil).

## 10. Tahapan kerja

| Fase | Isi | Perkiraan |
|---|---|---|
| 1 | Migrasi 033 + `utils/undanganKelompok.js` + unit test | 0,5 hari |
| 2 | Service + controller + route + notifikasi + cache + blokir keluar | 1 hari |
| 3 | Frontend: track, kelompok (undangan + konfirmasi + keluar), api client | 1 hari |
| 4 | Uji integrasi + Playwright + perbaikan | 0,5 hari |
| 5 | Deploy (rebuild container produksi) + uji asap + catatan QA | 0,5 hari |

## 11. Risiko

| Risiko | Mitigasi |
|---|---|
| Dua undangan aktif dari A (race) | unique index `aktif_pengundang` + `SELECT … FOR UPDATE` |
| B menerima dua undangan nyaris bersamaan | transaksi + `FOR UPDATE` pada baris undangan & enrollment; undangan kedua gagal di #2 |
| Kelompok dengan 1 anggota menggantung | diizinkan; anggota boleh undang lagi atau keluar (bila belum proposal) |
| Enrollment ganda saat menerima | #5/#6 memakai enrollment yang sudah ada, diperiksa di dalam transaksi |
| Undangan menumpuk | status `expired` lazy + halaman undangan hanya menampilkan `pending` |

## 12. Pertanyaan terbuka (3 hal kecil)

1. Nama kelompok: otomatis (`Kelompok PROYEK3 - A & B`) atau A mengisi nama saat mengundang?
2. Notifikasi: cukup in-app (`app_notifications`), atau juga email?
3. Boleh mengundang mahasiswa yang **belum punya enrollment** di track itu? (rancangan saat ini: boleh, enrollment dibuat saat B menerima)
