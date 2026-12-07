'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Database, HardDriveDownload, TriangleAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { apiRequest } from '@/lib/api';

/**
 * Dashboard developer = status sistem, bukan pusat data. Tiga blok: kesehatan,
 * cadangan terakhir, dan hal yang perlu perhatian. Satu permintaan:
 * GET /api/developer/ringkasan.
 */

function formatUptime(detik) {
  const total = Number(detik || 0);
  const hari = Math.floor(total / 86400);
  const jam = Math.floor((total % 86400) / 3600);
  const menit = Math.floor((total % 3600) / 60);
  if (hari > 0) return `${hari} hari ${jam} jam`;
  if (jam > 0) return `${jam} jam ${menit} menit`;
  return `${menit} menit`;
}

function formatUkuran(byte) {
  const nilai = Number(byte || 0);
  if (nilai > 1048576) return `${(nilai / 1048576).toFixed(1)} MB`;
  if (nilai > 1024) return `${(nilai / 1024).toFixed(0)} KB`;
  return `${nilai} B`;
}

function Pil({ ok, children }) {
  return (
    <span
      className={
        ok
          ? 'inline-flex items-center gap-1 rounded-md border border-[var(--line)] px-1.5 py-0.5 text-xs text-[var(--text-body)]'
          : 'inline-flex items-center gap-1 rounded-md border border-[var(--line)] px-1.5 py-0.5 text-xs text-[hsl(var(--ctp-peach))]'
      }
    >
      {ok ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <TriangleAlert className="h-3 w-3" aria-hidden="true" />}
      {children}
    </span>
  );
}

function Metrik({ label, nilai }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3">
      <p className="font-mono text-lg font-semibold tabular-nums text-[var(--text-strong)]">{nilai}</p>
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
    </div>
  );
}

export default function DeveloperDashboardPage() {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [data, setData] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await apiRequest('/api/developer/ringkasan', { skipCache: true });
    if (!res.ok) {
      setGalat(res.error || 'Ringkasan sistem gagal dimuat');
      setMemuat(false);
      return;
    }
    setData(res.data);
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) return <LoadingState label="Memuat ringkasan sistem" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const sehat = data?.kesehatan || {};
  const cadangan = data?.cadangan || {};
  const migrasi = data?.migrasi;
  const integrasi = data?.integrasi || {};
  const perhatian = Array.isArray(data?.perhatian) ? data.perhatian : [];
  const terakhir = cadangan.terakhir || null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Developer Center"
        subtitle={
          sehat.status === 'ok'
            ? 'Sistem berjalan normal.'
            : 'Sistem dalam kondisi terbatas — periksa blok perhatian.'
        }
      />

      {/* 1. Kesehatan sistem */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <Database className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Kesehatan sistem</span>
          </CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Waktu server {sehat.waktu_server ? new Date(sehat.waktu_server).toLocaleString('id-ID') : '-'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Metrik label="Status" nilai={sehat.status === 'ok' ? 'Normal' : 'Terbatas'} />
            <Metrik label="Latensi basis data" nilai={sehat.db?.latency_ms != null ? `${sehat.db.latency_ms} ms` : '-'} />
            <Metrik label="Uptime proses" nilai={formatUptime(sehat.uptime_detik)} />
            <Metrik label="Memori" nilai={`${Number(sehat.memori_mb || 0)} MB`} />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Pil ok={Boolean(sehat.db?.ok)}>Basis data</Pil>
            <Pil ok={Boolean(integrasi.penyimpanan_berkas?.ok)}>
              Penyimpanan {integrasi.penyimpanan_berkas?.mode || '-'}
            </Pil>
            <Pil ok={Boolean(integrasi.turnstile?.ok)}>
              Turnstile {integrasi.turnstile?.aktif ? 'aktif' : 'nonaktif'}
            </Pil>
            <Pil ok={Boolean(integrasi.redis?.ok)}>Redis</Pil>
            {migrasi ? (
              <Pil ok={migrasi.belum.length === 0}>
                Migrasi {migrasi.diterapkan}/{migrasi.total}
              </Pil>
            ) : null}
            <span className="ml-auto font-mono">{sehat.node || ''}</span>
          </div>
        </CardContent>
      </Card>

      {/* 2. Cadangan terakhir */}
      <Card variant="muted">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <HardDriveDownload
              className={
                cadangan.kadaluarsa
                  ? 'mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-peach))]'
                  : 'mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-green))]'
              }
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-strong)]">
                {terakhir
                  ? `Cadangan terakhir ${cadangan.umur_jam} jam lalu`
                  : 'Belum ada cadangan basis data'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {terakhir
                  ? `${terakhir.nama} · ${formatUkuran(terakhir.ukuran)} · ${Number(cadangan.jumlah || 0)} berkas tersimpan`
                  : `Retensi ${Number(cadangan.retensi_hari || 0)} hari.`}
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/developer/backup">
              <span>Kelola cadangan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* 3. Perlu perhatian */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Perlu perhatian</CardTitle>
        </CardHeader>
        <CardContent>
          {perhatian.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
              <CheckCircle2 className="h-4 w-4 text-[hsl(var(--ctp-green))]" aria-hidden="true" />
              <span>Tidak ada temuan. Semua pemeriksaan lolos.</span>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {perhatian.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <TriangleAlert
                      className={
                        item.tingkat === 'tinggi'
                          ? 'h-4 w-4 shrink-0 text-[hsl(var(--ctp-red))]'
                          : 'h-4 w-4 shrink-0 text-[hsl(var(--ctp-peach))]'
                      }
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm text-[var(--text-body)]">{item.label}</span>
                  </div>
                  <Link
                    href={item.href}
                    className="shrink-0 text-xs font-medium text-[var(--accent)] underline-offset-4 hover:underline"
                  >
                    Periksa
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
