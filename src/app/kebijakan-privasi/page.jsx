import Link from 'next/link';
import ResourcePageShell from '@/components/public/resource-page-shell';
import { CAMPUS_CONTACT } from '@/lib/constants';

const description =
  'Cara Kavana menggunakan data akun dan akademik, membatasi akses, dan menerima permintaan terkait data pribadi.';

export const metadata = {
  title: 'Kebijakan Privasi',
  description,
  alternates: { canonical: '/kebijakan-privasi' },
  openGraph: {
    type: 'article',
    url: '/kebijakan-privasi',
    title: 'Kebijakan Privasi | Kavana',
    description,
  },
};

export default function KebijakanPrivasiPage() {
  return (
    <ResourcePageShell
      title="Kebijakan Privasi"
      subtitle="Cara Kavana menangani data akun dan data akademik dalam layanan D4 Teknik Informatika ULBI."
      updatedLabel="16 Desember 2026"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">1. Data yang digunakan</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-body)]">
          <li>
            <strong>Akun dan profil.</strong> Nama, email, nomor WhatsApp, foto profil jika
            ditambahkan, serta data identitas sesuai peran seperti NPM, angkatan, dan jalur
            mahasiswa atau kode dosen, NIDN, dan NIK jika diisi.
          </li>
          <li>
            <strong>Data akademik.</strong> Track dan kelompok, penugasan dosen, judul dan tautan
            proposal, catatan bimbingan dan revisi, jadwal sidang, laporan, luaran, serta status
            pengajuan dan peninjauannya.
          </li>
          <li>
            <strong>Data teknis.</strong> Catatan aktivitas dan audit, waktu serta hasil percobaan
            masuk atau daftar, informasi peramban dan perangkat, alamat IP, penyedia internet, dan
            perkiraan lokasi berdasarkan IP jika tersedia.
          </li>
        </ul>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Data berasal dari isian pengguna, pembuatan atau impor akun oleh admin, aktivitas di
          Kavana, dan pencatatan teknis saat layanan digunakan.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">2. Tujuan penggunaan</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Kavana menggunakan data untuk mengelola akun, memverifikasi email melalui OTP, menjalankan
          proses akademik, mengirim pemberitahuan, serta menyusun dokumen dan ekspor untuk keperluan
          prodi. Catatan teknis membantu mendeteksi penyalahgunaan, memantau layanan, dan menelusuri
          gangguan.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">3. Hak akses dan layanan eksternal</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Akses data di Kavana mengikuti peran dan penugasan. Mahasiswa, pembimbing, penguji,
          koordinator, dan kaprodi melihat informasi sesuai kewenangannya. Admin dan pengelola
          teknis menangani data sesuai hak akses untuk administrasi akun, dukungan, dan audit.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-body)]">
          <li>Penyedia email mengirimkan kode OTP dan pemberitahuan yang dikirim melalui email.</li>
          <li>Cloudflare Turnstile membantu melindungi proses masuk dari bot.</li>
          <li>ipapi.co membantu mengenali penyedia internet dan perkiraan lokasi dari alamat IP.</li>
          <li>Cloudinary digunakan untuk foto profil yang diunggah.</li>
          <li>
            Kavana menyimpan tautan dokumen yang dimasukkan pengguna. Dokumen yang ditautkan
            melalui Google Drive mengikuti pengaturan akses pada Google Drive.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">4. Sesi dan penyimpanan data</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Kavana menggunakan penyimpanan sesi dan cookie di peramban untuk mendukung proses
          masuk, menyimpan preferensi antarmuka, dan mencegah pencatatan kunjungan halaman
          masuk atau daftar secara berulang dalam waktu singkat.
        </p>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Catatan akademik, data akun, dan catatan teknis digunakan untuk keperluan yang berbeda.
          Untuk mengetahui masa simpan kategori tertentu atau dampaknya terhadap permintaan
          penghapusan, hubungi tim Kavana.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">5. Permintaan terkait data pribadi</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Untuk meminta informasi, akses, salinan, koreksi, atau penghapusan data pribadi, hubungi{' '}
          <a href={`mailto:${CAMPUS_CONTACT.email}`} className="font-medium break-words underline underline-offset-4">
            {CAMPUS_CONTACT.email}
          </a>. Jelaskan data yang dimaksud dan permintaan Anda. Permintaan ditangani sesuai
          ketentuan yang berlaku, termasuk kewajiban penyimpanan arsip akademik.
        </p>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Rujukan hak pengguna tersedia di{' '}
          <a
            href="https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022"
            className="font-medium underline underline-offset-4"
          >
            UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi
          </a>. Untuk aturan penggunaan akun dan dokumen, lihat{' '}
          <Link href="/syarat-layanan" className="font-medium underline underline-offset-4">
            Syarat dan Ketentuan
          </Link>.
        </p>
      </section>
    </ResourcePageShell>
  );
}
