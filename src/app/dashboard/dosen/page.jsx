'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardCheck, FileText, PackageCheck, UserCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ActionPanel } from '@/components/ui/action-panel';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { apiRequest } from '@/lib/api';

/**
 * Dashboard dosen = inbox kerja. Tiga blok: angka antrean, lima pengajuan
 * terlama, dan kondisi mahasiswa bimbingan (docs/DASHBOARD_REDESIGN_PLAN.md §5.2).
 * Satu permintaan saja: /api/dosen/stats.
 */

const JENIS = {
  bimbingan: {
    label: 'Logbook bimbingan',
    href: '/dashboard/dosen/bimbingan-approve',
  },
  laporan: {
    label: 'Laporan sidang lama',
    href: '/dashboard/dosen/laporan-approve',
  },
  luaran: {
    label: 'Luaran proyek',
    href: '/dashboard/dosen/luaran-approve',
  },
};

function umurPengajuan(nilai) {
  if (!nilai) return null;
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return null;
  const hari = Math.floor((Date.now() - tanggal.getTime()) / 86400000);
  if (hari <= 0) return 'hari ini';
  if (hari === 1) return '1 hari';
  return `${hari} hari`;
}

function KartuAntrean({ judul, jumlah, href, ikon: Ikon }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3 transition-colors hover:bg-[var(--surface-sunken)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Ikon className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <span className="truncate text-sm text-[var(--text-body)]">{judul}</span>
      </div>
      <span className="font-mono text-xl font-semibold tabular-nums text-[var(--text-strong)]">{jumlah}</span>
    </Link>
  );
}

export default function DosenDashboardPage() {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [stats, setStats] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await apiRequest('/api/dosen/stats', { skipCache: true });
    if (!res.ok) {
      setGalat(res.error || 'Ringkasan dashboard gagal dimuat');
      setMemuat(false);
      return;
    }
    setStats(res.data);
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) return <LoadingState label="Memuat dashboard dosen" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const antrean = Array.isArray(stats?.antrean) ? stats.antrean : [];
  const totalAntrean =
    Number(stats?.bimbingan_pending || 0) + Number(stats?.laporan_pending || 0) + Number(stats?.luaran_pending || 0);

  const itemAntrean = antrean.map((baris) => {
    const jenis = JENIS[baris.jenis] || { label: baris.jenis, href: '#' };
    const umur = umurPengajuan(baris.waktu);
    return {
      id: `${baris.jenis}-${baris.id}`,
      title: `${baris.mahasiswa_nama || 'Mahasiswa'} · ${baris.judul || jenis.label}`,
      meta: [baris.npm, jenis.label, umur ? `menunggu ${umur}` : null].filter(Boolean).join(' · '),
      actionLabel: 'Tinjau',
      href: jenis.href,
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle={
          totalAntrean > 0
            ? `${totalAntrean} pengajuan menunggu keputusan Anda.`
            : 'Tidak ada pengajuan yang menunggu saat ini.'
        }
      />

      {/* 1. Angka antrean */}
      <Card variant="muted">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Antrean tinjauan</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Klik untuk membuka daftar lengkap pada menunya.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          <KartuAntrean
            judul="Logbook"
            jumlah={Number(stats?.bimbingan_pending || 0)}
            href="/dashboard/dosen/bimbingan-approve"
            ikon={ClipboardCheck}
          />
          <KartuAntrean
            judul="Laporan Lama"
            jumlah={Number(stats?.laporan_pending || 0)}
            href="/dashboard/dosen/laporan-approve"
            ikon={FileText}
          />
          <KartuAntrean
            judul="Persetujuan Luaran"
            jumlah={Number(stats?.luaran_pending || 0)}
            href="/dashboard/dosen/luaran-approve"
            ikon={PackageCheck}
          />
        </CardContent>
      </Card>

      {/* 2. Lima pengajuan terlama */}
      <ActionPanel
        title="Perlu tindakan Anda"
        emptyText="Semua pengajuan sudah ditinjau. Tidak ada yang menunggu."
        items={itemAntrean}
        limit={5}
        footer={
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/dosen/bimbingan-approve">
              <span>Buka antrean</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />

      {/* 3. Kondisi mahasiswa bimbingan */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <UserCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Mahasiswa bimbingan</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-[var(--line)] p-2">
              <p className="font-mono text-lg font-semibold tabular-nums text-[var(--text-strong)]">
                {Number(stats?.total_mahasiswa || 0)}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Total</p>
            </div>
            <div className="rounded-lg border border-[var(--line)] p-2">
              <p className="font-mono text-lg font-semibold tabular-nums text-[var(--text-strong)]">
                {Number(stats?.siap_sidang || 0)}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Siap sidang</p>
            </div>
            <div className="rounded-lg border border-[var(--line)] p-2">
              <p className="font-mono text-lg font-semibold tabular-nums text-[hsl(var(--ctp-peach))]">
                {Number(stats?.mahasiswa_mandek || 0)}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Mandek &gt;14 hari</p>
            </div>
          </div>
          {Number(stats?.mahasiswa_mandek || 0) > 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              Mahasiswa mandek adalah yang bimbingannya belum 8 sesi dan tidak ada aktivitas lebih dari 14 hari.
            </p>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/dosen/mahasiswa-bimbingan">
              <span>Lihat mahasiswa bimbingan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
