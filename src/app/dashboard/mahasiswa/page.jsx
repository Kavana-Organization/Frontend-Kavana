'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  FileText,
  ListChecks,
  MessageSquare,
  TriangleAlert,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { apiRequest } from '@/lib/api';

/**
 * Dashboard mahasiswa: satu pertanyaan "di mana posisi saya dan apa langkah
 * berikutnya". Empat blok saja — rincian tiap tahap ada di menunya masing-masing
 * (docs/DASHBOARD_REDESIGN_PLAN.md §5.1).
 */

const LANGKAH = ['track', 'proposal', 'bimbingan', 'laporan', 'luaran', 'sidang', 'selesai'];
const LABEL_LANGKAH = {
  track: 'Track',
  proposal: 'Proposal',
  bimbingan: 'Bimbingan',
  laporan: 'Laporan',
  luaran: 'Luaran',
  sidang: 'Sidang',
  selesai: 'Selesai',
};

function formatTanggal(nilai) {
  if (!nilai) return null;
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return null;
  return tanggal.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatJam(nilai) {
  if (!nilai) return null;
  return String(nilai).slice(0, 5);
}

function Langkah({ aktif }) {
  const posisi = Math.max(0, LANGKAH.indexOf(aktif));
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      {LANGKAH.slice(0, 6).map((kunci, index) => {
        const selesai = index < posisi;
        const sekarang = index === posisi;
        return (
          <li key={kunci} className="flex items-center gap-1.5">
            {selesai ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--ctp-green))]" aria-hidden="true" />
            ) : (
              <CircleDashed
                className={sekarang ? 'h-3.5 w-3.5 text-[var(--accent)]' : 'h-3.5 w-3.5 text-[var(--text-muted)]'}
                aria-hidden="true"
              />
            )}
            <span
              className={
                sekarang
                  ? 'font-medium text-[var(--text-strong)]'
                  : selesai
                    ? 'text-[var(--text-body)]'
                    : 'text-[var(--text-muted)]'
              }
            >
              {LABEL_LANGKAH[kunci]}
            </span>
            {index < 5 && <span className="text-[var(--text-muted)]">·</span>}
          </li>
        );
      })}
    </ol>
  );
}

function BarisSyarat({ ok, judul, keterangan, href }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] py-2 last:border-b-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-2">
        {ok ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-green))]" aria-hidden="true" />
        ) : (
          <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="text-sm text-[var(--text-strong)]">{judul}</p>
          <p className="text-xs text-[var(--text-muted)]">{keterangan}</p>
        </div>
      </div>
      {!ok && href && (
        <Button asChild variant="ghost" size="sm">
          <Link href={href}>
            <span>Buka</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    </div>
  );
}

export default function MahasiswaDashboardPage() {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [data, setData] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await apiRequest('/api/mahasiswa/ringkasan', { skipCache: true });
    if (!res.ok) {
      setGalat(res.error || 'Ringkasan dashboard gagal dimuat');
      setMemuat(false);
      return;
    }
    setData(res.data);
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) return <LoadingState label="Memuat dashboard mahasiswa" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const tahap = data?.tahap || { tahap: 'track', label: 'Belum memilih track', cta: null, kurang: [] };
  const bimbingan = data?.bimbingan || { approved: 0, target: 8, terakhir: null };
  const syarat = data?.syarat_sidang || { bimbingan: { ok: false }, laporan: { ok: false }, luaran: { ok: true } };
  const sidang = data?.sidang || null;
  const mandek = data?.mandek || { mandek: false };
  const progres = Math.min(100, Math.round((Number(bimbingan.approved) / Number(bimbingan.target || 8)) * 100));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle={data?.enrollment?.track ? `${data.enrollment.track} · ${data.mahasiswa?.nama || ''}` : 'Pantau posisi akademik Anda dan langkah berikutnya.'}
      />

      {/* 1. Posisi + satu tindakan */}
      <Card variant="muted">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Posisi Anda sekarang</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">{tahap.label}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Langkah aktif={tahap.tahap} />
          {tahap.cta && (
            <Button asChild size="sm">
              <Link href={tahap.cta.href}>
                <span>{tahap.cta.label}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* 2. Progres bimbingan */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
              <MessageSquare className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Bimbingan</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-end justify-between gap-2">
              <p className="text-2xl font-semibold text-[var(--text-strong)] font-mono tabular-nums">
                {bimbingan.approved}/{bimbingan.target}
              </p>
              <span className="text-xs text-[var(--text-muted)]">sesi disetujui</span>
            </div>
            <Progress value={progres} aria-label={`Progres bimbingan ${progres}%`} />
            <p className="text-xs text-[var(--text-muted)]">
              {bimbingan.terakhir
                ? `Terakhir: ${bimbingan.terakhir.topik || 'tanpa topik'} · ${formatTanggal(bimbingan.terakhir.tanggal) || '-'}`
                : 'Belum ada catatan bimbingan.'}
            </p>
            {mandek.mandek && (
              <p className="flex items-start gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] p-2 text-xs text-[var(--text-body)]">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--ctp-peach))]" aria-hidden="true" />
                <span>{mandek.alasan}. Segera lanjutkan bimbingan.</span>
              </p>
            )}
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/mahasiswa/bimbingan">
                <span>Lihat riwayat bimbingan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* 3. Syarat sidang */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
              <ListChecks className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Syarat sidang</span>
            </CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              {syarat.bimbingan.ok && syarat.laporan.ok && syarat.luaran.ok
                ? 'Semua syarat terpenuhi.'
                : `${tahap.kurang?.length || 0} hal belum terpenuhi.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarisSyarat
              ok={syarat.bimbingan.ok}
              judul={`Bimbingan ${syarat.bimbingan.nilai ?? 0}/${syarat.bimbingan.target ?? 8}`}
              keterangan="Minimal 8 sesi disetujui dosen pembimbing"
              href="/dashboard/mahasiswa/bimbingan"
            />
            <BarisSyarat
              ok={syarat.laporan.ok}
              judul={`Laporan sidang ${syarat.laporan.status || 'belum diunggah'}`}
              keterangan="Harus disetujui dosen sebelum sidang"
              href="/dashboard/mahasiswa/laporan"
            />
            <BarisSyarat
              ok={syarat.luaran.ok}
              judul={
                syarat.luaran.berlaku
                  ? `Luaran wajib ${syarat.luaran.disetujui}/${syarat.luaran.total}`
                  : 'Luaran wajib tidak ada'
              }
              keterangan={
                syarat.luaran.berlaku
                  ? 'Disetujui dosen pembimbing'
                  : 'Periode ini tidak menetapkan luaran wajib'
              }
              href="/dashboard/mahasiswa/luaran"
            />
          </CardContent>
        </Card>
      </div>

      {/* 4. Jadwal sidang */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <CalendarDays className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Jadwal sidang</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sidang ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--text-strong)]">
                  {formatTanggal(sidang.tanggal) || '-'} · {formatJam(sidang.waktu) || '-'}
                  {sidang.ruangan ? ` · ${sidang.ruangan}` : ''}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {sidang.hasil_sidang
                    ? `Hasil: ${String(sidang.hasil_sidang).replace(/_/g, ' ')}`
                    : 'Hasil belum ditetapkan'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={sidang.hasil_sidang || sidang.status || 'pending'} label={sidang.hasil_sidang ? 'Hasil' : 'Terjadwal'} />
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard/mahasiswa/hasil">
                    <span>Lihat hasil</span>
                    <FileText className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Belum dijadwalkan. Jadwal ditetapkan koordinator setelah syarat sidang terpenuhi.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
