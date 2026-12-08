'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, ClipboardCheck, TriangleAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { apiRequest } from '@/lib/api';

/**
 * Dashboard penguji: hanya dua hal — sidang terdekat yang harus dinilai dan
 * jumlah sidang lewat yang belum dinilai (docs/DASHBOARD_REDESIGN_PLAN.md §5.3).
 */

function formatTanggal(nilai) {
  if (!nilai) return '-';
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return '-';
  return tanggal.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

const jam = (nilai) => (nilai ? String(nilai).slice(0, 5) : '-');

export default function PengujiDashboardPage() {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [data, setData] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await apiRequest('/api/penguji/ringkasan', { skipCache: true });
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

  if (memuat) return <LoadingState label="Memuat dashboard penguji" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const terdekat = Array.isArray(data?.terdekat) ? data.terdekat : [];
  const belumDinilai = Number(data?.belum_dinilai || 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle={
          terdekat.length > 0
            ? `${terdekat.length} sidang terdekat menunggu Anda.`
            : 'Belum ada sidang terjadwal untuk Anda.'
        }
      />

      {/* 1. Sidang terdekat */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <CalendarDays className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Sidang terdekat</span>
          </CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Maksimal tiga sidang terdekat; daftar lengkap ada di menu Sidang Penguji.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {terdekat.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Belum ada sidang yang dijadwalkan untuk Anda.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {terdekat.map((sidang) => (
                <li key={sidang.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-strong)]">
                      {sidang.mahasiswa_nama || 'Mahasiswa'}
                      <span className="ml-2 font-mono text-xs text-[var(--text-muted)]">{sidang.npm || ''}</span>
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatTanggal(sidang.tanggal)} · {jam(sidang.waktu)}
                      {sidang.ruangan ? ` · ${sidang.ruangan}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={sidang.status || 'scheduled'} label="Terjadwal" />
                    <Button asChild size="sm">
                      <Link href="/dashboard/penguji/sidang">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        <span>Nilai</span>
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 2. Belum dinilai */}
      <Card variant="muted">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex min-w-0 items-start gap-2.5">
            {belumDinilai > 0 ? (
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-peach))]" aria-hidden="true" />
            ) : (
              <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ctp-green))]" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-strong)]">
                {belumDinilai > 0 ? `${belumDinilai} sidang belum dinilai` : 'Semua sidang sudah dinilai'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Sidang yang tanggalnya sudah lewat tetapi hasilnya belum diisi.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/penguji/sidang">
              <span>Buka daftar sidang</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
