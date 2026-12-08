'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  TriangleAlert,
  UserCheck,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ActionPanel } from '@/components/ui/action-panel';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { ScopeBadge, pesanKosongLingkup, useLingkup } from '@/components/shared/scope-badge';
import { apiRequest } from '@/lib/api';

/**
 * Dashboard koordinator: hambatan operasional periode ini. Empat blok saja,
 * satu permintaan (/api/koordinator/stats). Semua angka mengikuti lingkup
 * penugasan (docs/DASHBOARD_REDESIGN_PLAN.md §5.4).
 */

const JENIS_ANTREAN = {
  proposal: { label: 'Proposal menunggu validasi', href: '/dashboard/koordinator/validasi-proposal' },
  pembimbing: { label: 'Belum punya pembimbing', href: '/dashboard/koordinator/approve-pembimbing' },
};

function formatTanggal(nilai) {
  if (!nilai) return null;
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return null;
  return tanggal.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function KartuAngka({ judul, jumlah, href, ikon: Ikon }) {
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

export default function KoordinatorDashboardPage() {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [stats, setStats] = useState(null);
  const { lingkup } = useLingkup();

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await apiRequest('/api/koordinator/stats', { skipCache: true });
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

  if (memuat) return <LoadingState label="Memuat dashboard koordinator" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const periode = stats?.periode || null;
  const bentrok = Number(stats?.bentrok_jadwal || 0);
  const antrean = (Array.isArray(stats?.antrean) ? stats.antrean : []).map((baris) => {
    const jenis = JENIS_ANTREAN[baris.jenis] || { label: baris.jenis, href: '#' };
    const tanggal = formatTanggal(baris.waktu);
    return {
      id: `${baris.jenis}-${baris.id}`,
      title: `${baris.mahasiswa_nama || 'Mahasiswa'} · ${jenis.label}`,
      meta: [baris.npm, baris.track, tanggal ? `sejak ${tanggal}` : null].filter(Boolean).join(' · '),
      actionLabel: 'Tangani',
      href: jenis.href,
    };
  });

  const totalTindakan =
    Number(stats?.proposal_pending || 0) + Number(stats?.menunggu_pembimbing || 0) + Number(stats?.luaran_belum || 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle={
          totalTindakan > 0
            ? `${totalTindakan} hal menunggu tindakan pada lingkup Anda.`
            : 'Tidak ada hambatan operasional pada lingkup Anda.'
        }
      >
        <ScopeBadge />
      </PageHeader>

      {/* 1. Periode aktif */}
      <Card variant="muted">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <CalendarClock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Periode aktif</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {periode ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--text-strong)]">{periode.nama}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Semester {periode.semester} · {formatTanggal(periode.start_date) || '-'} s.d. {formatTanggal(periode.end_date) || '-'}
                </p>
              </div>
              <span
                className={
                  periode.sisa_hari <= 7
                    ? 'rounded-md border border-[var(--line)] px-2 py-1 font-mono text-sm font-semibold tabular-nums text-[hsl(var(--ctp-peach))]'
                    : 'rounded-md border border-[var(--line)] px-2 py-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-strong)]'
                }
              >
                {periode.sisa_hari} hari lagi
              </span>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              {pesanKosongLingkup(lingkup, 'Belum ada periode aktif pada semester yang Anda tangani.')}
            </p>
          )}
        </CardContent>
      </Card>

      {/* 2. Tiga angka operasional */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Yang menunggu tindakan</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">Klik untuk membuka menunya.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          <KartuAngka
            judul="Validasi proposal"
            jumlah={Number(stats?.proposal_pending || 0)}
            href="/dashboard/koordinator/validasi-proposal"
            ikon={ClipboardList}
          />
          <KartuAngka
            judul="Belum ada pembimbing"
            jumlah={Number(stats?.menunggu_pembimbing || 0)}
            href="/dashboard/koordinator/approve-pembimbing"
            ikon={UserCheck}
          />
          <KartuAngka
            judul="Luaran belum lengkap"
            jumlah={Number(stats?.luaran_belum || 0)}
            href="/dashboard/koordinator/luaran-proyek"
            ikon={PackageCheck}
          />
        </CardContent>
      </Card>

      {/* 3. Lima antrean terlama */}
      <ActionPanel
        title="Antrean tindakan"
        emptyText="Tidak ada proposal atau penugasan pembimbing yang menunggu."
        items={antrean}
        limit={5}
        footer={
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/koordinator/daftar-mahasiswa">
              <span>Rekap mahasiswa</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />

      {/* 4. Bentrok jadwal */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex min-w-0 items-start gap-2.5">
            {bentrok > 0 ? (
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-peach))]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-green))]" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-strong)]">
                {bentrok > 0 ? `${bentrok} jadwal bentrok` : 'Tidak ada jadwal bentrok'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {bentrok > 0
                  ? 'Ada sidang pada tanggal, jam, dan ruangan yang sama.'
                  : 'Jadwal sidang pada lingkup Anda tidak bertabrakan.'}
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/koordinator/jadwal-sidang">
              <CalendarX2 className="h-3.5 w-3.5" />
              <span>Jadwal sidang</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
