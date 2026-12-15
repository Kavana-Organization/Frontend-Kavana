'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, FileClock, KeyRound, PenLine, Upload, UserCog, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { adminAPI } from '@/lib/api';

/**
 * Dashboard admin: tiga blok — data akun yang perlu dibereskan, aktivitas
 * akademik yang sedang berjalan, dan pintasan pekerjaan harian.
 * Satu permintaan: GET /api/admin/stats.
 */

function BarisTindakan({ judul, jumlah, keterangan, href, ikon: Ikon, penting }) {
  return (
    <Link
      href={href}
      className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3 transition-colors hover:bg-[var(--surface-sunken)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Ikon className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[var(--text-strong)]">{judul}</p>
          <p className="truncate text-xs text-[var(--text-muted)]">{keterangan}</p>
        </div>
      </div>
      <span
        className={(penting && Number(jumlah) > 0
            ? 'shrink-0 font-mono text-lg font-semibold tabular-nums text-[hsl(var(--ctp-peach))]'
            : 'shrink-0 font-mono text-lg font-semibold tabular-nums text-[var(--text-strong)]')}
      >
        {Number(jumlah || 0)}
      </span>
    </Link>
  );
}

function Angka({ label, nilai }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3">
      <p className="font-mono text-xl font-semibold tabular-nums text-[var(--text-strong)]">{Number(nilai || 0)}</p>
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const developerWorkspace = usePathname().startsWith('/dashboard/developer/');
  const basePath = developerWorkspace ? '/dashboard/developer' : '/dashboard/admin';
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState(null);
  const [stats, setStats] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const res = await adminAPI.getStats().catch(() => ({ ok: false }));
    if (!res?.ok) {
      setGalat(res?.error || 'Ringkasan admin gagal dimuat');
      setMemuat(false);
      return;
    }
    setStats(res.data);
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) return <LoadingState label="Memuat dashboard admin" />;
  if (galat) return <ErrorState title="Dashboard gagal dimuat" description={galat} onRetry={muat} />;

  const perhatian = stats?.needs_attention || {};
  const jumlahPerhatian =
    Number(perhatian.mahasiswa_belum_ganti_sandi || 0) +
    Number(perhatian.dosen_tanpa_tanda_tangan || 0) +
    Number(perhatian.mahasiswa_tanpa_angkatan || 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={developerWorkspace ? 'Ringkasan Admin' : 'Dashboard'}
        subtitle={
          jumlahPerhatian > 0
            ? `${jumlahPerhatian} data akun perlu dibereskan.`
            : 'Data akun sudah lengkap.'
        }
      />

      {/* 1. Perlu tindakan */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Perlu tindakan</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Klik untuk membuka daftar yang harus dibereskan.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <BarisTindakan
            judul="Belum ganti sandi"
            jumlah={perhatian.mahasiswa_belum_ganti_sandi}
            keterangan="Akun mahasiswa masih memakai sandi awal"
            href={`${basePath}/kelola-users`}
            ikon={KeyRound}
            penting
          />
          <BarisTindakan
            judul="Identitas dosen belum lengkap"
            jumlah={perhatian.dosen_tanpa_tanda_tangan}
            keterangan="Kode dosen atau NIK kosong, tanda tangan tidak sah"
            href={`${basePath}/kelola-dosen`}
            ikon={PenLine}
            penting
          />
          <BarisTindakan
            judul="Angkatan belum diisi"
            jumlah={perhatian.mahasiswa_tanpa_angkatan}
            keterangan="Data mahasiswa tanpa angkatan"
            href={`${basePath}/kelola-users`}
            ikon={Users}
            penting
          />
          <BarisTindakan
            judul="Akun nonaktif"
            jumlah={perhatian.akun_nonaktif}
            keterangan="Mahasiswa dan dosen yang dinonaktifkan"
            href={`${basePath}/kelola-users`}
            ikon={UserCog}
          />
        </CardContent>
      </Card>

      {/* 2. Aktivitas akademik */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[var(--text-strong)]">Aktivitas akademik berjalan</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <Angka label="Proposal menunggu" nilai={stats?.proposal_pending} />
          <Angka label="Bimbingan aktif" nilai={stats?.bimbingan_aktif} />
          <Angka label="Laporan menunggu" nilai={stats?.laporan_pending} />
          <Angka label="Sidang terjadwal" nilai={stats?.sidang_scheduled} />
          <Angka label="Sidang bulan ini" nilai={stats?.sidang_bulan_ini} />
        </CardContent>
      </Card>

      {/* 3. Pintasan */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-2.5">
            <FileClock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[var(--text-strong)]">
                {Number(stats?.total_users || 0)} akun terdaftar
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {Number(stats?.total_mahasiswa || 0)} mahasiswa · {Number(stats?.total_dosen || 0)} dosen
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`${basePath}/kelola-users`}>
                <Users className="h-3.5 w-3.5" />
                <span>Kelola pengguna</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`${basePath}/kelola-dosen`}>
                <UserCog className="h-3.5 w-3.5" />
                <span>Kelola dosen</span>
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`${basePath}/kelola-users`}>
                <Upload className="h-3.5 w-3.5" />
                <span>Impor mahasiswa</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
