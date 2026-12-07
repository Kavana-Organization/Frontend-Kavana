'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActionPanel } from '@/components/ui/action-panel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { kaprodiAPI } from '@/lib/api';

const LABEL_TRACK = {
  proyek1: 'Proyek 1',
  proyek2: 'Proyek 2',
  proyek3: 'Proyek 3',
  internship1: 'Internship 1',
  internship2: 'Internship 2',
};

/**
 * Dashboard kaprodi: gambar besar prodi dalam tiga blok — angka utama, sebaran
 * per track (satu-satunya grafik di dashboard), dan hal yang perlu perhatian.
 * Satu permintaan: GET /api/kaprodi/stats.
 */

function Angka({ label, nilai, keterangan }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3">
      <p className="font-mono text-2xl font-semibold tabular-nums text-[var(--text-strong)]">{nilai}</p>
      <p className="mt-0.5 text-sm text-[var(--text-body)]">{label}</p>
      {keterangan ? <p className="text-xs text-[var(--text-muted)]">{keterangan}</p> : null}
    </div>
  );
}

export default function KaprodiDashboard() {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [stats, setStats] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await kaprodiAPI.getStats().catch(() => ({ ok: false }));
    if (!res?.ok) {
      setGalat(res?.error || 'Ringkasan prodi gagal dimuat');
      setMemuat(false);
      return;
    }
    setStats(res.data);
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) return <LoadingState label="Memuat dashboard kaprodi" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const byStatus = stats?.by_status || {};
  const sebaran = (Array.isArray(stats?.sebaran_track) ? stats.sebaran_track : [])
    .filter((baris) => Number(baris.total) > 0)
    .map((baris) => ({
      nama: LABEL_TRACK[baris.track] || baris.track,
      total: Number(baris.total) || 0,
      selesai: Number(baris.selesai) || 0,
    }));

  const perhatian = [
    Number(byStatus['Menunggu Track'] || 0) > 0 && {
      id: 'tanpa-track',
      title: `${byStatus['Menunggu Track']} mahasiswa belum masuk track`,
      meta: 'Belum ada enrollment aktif pada semester berjalan.',
      actionLabel: 'Lihat',
      href: '/dashboard/kaprodi/daftar-mahasiswa',
    },
    Number(byStatus['Proposal Pending'] || 0) > 0 && {
      id: 'proposal-pending',
      title: `${byStatus['Proposal Pending']} proposal menunggu validasi`,
      meta: 'Menunggu persetujuan koordinator.',
      actionLabel: 'Tinjau',
      href: '/dashboard/kaprodi/validasi-proposal',
    },
    Number(byStatus['Sedang Bimbingan'] || 0) > 0 && {
      id: 'bimbingan',
      title: `${byStatus['Sedang Bimbingan']} mahasiswa sedang bimbingan`,
      meta: 'Pantau logbook dan laporan yang menunggu persetujuan.',
      actionLabel: 'Pantau',
      href: '/dashboard/kaprodi/bimbingan-approve',
    },
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle={
          Number(stats?.siap_sidang || 0) > 0
            ? `${stats.siap_sidang} mahasiswa sudah memenuhi syarat sidang.`
            : 'Belum ada mahasiswa yang memenuhi syarat sidang.'
        }
      />

      {/* 1. Angka utama prodi */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Kondisi prodi</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Angka label="Mahasiswa aktif" nilai={Number(stats?.mahasiswa_aktif || 0)} keterangan={`${Number(stats?.total_mahasiswa || 0)} terdaftar`} />
          <Angka label="Dosen" nilai={Number(stats?.total_dosen || 0)} />
          <Angka label="Siap sidang" nilai={Number(stats?.siap_sidang || 0)} />
          <Angka label="Lulus semester ini" nilai={Number(stats?.lulus_semester_ini || 0)} />
        </CardContent>
      </Card>

      {/* 2. Sebaran per track — satu-satunya grafik di dashboard */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Sebaran mahasiswa per track</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Enrollment aktif dan selesai. Track kosong tidak ditampilkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sebaran.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Belum ada mahasiswa pada track mana pun.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sebaran} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="nama" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface-raised)',
                      border: '1px solid var(--line)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="total" name="Mahasiswa" fill="hsl(var(--ctp-blue))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="selesai" name="Selesai" fill="hsl(var(--ctp-green))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Perlu perhatian */}
      <ActionPanel
        title="Perlu perhatian"
        emptyText="Seluruh mahasiswa sudah pada jalur yang benar."
        items={perhatian}
        limit={5}
      />
    </div>
  );
}
