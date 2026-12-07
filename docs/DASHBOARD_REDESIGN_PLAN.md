# Rencana Perancangan Ulang Dashboard Kavana

Status: **disetujui 7 Des 2026** (grafik maks 1, maks 4 blok) — belum ada kode yang diubah.
Ruang lingkup: 7 dashboard (mahasiswa, dosen, penguji, koordinator, kaprodi, admin, developer).
Dasar: `prd.md`, `DESIGN.md` §2.1 (app shell tetap), dan pembacaan kode `src/app/dashboard/*/page.jsx` per 6 Des 2026.

---

## 1. Masalah yang ingin diselesaikan

Dashboard sekarang cenderung menjadi **ringkasan semua data** (mini aplikasi di dalam aplikasi), bukan **titik awal kerja**. Akibatnya:

1. Isi dashboard menduplikasi halaman menu — mahasiswa sudah punya menu Bimbingan, Proposal, Laporan, tapi tabel/aktivititasnya muncul lagi di dashboard.
2. Pengguna harus menyaring sendiri mana yang penting; tidak ada "satu hal yang harus saya lakukan sekarang".
3. Biaya muat tinggi: dashboard mahasiswa memanggil 4 endpoint daftar sekaligus.
4. Ukuran berkas besar: `mahasiswa/page.jsx` 870 baris, `koordinator/page.jsx` 516, `dosen/page.jsx` 466.

Tujuan: setiap dashboard menjawab **satu pertanyaan** dalam < 5 detik, lalu menyediakan **satu klik** menuju tindakan.

---

## 2. Prinsip yang dipakai

**P1 — Dashboard = Action Center.** Isi dashboard adalah hal yang menuntut tindakan, bukan arsip.

**P2 — Uji Informatif (4 syarat).** Sebuah blok hanya boleh ada bila memenuhi minimal 2 dari 4:
1. mengubah keputusan atau memicu tindakan;
2. mendesak / punya tenggat;
3. tidak terlihat di tempat lain tanpa membuka menu;
4. berupa angka + konteks, bukan tabel data mentah.

**P3 — Anti-duplikasi.** Jika data yang sama sudah menjadi halaman menu (sidebar), dashboard hanya menampilkan **ringkasan angka + tautan**, bukan daftar lengkapnya.

**P4 — Batas blok.** Maksimal **4 blok + 1 baris status utama** per dashboard; maksimal **1 grafik** dan hanya bila grafik itu memicu keputusan.

**P5 — Tidak ada tabel panjang.** Tabel di dashboard maksimal **5 baris**, sisanya lewat "Lihat semua →".

**P6 — Satu permintaan data.** Setiap dashboard idealnya **1 endpoint ringkas** (agregat, cache 30–60 s), bukan 3–4 endpoint daftar.

**P7 — App shell tidak berubah.** Header + sidebar (collapse, grup menu) tetap; yang berubah hanya isi area konten.

---

## 3. Kondisi sekarang (hasil pembacaan kode)

| Dashboard | Baris | Endpoint yang dipanggil | Blok saat ini |
|---|---|---|---|
| Mahasiswa | 870 | `getProfile`, `getMyBimbingan`, `getMyLaporan`, `getMySidang` (**4 request**) | Hero alur + CTA · Progres Sesi Bimbingan · Jadwal Sidang · Dokumen (proposal & laporan) · Bimbingan Terakhir · Aktivitas Bimbingan Terbaru · tabel dokumen + filter |
| Dosen | 466 | `getStats`, `getBimbinganList`, `getLaporanList`, `getMahasiswaBimbingan` | Antrean Tinjauan Teratas · Ringkasan Mahasiswa Bimbingan (tabel) |
| Penguji | 326 | `getProfile`, `getSidangList` | Sidang Penguji (daftar + chip status + aksi nilai) |
| Koordinator | 516 | `getStats`, `getJadwalList`, `getMahasiswaList`, `getAllSidang` | Kalender Periode · Penempatan Pembimbing · Jadwal Sidang & Bentrok · Distribusi Tahap (grafik) · Kepatuhan Validasi |
| Kaprodi | 383 | `getStats`, `getMahasiswaList`, `getKoordinatorList` | Rekap Distribusi Angkatan (grafik) · Rekap Program Studi (KPI) · Mahasiswa Perlu Perhatian |
| Admin | 323 | `getStats` | Perlu Tindakan · Distribusi Role (grafik) · Ringkasan Operasional |
| Developer | 5 | — | Kartu menu (bukan informasi) |

---

## 4. Analisis duplikasi dengan sidebar

| Blok dashboard sekarang | Sudah ada di menu | Keputusan |
|---|---|---|
| Mahasiswa: Aktivitas Bimbingan Terbaru (daftar) | Bimbingan Online | **Buang**; sisakan 1 baris "sesi terakhir" |
| Mahasiswa: Dokumen + tabel + filter | Upload Proposal, Upload Laporan Sidang | **Buang tabel**; ubah jadi 2 chip status |
| Mahasiswa: Bimbingan Terakhir | Bimbingan Online | **Gabung** ke kartu progres |
| Dosen: Ringkasan Mahasiswa Bimbingan (tabel) | Mahasiswa Bimbingan | **Buang tabel**; sisakan angka + "perlu perhatian" |
| Dosen: Antrean Tinjauan Teratas | Approve Bimbingan, Approve Laporan, Persetujuan Luaran | **Pertahankan** tapi dibatasi 5 item + tautan menu |
| Penguji: daftar semua sidang + filter | Sidang Penguji | **Buang**; sisakan 3 sidang terdekat + tombol nilai |
| Koordinator: Distribusi Tahap (grafik) | Daftar Mahasiswa / Rekap Mahasiswa | **Pindah** ke halaman rekap |
| Koordinator: Kepatuhan Validasi | Validasi Proposal | **Ringkas** jadi KPI kecil + tautan |
| Kaprodi: Rekap Distribusi Angkatan (grafik) | Monitoring Mahasiswa | **Pindah** ke Monitoring |
| Kaprodi: Rekap Program Studi (tabel KPI) | — | **Ringkas** jadi 3 angka |
| Admin: Distribusi Role (grafik) | Kelola Users | **Buang/Pindah** |
| Developer: kartu menu | Seluruh sidebar developer | **Ganti** jadi status sistem |

---

## 5. Rancangan dashboard baru per peran

### 5.1 Mahasiswa — "Di mana posisi saya, dan apa langkah saya berikutnya?"

| # | Blok | Isi | Sumber data |
|---|---|---|---|
| 1 | **Status alur (1 baris)** | `Track → Proposal → Bimbingan → Laporan → Sidang` dengan tanda ✓/● dan **1 tombol CTA** langkah berikutnya | gabungan (sudah ada logikanya) |
| 2 | **Progres bimbingan** | `x/8 sesi ACC` + status sesi terakhir (tanggal, topik) + tautan Bimbingan | `getMyBimbingan` (ringkas) |
| 3 | **Syarat sidang** | 3 indikator: bimbingan 8/8 · laporan disetujui · luaran wajib — masing-masing ✓/✗ | ⚠️ perlu endpoint ringkas (agregat `eligibility`) |
| 4 | **Jadwal sidang** | Hanya tampil jika sudah dijadwalkan (tanggal, jam, ruangan, penguji); jika belum, satu baris "belum dijadwalkan" | `getMySidang` |

Dibuang: tabel dokumen + filter, aktivitas bimbingan (daftar), blok "Bimbingan Terakhir" terpisah, aksi ganda.
Target: 4 blok, 1 CTA, **≤ 2 request**.

### 5.2 Dosen — "Apa yang harus saya tinjau hari ini?"

| # | Blok | Isi | Sumber |
|---|---|---|---|
| 1 | **KPI antrean (3 angka)** | Menunggu logbook · Menunggu laporan · Menunggu luaran (masing-masing klik → menu terkait) | perluas `getStats` (+1 hitungan luaran) |
| 2 | **Antrean tinjauan** | Maks 5 item terlama (mahasiswa, jenis, umur pengajuan, tombol Tinjau) | `getBimbinganList` + `getLaporanList` (dibatasi 5) |
| 3 | **Mahasiswa perlu perhatian** | Mahasiswa bimbingan yang bimbingannya `< 8` dan tidak ada aktivitas > 14 hari (maks 5) | ⚠️ perlu field baru di `getStats` |

Dibuang: tabel lengkap mahasiswa bimbingan.
Target: 3 blok, ≤ 2 request.

### 5.3 Penguji — "Sidang mana yang harus saya nilai?"

| # | Blok | Isi | Sumber |
|---|---|---|---|
| 1 | **Sidang terdekat** | Maks 3 sidang (hari ini/terdekat): mahasiswa, jam, ruangan, tombol Nilai | `getSidangList` (dibatasi) |
| 2 | **Belum dinilai** | Jumlah sidang yang sudah lewat tapi nilai belum diisi + tautan | ⚠️ perlu field baru |

Dibuang: daftar semua sidang + filter + chip status lengkap.
Target: 2 blok.

### 5.4 Koordinator — "Apa yang menghambat periode ini?"

| # | Blok | Isi | Sumber |
|---|---|---|---|
| 1 | **Periode aktif** | Nama periode, sisa hari menuju tenggat terdekat | `getJadwalList`/`getJadwalActive` |
| 2 | **3 KPI operasional** | Proposal menunggu validasi · Pembimbing belum lengkap · Luaran belum terpenuhi | perluas `getStats` (+luaran) |
| 3 | **Antrean tindakan** | Maks 5: proposal terlama menunggu validasi, mahasiswa tanpa pembimbing | `getMahasiswaList` (dibatasi) |
| 4 | **Bentrok jadwal** | Hanya tampil bila ada bentrok (tanggal/ruang/penguji) | `getAllSidang` |

Dibuang: grafik Distribusi Tahap, kartu Kepatuhan Validasi (jadi KPI), kalender besar.
Catatan: semua angka wajib mengikuti `lingkup` (semester/track penugasan) — jangan sampai dashboard membocorkan data di luar penugasan.
Target: 4 blok, ≤ 2 request.

### 5.5 Kaprodi — "Bagaimana kesehatan prodi, dan apa yang menunggu keputusan saya?"

| # | Blok | Isi | Sumber |
|---|---|---|---|
| 1 | **3 angka prodi** | Mahasiswa aktif · Menunggu keputusan (usulan mengulang/koordinator) · Tingkat kelulusan | `getStats` |
| 2 | **Antrean keputusan** | Maks 5 hal yang menunggu kaprodi (usulan mengulang, penetapan koordinator) | `getStats`/`getMahasiswaList` |
| 3 | **Sebaran per track** | 1 baris ringkas: Proyek 1/2/3, Internship 1/2 (jumlah + % selesai) | perluas `getStats` |

Dibuang: grafik Distribusi Angkatan (pindah ke Monitoring), tabel Rekap Program Studi.
Target: 3 blok, 1 grafik maksimal (opsional).

### 5.6 Admin — "Ada apa yang perlu saya bereskan?"

| # | Blok | Isi | Sumber |
|---|---|---|---|
| 1 | **Perlu tindakan** | Akun nonaktif · sandi belum diganti (must_change_password) · dosen identitas belum lengkap (kode_dosen/NIK) | `getStats` + `dosen-identity` |
| 2 | **Aktivitas pengguna terbaru** | Maks 5 (login gagal beruntun, akun baru) | `getStats`/audit ringkas |
| 3 | **Pintasan** | 3 tautan: Kelola Users, Kelola Dosen, Impor Excel | — |

Dibuang: grafik Distribusi Role, tabel Ringkasan Operasional.
Target: 3 blok.

### 5.7 Developer — "Apakah sistem sehat?"

| # | Blok | Isi | Sumber |
|---|---|---|---|
| 1 | **Kesehatan** | Health API, DB, Redis, storage (chip hijau/merah) | `/health`, `/integrations` |
| 2 | **Cadangan terakhir** | Nama berkas, ukuran, umur cadangan, status uji restore terakhir | `/backups/status` |
| 3 | **Perlu perhatian** | Migrasi belum diterapkan · dosen identitas belum lengkap · galat 5xx 24 jam | `/migrations`, `/dosen-identity` |

Dibuang: kartu menu (sudah ada di sidebar).

---

## 6. Aturan teknis penerapan

1. **Satu endpoint ringkas per peran** (P6). Usulan: `GET /api/{role}/ringkasan` mengembalikan semua angka + maks 5 item antrean.
   Yang sudah ada: `dosen/stats`, `koordinator/stats`, `kaprodi/stats`, `admin/stats`, `notifications/stats`.
   Yang perlu ditambah: `mahasiswa/ringkasan` (termasuk status kelayakan sidang + luaran), field `luaran` di `dosen/stats` & `koordinator/stats`, `penguji/ringkasan`.
2. **Cache 30 detik** + `skipCache` setelah aksi (pola yang sudah dipakai halaman Luaran).
3. **RBAC & lingkup**: dashboard koordinator/admin/kaprodi wajib memakai `req.scope` (utils/lingkup.js) — angka harus sama dengan daftar di halaman menu.
4. **Komponen**: ekstrak blok jadi komponen kecil (`dashboard/blocks/*.jsx`) agar tiap `page.jsx` < 200 baris.
5. **Aksesibilitas & mobile**: urutan blok mengikuti prioritas; CTA minimal 44 px; tidak ada scroll horizontal.
6. **Anti-slop check**: ikut `scripts/slop-check.mjs` (tanpa `rounded-[`, `bg-gradient-`, `backdrop-blur`, dst).

---

## 7. Tahapan pekerjaan

| Fase | Isi | Estimasi | Status |
|---|---|---|---|
| **P0** | Endpoint ringkas + field baru (`mahasiswa/ringkasan`, `penguji/ringkasan`, `luaran` di stats dosen/koordinator) + unit test | 1–2 hari | **Selesai 7 Des 2026** (`8990304`) |
| **P1** | Dashboard Mahasiswa + Dosen (paling sering dipakai) | 2–3 hari | **Selesai 7 Des 2026** (`f9c776e`, backend `c4b9e42`) |
| **P2** | Dashboard Koordinator + Penguji | 2 hari | **Selesai 7 Des 2026** (`bc9ec54`, backend `33dd807`) |
| **P3** | Dashboard Kaprodi + Admin + Developer | 1–2 hari | **Selesai 7 Des 2026** (`32c79c7`, backend `48b380c`) |
| **P4** | Hapus kode mati, ukur performa, dokumentasi (DESIGN.md + PRD) | 1 hari | belum |

Setiap fase: `npm run guard`, `next build`, uji Playwright pada 360 px & 1366 px, lalu commit terpisah.

---

## 8. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Sebagian data belum tersedia (tenggat, mahasiswa mandek, luaran belum disetujui) | P0 mendahului; bila belum siap, blok ditunda bukan dipaksakan |
| Pengguna kehilangan informasi yang biasa dilihat | Setiap blok yang dibuang diberi tautan "Lihat semua" ke menu asalnya |
| Angka dashboard beda dengan halaman menu (scope/cache) | Satu sumber query + cache invalidation yang sama; uji silang angka |
| Dashboard jadi berat lagi karena bertambah blok | Batas 4 blok (P4) + 1 endpoint agregat (P6) |
| Perubahan menyentuh app shell | Dilarang; hanya area konten (`DESIGN.md` §2.1) |

---

## 9. Kriteria keberhasilan

1. Setiap dashboard **≤ 4 blok**, masing-masing punya maksimal 1 tindakan jelas.
2. **≤ 2 request** per dashboard; waktu muat p95 < 1,5 detik pada 3G cepat.
3. **0 tabel** lebih dari 5 baris di dashboard.
4. Tidak ada data yang tampil identik dengan halaman menu (kecuali angka ringkas).
5. Uji cepat 5 pengguna/peran: "apa langkah berikutnya Anda?" dijawab < 10 detik tanpa membuka menu.

---

## 10. Yang tidak diubah

- Header, sidebar, dropdown peran, collapse (app shell).
- Struktur route & API yang sudah ada (hanya penambahan endpoint ringkas).
- Aturan otorisasi/lingkup; dashboard mengikuti aturan yang berlaku, bukan membuat aturan baru.

---

## 11. Keputusan yang sudah ditetapkan

| No | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Prinsip dashboard = pusat tindakan | **Disetujui** |
| 2 | Grafik | **Maksimal 1 per dashboard**, hanya bila grafik itu memicu keputusan |
| 3 | Batas blok | **Maksimal 4 blok** + 1 baris status utama |
| 4 | Blok Luaran wajib pada mahasiswa | **Ya**, tetapi **tidak menjadi blok baru** — digabung ke blok *Syarat Sidang* (bimbingan 8/8 · laporan approved · luaran wajib approved), masing-masing ✓/✗ dengan tautan ke menu Luaran |
| 5 | Metrik "mahasiswa mandek > 14 hari" (dosen) | **Ya**, menjadi isi blok *Mahasiswa perlu perhatian* (maks 5 baris), bukan blok baru |
| 6 | Endpoint ringkas baru | **Diizinkan**, minimal: `GET /api/mahasiswa/ringkasan`, `GET /api/penguji/ringkasan`, serta penambahan field pada `dosen/stats` (+luaran, +mandek), `koordinator/stats` (+luaran, +bentrok), `kaprodi/stats` (+sebaran per track), `admin/stats` (+must_change_password, +identitas dosen belum lengkap). Semua cache 30–60 s dan tunduk pada `req.scope` |
| 7 | Dashboard developer | **Diganti** menjadi status sistem (health, cadangan terakhir, migrasi/identitas), bukan kartu menu |

### Dampak keputusan terhadap tiap dashboard (jumlah blok final)

| Dashboard | Blok | Grafik |
|---|---|---|
| Mahasiswa | 4 (status alur+CTA · progres bimbingan · syarat sidang · jadwal sidang) | — |
| Dosen | 3 (KPI antrean · antrean tinjauan · perlu perhatian) | — |
| Penguji | 2 (sidang terdekat · belum dinilai) | — |
| Koordinator | 4 (periode aktif · 3 KPI · antrean tindakan · bentrok) | — (grafik pindah ke Rekap Mahasiswa) |
| Kaprodi | 3 (3 angka prodi · antrean keputusan · sebaran per track) | **1** (sebaran per track) |
| Admin | 3 (perlu tindakan · aktivitas terbaru · pintasan) | — |
| Developer | 3 (kesehatan · cadangan terakhir · perlu perhatian) | — |

---

## 12. Catatan implementasi P0 (selesai)

Backend `8990304`, sudah ter-deploy ke produksi dan diuji.

| Endpoint | Isi |
|---|---|
| `GET /api/mahasiswa/ringkasan` | tahap + CTA tunggal, progres bimbingan (+sesi terakhir), syarat sidang (bimbingan 8/8 · laporan · luaran wajib), jadwal sidang, status mandek |
| `GET /api/penguji/ringkasan` | total sidang, jumlah belum dinilai, 3 sidang terdekat |
| `GET /api/dosen/stats` | + `luaran_pending`, + `mahasiswa_mandek` |
| `GET /api/koordinator/stats` | + `luaran_belum`, + `bentrok_jadwal` (tunduk pada `lingkup`) |
| `GET /api/kaprodi/stats` | + `sebaran_track` (track, total, selesai, persen) |
| `GET /api/admin/stats` | + `needs_attention.mahasiswa_belum_ganti_sandi` |

Logika keputusan dipisah ke `utils/ringkasan.js` (murni, tanpa DB): `syaratSidang`, `tahapMahasiswa`, `statusMandek`, `pilihSidangTerdekat`, `hitungBelumDinilai`, `hitungSebaranTrack`.

Hasil uji:
- unit test **104 lulus** (27 test baru untuk ringkasan);
- semua endpoint 200 dengan bentuk data sesuai, `401` tanpa token, `403` bila peran tidak berhak;
- produksi: mahasiswa dengan bimbingan 8/8 → `tahap: sidang`, `syarat_sidang.siap: true`; admin melihat `mahasiswa_belum_ganti_sandi: 33` dan `dosen_tanpa_tanda_tangan: 9`.

Belum ada perubahan UI — P1 akan memakai endpoint ini.

## 13. Catatan implementasi P1 (selesai)

| Dashboard | Sebelum | Sesudah |
|---|---|---|
| Mahasiswa | 870 baris, 4 request daftar | 300 baris, **1 request** (`/api/mahasiswa/ringkasan`) |
| Dosen | 466 baris, 4 request | 200 baris, **1 request** (`/api/dosen/stats` + `antrean`) |

Blok mahasiswa: posisi alur + 1 CTA · progres bimbingan (x/8, sesi terakhir, peringatan mandek) · syarat sidang (bimbingan/laporan/luaran) · jadwal sidang.
Blok dosen: 3 kartu antrean (logbook/laporan/luaran) · ActionPanel 5 pengajuan terlama · kondisi mahasiswa bimbingan (total, siap sidang, mandek >14 hari).

Yang dihapus: tabel dokumen + filter dokumen, daftar aktivitas bimbingan, tabel lengkap mahasiswa bimbingan (semuanya sudah ada di menunya).

Verifikasi: `next build` sukses, `npm run guard` bersih, lint 0 error, uji Playwright 1366 px & 360 px (tanpa gulir mendatar), screenshot diperiksa manual.
Catatan produksi: mahasiswa pada periode yang punya luaran wajib ("Laporan") kini melihat CTA **Lengkapi Luaran** — sesuai aturan gate sidang.

## 14. Catatan implementasi P2 (selesai)

| Dashboard | Sebelum | Sesudah |
|---|---|---|
| Koordinator | 516 baris, 4 request | 222 baris, **1 request** (`/api/koordinator/stats`) |
| Penguji | 326 baris, 2 request | 141 baris, **1 request** (`/api/penguji/ringkasan`) |

Blok koordinator: periode aktif + sisa hari (ditandai bila <=7 hari) · tiga angka tindakan (validasi proposal / belum ada pembimbing / luaran belum lengkap) · ActionPanel 5 antrean terlama · status bentrok jadwal.
Blok penguji: sidang terdekat (maks 3) dengan tombol Nilai · jumlah sidang lewat yang belum dinilai.

Tambahan backend: `koordinator/stats` kini mengirim `periode` dan `antrean`; keduanya tunduk pada lingkup penugasan (`assigned_semesters` / `assigned_tracks`), sehingga koordinator tanpa penugasan mendapat nilai kosong yang konsisten, bukan data seluruh prodi.

Verifikasi: `next build` sukses, `npm run guard` bersih, lint 0 error, Playwright 1366 px (blok tampil, baris sidang + tombol Nilai tampil), data uji sidang/role/password di DB uji dikembalikan seperti semula.
Catatan: cache 30 detik pada `penguji/ringkasan` sempat membuat uji UI pertama menampilkan keadaan kosong — bukan bug, hilang setelah cache kedaluwarsa.

## 15. Catatan implementasi P3 (selesai)

| Dashboard | Sebelum | Sesudah |
|---|---|---|
| Kaprodi | 383 baris, 3 request | 170 baris, **1 request** (`/api/kaprodi/stats`) |
| Admin | 323 baris, 1 request | 192 baris, 1 request (`/api/admin/stats`) |
| Developer | tampilan kesehatan penuh | 214 baris, **1 request** (`/api/developer/ringkasan`) |

Blok kaprodi: 4 angka utama prodi · sebaran per track (satu-satunya grafik di dashboard) · ActionPanel "Perlu perhatian" dari `by_status`.
Blok admin: perlu tindakan (belum ganti sandi, identitas dosen belum lengkap, angkatan kosong, akun nonaktif) · aktivitas akademik berjalan · pintasan. Grafik batang lama admin dihapus sesuai prinsip "maksimal satu grafik, hanya kaprodi".
Blok developer: kesehatan sistem (status, latensi DB, uptime, memori, pil integrasi + migrasi) · cadangan terakhir · daftar perlu perhatian.

Backend baru: `GET /api/developer/ringkasan` (menggabungkan `statusMigrasi`, `statusIntegrasi`, `ringkasanCadangan`, ping DB, uptime/memori) sehingga dashboard developer tetap satu permintaan.

Verifikasi: `next build` sukses, `npm run guard` bersih, lint 0 error, uji Playwright 1366 px (12/12 blok tampil) dan 360 px (kaprodi & developer tanpa gulir mendatar; admin sempat meluber 405 px lalu diperbaiki dengan `min-w-0`/`flex-1` pada baris tindakan).
Catatan: grafik kaprodi sempat dicurigai kosong saat diperiksa secara visual; pengukuran DOM menunjukkan batang benar-benar tergambar (`getBBox` 383×47 px, `fill` terhitung `rgb(34,54,79)`) — label sumbu X juga ada. Nilai kecil karena data uji hanya 1 enrollment proyek3.
Produksi: developer/ringkasan 200 (cadangan 7, migrasi 10/10), kaprodi sebaran nyata (proyek2:1, proyek3:10), admin needs_attention (33 belum ganti sandi, 9 dosen tanpa TTD).

## 16. Hasil akhir (P4)

| Dashboard | Baris sebelum | Baris sesudah | Permintaan API sebelum → sesudah |
|---|---|---|---|
| Mahasiswa | 870 | **295** | 4 → 1 |
| Dosen | 466 | **202** | 4 → 1 |
| Penguji | 326 | **141** | 2 → 1 |
| Koordinator | 516 | **222** | 4 → 1 |
| Kaprodi | 383 | **170** | 3 → 1 |
| Admin | 323 | **190** | 1 → 1 |
| Developer | 5 (+1049 komponen kesehatan) | **214** | 0 → 1 |
| **Total** | 2.889 | **1.434 (-50%)** | 18 → **7** |

Setiap dashboard kini **tepat satu permintaan** (`getSize` tidak lagi 18 panggilan berlapis), maksimal 4 blok, maksimal satu grafik (hanya kaprodi), dan tabel maksimal 5 baris.

Pembersihan: grafik batang admin dihapus, tabel dokumen/aktivitas/bimbingan duplikat dibuang, `developer-client.jsx` tetap dipakai halaman Health/Logs/Devices (tidak diubah), tidak ada pola kartu bertumpuk yang tersisa.

Verifikasi akhir: `next build` sukses · `npm run guard` bersih · lint 0 error · Playwright 1366 px & 360 px untuk seluruh dashboard · produksi: 7 endpoint ringkas merespons 200 (`mahasiswa`, `dosen/stats`, `penguji`, `koordinator/stats`, `kaprodi/stats`, `admin/stats`, `developer/ringkasan`).
