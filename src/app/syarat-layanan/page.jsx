import Link from 'next/link';
import ResourcePageShell from '@/components/public/resource-page-shell';
import { CAMPUS_CONTACT } from '@/lib/constants';

const description =
  'Syarat dan ketentuan Kavana untuk penggunaan akun, pengajuan dokumen, bimbingan, dan sidang di D4 Teknik Informatika ULBI.';

export const metadata = {
  title: 'Syarat dan Ketentuan',
  description,
  alternates: { canonical: '/syarat-layanan' },
  openGraph: {
    type: 'article',
    url: '/syarat-layanan',
    title: 'Syarat dan Ketentuan | Kavana',
    description,
  },
};

export default function SyaratLayananPage() {
  return (
    <ResourcePageShell
      title="Syarat dan Ketentuan"
      subtitle="Ketentuan penggunaan Kavana untuk mahasiswa, dosen, dan pengelola akademik D4 Teknik Informatika ULBI."
      updatedLabel="16 Desember 2026"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">1. Akun dan identitas akademik</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Saat mendaftar atau memperbarui profil, mahasiswa wajib menggunakan nama lengkap sesuai data
          akademik, NPM yang benar, dan email kampus miliknya. Registrasi mandiri menerima
          @std.ulbi.ac.id dan @msstudent.ulbi.ac.id serta memerlukan verifikasi melalui kode OTP yang
          dikirim ke email. Nama yang tercatat di Kavana dapat tampil pada dokumen dan hasil ekspor
          akademik. Periksa kembali ejaannya sebelum mengajukan dokumen.
        </p>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Gunakan akun sendiri dan jaga kerahasiaan kata sandi serta kode OTP. Hubungi tim Kavana
          jika akun diduga digunakan orang lain atau data akademik Anda perlu dikoreksi.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">2. Integritas akademik dan dokumen</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Isi proposal, logbook, laporan, dan luaran dengan data yang benar. Gunakan karya sendiri
          atau karya kelompok sesuai ketentuan prodi, cantumkan sumber, dan pastikan Anda berhak
          membagikan setiap berkas. Jika menggunakan Google Drive, pastikan tautan dapat dibuka
          oleh pihak yang ditugaskan untuk meninjau dan batasi aksesnya sesuai kebutuhan.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">3. Proses bimbingan dan sidang</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Catat sesi bimbingan yang benar-benar berlangsung. Dosen pembimbing dapat menyetujui,
          menolak, atau meminta revisi dengan catatan. Jika statusnya Perlu Revisi, mahasiswa dapat
          mengirim tautan hasil perbaikan untuk ditinjau ulang. Pengajuan proposal, bimbingan,
          laporan, dan sidang mengikuti periode serta persyaratan akademik yang berlaku.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">4. Penggunaan akses dan data</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Gunakan hak akses sesuai peran dan penugasan akademik. Dilarang memakai akun orang lain,
          memalsukan catatan, membuka data di luar kewenangan, atau menyebarkan proposal, laporan,
          data identitas, dan hasil ekspor tanpa izin. Ketentuan penggunaan data dijelaskan dalam{' '}
          <Link href="/kebijakan-privasi" className="font-medium underline underline-offset-4">
            Kebijakan Privasi
          </Link>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-strong)]">5. Pembaruan dan bantuan</h2>
        <p className="text-sm leading-relaxed text-[var(--text-body)]">
          Halaman ini memuat versi terbaru ketentuan penggunaan. Untuk masalah akun, kendala teknis,
          atau koreksi data, hubungi tim Kavana melalui{' '}
          <a href={`mailto:${CAMPUS_CONTACT.email}`} className="font-medium break-words underline underline-offset-4">
            {CAMPUS_CONTACT.email}
          </a>.
        </p>
      </section>
    </ResourcePageShell>
  );
}
