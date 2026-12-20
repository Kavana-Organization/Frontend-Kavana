'use client';

import { PanelSidang } from '@/components/shared/penilaian-sidang';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Clock, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { useAuthStore } from '@/store/auth-store';
import { apiRequest } from '@/lib/api';
import { formatAcademicDate } from '@/lib/status-tone';

const LUARAN_HREF = '/dashboard/mahasiswa/luaran';
const REVISI_HREF = '/dashboard/mahasiswa/revisi-sidang';

const PROPOSAL_LABEL = {
  approved: 'Disetujui',
  pending: 'Menunggu review',
  rejected: 'Ditolak',
};

const LAPORAN_LABEL = {
  approved: 'Disetujui',
  pending: 'Menunggu review',
  submitted: 'Menunggu review',
  rejected: 'Perlu perbaikan',
};

const HASIL_SIDANG = {
  lulus: { label: 'Lulus Sidang', status: 'approved', desc: 'Anda telah dinyatakan lulus sidang.' },
  lulus_revisi: { label: 'Lulus dengan Revisi', status: 'pending', desc: 'Lihat catatan dan status revisi sidang Anda.', href: REVISI_HREF, action: 'Lihat revisi sidang' },
  tidak_lulus: { label: 'Tidak Lulus Sidang', status: 'rejected', desc: 'Silakan berkonsultasi dengan koordinator dan dosen pembimbing untuk jadwal ulang.' },
};

function sidangTerbaru(records, enrollment, mulaiPeriode) {
  const rows = Array.isArray(records) ? records : records?.tanggal ? [records] : [];
  const mulai = mulaiPeriode?.slice(0, 10);
  return rows
    .filter((row) => !enrollment || (
      (!row.track || row.track === enrollment.track) &&
      (!mulai || row.tanggal?.slice(0, 10) >= mulai)
    ))
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)) || String(b.waktu).localeCompare(String(a.waktu)))[0];
}

function statusAkademik({ enrollment, bimbingan, laporan, wajib, dariLuaran, sidang }) {
  const hasil = HASIL_SIDANG[sidang?.hasil_sidang ?? sidang?.hasil];
  if (hasil) return hasil;
  if (sidang?.status === 'completed') {
    return { label: 'Menunggu Hasil Sidang', status: 'pending', desc: 'Sidang telah selesai. Hasil akan tampil setelah dicatat.' };
  }
  if (sidang?.tanggal) {
    const jadwal = [formatAcademicDate(sidang.tanggal), sidang.waktu?.slice(0, 5), sidang.ruangan].filter(Boolean);
    return { label: 'Sidang Terjadwal', status: 'terjadwal', desc: jadwal.join(' · ') };
  }
  if (enrollment?.status_proposal === 'pending') {
    return { label: 'Proposal Sedang Direview', status: 'pending', desc: 'Proposal sedang ditinjau oleh koordinator program studi.' };
  }
  if (enrollment?.status_proposal === 'rejected') {
    return { label: 'Proposal Ditolak', status: 'rejected', desc: 'Perbaiki proposal sesuai catatan koordinator.' };
  }
  if (enrollment?.status_proposal !== 'approved') {
    return { label: 'Belum Mengajukan Proposal', status: 'draft', desc: 'Pilih track lalu ajukan proposal.' };
  }
  if (bimbingan.approved < bimbingan.target) {
    return { label: 'Dalam Proses Bimbingan', status: 'info', desc: `Lengkapi minimal ${bimbingan.target} sesi bimbingan yang disetujui pembimbing.` };
  }

  const bukaLuaran = { href: LUARAN_HREF, action: 'Buka Luaran Proyek' };
  if (!dariLuaran && !laporan.ok) {
    if (laporan.status === 'rejected') {
      return { ...bukaLuaran, label: 'Laporan Sidang Perlu Perbaikan', status: 'rejected', desc: 'Buka catatan pembimbing untuk memperbaiki laporan.' };
    }
    if (['pending', 'submitted'].includes(laporan.status)) {
      return { ...bukaLuaran, label: 'Laporan Sidang Menunggu Review', status: 'pending', desc: 'Laporan sudah dikirim dan sedang menunggu persetujuan pembimbing.' };
    }
    return { ...bukaLuaran, label: 'Laporan Sidang Belum Dikirim', status: 'draft', desc: 'Kirim berkas melalui formulir laporan sidang di Luaran Proyek.' };
  }
  if (wajib.revisi) {
    return { ...bukaLuaran, label: 'Luaran Wajib Perlu Perbaikan', status: 'rejected', desc: 'Buka catatan pembimbing lalu kirim ulang luaran yang perlu diperbaiki.' };
  }
  if (wajib.belumDikirim) {
    return { ...bukaLuaran, label: 'Luaran Wajib Belum Lengkap', status: 'draft', desc: `${wajib.belumDikirim} luaran wajib belum dikirim.` };
  }
  if (wajib.menunggu) {
    return { ...bukaLuaran, label: 'Luaran Wajib Menunggu Review', status: 'pending', desc: `${wajib.menunggu} luaran wajib sudah dikirim dan menunggu persetujuan pembimbing.` };
  }
  return { label: 'Menunggu Penjadwalan Sidang', status: 'terjadwal', desc: 'Syarat sidang sudah terpenuhi. Jadwal akan tampil setelah ditetapkan koordinator.' };
}

export default function HasilPage() {
  const router = useRouter();
  const { role } = useAuthStore();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const muat = useCallback(async () => {
    try {
      const [ringkasan, luaran, riwayat] = await Promise.all([
        apiRequest('/api/mahasiswa/ringkasan', { skipCache: true }),
        apiRequest('/api/mahasiswa/luaran', { skipCache: true }),
        apiRequest('/api/mahasiswa/sidang', { skipCache: true }),
      ]);
      if (!ringkasan.ok || !luaran.ok || !riwayat.ok) {
        throw new Error(ringkasan.error || luaran.error || riwayat.error || 'Status akademik gagal dimuat.');
      }
      const sidang = sidangTerbaru(riwayat.data?.data ?? riwayat.data, ringkasan.data.enrollment, luaran.data.jadwal?.start_date);
      setData({ ringkasan: ringkasan.data, luaran: luaran.data, sidang });
      setError(null);
    } catch (err) {
      setError(err.message || 'Status akademik gagal dimuat.');
    }
  }, []);

  useEffect(() => {
    if (!role) return;
    if (role !== 'mahasiswa') {
      router.replace(`/dashboard/${role}`);
      return;
    }
    void muat();
  }, [muat, role, router]);

  if (error) return <><PanelSidang mode="hasil" /><ErrorState title="Hasil akhir gagal dimuat" description={error} onRetry={muat} /></>;
  if (!data) return <LoadingState variant="dashboard" label="Memuat hasil akhir" />;

  const { ringkasan, luaran, sidang } = data;
  const { enrollment } = ringkasan;
  const bimbingan = ringkasan.bimbingan ?? { approved: 0, target: 8 };
  const laporan = ringkasan.syarat_sidang?.laporan ?? {};
  const dariLuaran = luaran.laporan_dari_luaran === true;
  const daftarWajib = (luaran.daftar ?? []).filter((item) => item.wajib);
  const wajib = {
    total: daftarWajib.length,
    disetujui: daftarWajib.filter((item) => item.submission_status === 'approved').length,
    menunggu: daftarWajib.filter((item) => item.submission_status === 'submitted').length,
    revisi: daftarWajib.filter((item) => item.submission_status === 'rejected').length,
    belumDikirim: daftarWajib.filter((item) => !item.submission_status).length,
  };
  const cfg = statusAkademik({ enrollment, bimbingan, laporan, wajib, dariLuaran, sidang });
  const hasil = HASIL_SIDANG[sidang?.hasil_sidang ?? sidang?.hasil];
  const dosen = enrollment?.dosen_nama || sidang?.dosen_nama;
  const rincianWajib = [
    wajib.revisi && `${wajib.revisi} perlu perbaikan`,
    wajib.belumDikirim && `${wajib.belumDikirim} belum dikirim`,
    wajib.menunggu && `${wajib.menunggu} menunggu review`,
  ].filter(Boolean).join(' · ');

  const kartu = [
    { title: 'Proposal', ok: enrollment?.status_proposal === 'approved', sub: PROPOSAL_LABEL[enrollment?.status_proposal] || 'Belum diajukan' },
    { title: 'Bimbingan', ok: bimbingan.approved >= bimbingan.target, sub: `${bimbingan.approved}/${bimbingan.target} disetujui` },
    ...(!dariLuaran ? [{ title: 'Laporan Sidang', ok: laporan.ok, sub: LAPORAN_LABEL[laporan.status] || 'Belum dikirim' }] : []),
    ...(wajib.total ? [{ title: 'Luaran Wajib', ok: wajib.disetujui === wajib.total, sub: `${wajib.disetujui}/${wajib.total} disetujui`, detail: rincianWajib }] : []),
    { title: 'Sidang', ok: Boolean(hasil?.status === 'approved' || sidang?.status === 'completed'), sub: hasil?.label || (sidang?.status === 'completed' ? 'Menunggu hasil' : sidang?.tanggal ? 'Terjadwal' : 'Belum terjadwal') },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-6">
      <PageHeader title="Nilai & Hasil Akhir" subtitle="Status kelulusan sidang, nilai akhir, dan ringkasan pemenuhan syarat akademik." />
      <PanelSidang mode="hasil" />

      <Card variant="muted" className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <StatusBadge status={cfg.status} label="Status Akademik" />
            <h2 className="break-words text-xl font-bold text-[var(--text-strong)] sm:text-2xl">{cfg.label}</h2>
            <p className="max-w-xl break-words text-sm text-[var(--text-muted)]">{cfg.desc}</p>
          </div>
          {cfg.href && (
            <Button asChild className="self-start sm:self-auto">
              <Link href={cfg.href}>{cfg.action}<ArrowRight className="size-4" aria-hidden="true" /></Link>
            </Button>
          )}
        </div>
      </Card>

      {enrollment && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kartu.map((item) => (
            <Card variant="muted" key={item.title}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[var(--text-muted)]">{item.title}</p>
                  {item.ok
                    ? <CheckCircle2 className="size-4 text-[hsl(var(--ctp-green))]" aria-hidden="true" />
                    : <Clock className="size-4 text-[var(--text-muted)]" aria-hidden="true" />}
                </div>
                <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-[var(--text-strong)]">{item.sub}</p>
                {item.detail && <p className="mt-1 text-xs text-[var(--text-muted)]">{item.detail}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {dosen && (
        <Card variant="muted">
          <CardContent className="flex items-center gap-3.5 p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] text-[var(--text-strong)]">
              <User className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--text-muted)]">Dosen Pembimbing</p>
              <p className="mt-0.5 break-words text-sm font-semibold text-[var(--text-strong)]">{dosen}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
