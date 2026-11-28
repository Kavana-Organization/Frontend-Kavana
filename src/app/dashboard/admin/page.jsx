'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, AlertTriangle, Database, Settings, Shield, Upload, UserCog, UserPlus, Users } from 'lucide-react';
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/empty-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { useAuthStore } from '@/store/auth-store';
import { adminAPI } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';

const ROLE_LABELS = {
  mahasiswa: 'Mahasiswa',
  dosen: 'Dosen',
  kaprodi: 'Kaprodi',
  koordinator: 'Koordinator',
  penguji: 'Penguji',
  admin: 'Admin',
  developer: 'Developer',
};

export default function AdminDashboard() {
  const router = useRouter();
  const { role } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const statsRes = await adminAPI.getStats().catch(() => ({ ok: false }));

      if (statsRes?.ok) {
        setStats(statsRes.data);
        setStatsError(false);
      } else {
        setStatsError(true);
      }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role && role !== 'admin') {
      router.replace(`/dashboard/${role}`);
      return;
    }
    loadDashboard();
  }, [loadDashboard, role, router]);

  const totalUsers = stats?.total_users || 0;
  const totalMahasiswa = stats?.total_mahasiswa || 0;
  const totalDosen = stats?.total_dosen || 0;

  const roleDistribution = useMemo(() => {
    const dist = stats?.role_distribution;
    if (!dist || typeof dist !== 'object') return [];
    return Object.entries(dist)
      .map(([key, v]) => ({ name: ROLE_LABELS[key] || key, v: Number(v) || 0 }))
      .filter((d) => d.v > 0);
  }, [stats]);

  const attention = stats?.needs_attention || {};
  const attentionItems = [
    {
      key: 'dosen',
      count: Number(attention.dosen_tanpa_tanda_tangan) || 0,
      title: 'Dosen belum lengkap Kode Dosen/NIK',
      hint: 'Tanpa data ini, QR tanda tangan tidak menampilkan identitas resmi.',
      href: '/dashboard/admin/kelola-users?role=dosen',
    },
    {
      key: 'angkatan',
      count: Number(attention.mahasiswa_tanpa_angkatan) || 0,
      title: 'Mahasiswa tanpa angkatan',
      hint: 'Angkatan dipakai untuk filter dan aksi massal.',
      href: '/dashboard/admin/kelola-users?role=mahasiswa',
    },
    {
      key: 'nonaktif',
      count: Number(attention.akun_nonaktif) || 0,
      title: 'Akun nonaktif',
      hint: 'Pastikan penonaktifan memang disengaja.',
      href: '/dashboard/admin/kelola-users?status=inactive',
    },
  ];

  if (loading) {
    return <LoadingState variant="dashboard" label="Memuat dashboard admin" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Dashboard Admin · ${TITLE_MAP.dashboard || 'Ringkasan Kegiatan'}`}
        subtitle="Ringkasan kegiatan akademik dan pintasan pekerjaan administratif."
      />

      {/* Metric Strip */}
      <div
        data-testid="admin-metric-strip"
        data-source="adminAPI.getStats"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--line)] border border-[var(--line)] rounded-xl overflow-hidden"
      >
        <div className="bg-[var(--surface-raised)] p-4 sm:p-5 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">Total Users</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text-strong)] font-mono tabular-nums">
            {totalUsers}
          </p>
        </div>
        <div className="bg-[var(--surface-raised)] p-4 sm:p-5 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">Mahasiswa</p>
          <p className="mt-1 text-2xl font-semibold text-[hsl(var(--ctp-blue))] font-mono tabular-nums">
            {totalMahasiswa}
          </p>
        </div>
        <div className="bg-[var(--surface-raised)] p-4 sm:p-5 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">Dosen</p>
          <p className="mt-1 text-2xl font-semibold text-[hsl(var(--ctp-green))] font-mono tabular-nums">
            {totalDosen}
          </p>
        </div>
        <div className="bg-[var(--surface-raised)] p-4 sm:p-5 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">Status Sistem</p>
          <div className="mt-2">
            <StatusBadge status="active" label="OK" />
          </div>
        </div>
      </div>

      {/* Perlu tindakan: hal yang menghambat proses akademik */}
      <Card variant="muted" data-testid="admin-needs-attention" data-source="adminAPI.getStats">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <span>Perlu Tindakan</span>
          </CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Data yang belum lengkap dan berdampak langsung ke proses akademik.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {statsError ? (
            <ErrorState title="Ringkasan tindakan gagal dimuat" onRetry={loadDashboard} />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-3">
              {attentionItems.map((item) => (
                <li key={item.key} className="min-w-0">
                  <Link
                    href={item.href}
                    className="flex h-full flex-col gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] p-3.5 transition-colors hover:border-[var(--accent)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--text-strong)] break-words">
                        {item.title}
                      </span>
                      <StatusBadge
                        status={item.count > 0 ? 'warning' : 'active'}
                        label={item.count > 0 ? String(item.count) : 'Beres'}
                      />
                    </div>
                    <p className="text-xs text-[var(--text-muted)] break-words">{item.hint}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Chart + System Operational Metrics */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card variant="muted" className="xl:col-span-2 min-w-0" data-source="adminAPI.getStats">
          <CardHeader>
            <CardTitle className="text-[var(--text-strong)]">Distribusi Role Pengguna</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Jumlah pengguna per role di sistem (satuan: Pengguna).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {statsError ? (
              <ErrorState title="Statistik distribusi role gagal dimuat" onRetry={loadDashboard} />
            ) : roleDistribution.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-[var(--line)] text-sm text-[var(--text-muted)]">
                Belum ada pengguna terdaftar
              </div>
            ) : (
              <>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={roleDistribution} margin={{ left: 4, right: 4, top: 10, bottom: 0 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey="name"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: 'hsl(var(--ctp-subtext0))', fontSize: 12 }}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: 'hsl(var(--ctp-subtext0))', fontSize: 12 }}
                      />
                      <Tooltip />
                      <Bar dataKey="v" name="Pengguna" fill="hsl(var(--ctp-blue)/0.75)" radius={[6, 6, 2, 2]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Total {roleDistribution.reduce((sum, d) => sum + d.v, 0)} pengguna. Dosen dihitung sekali sesuai role utamanya
                  (kaprodi &gt; koordinator &gt; penguji &gt; dosen).
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card variant="muted" className="min-w-0" data-source="adminAPI.getStats">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
              <Database className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <span>Ringkasan Operasional</span>
            </CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Status antrean akademik dan akun sistem.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--surface-raised)]">
              {[
                { label: 'Proposal Menunggu', val: stats?.proposal_pending ?? 0 },
                { label: 'Bimbingan Aktif', val: stats?.bimbingan_aktif ?? 0 },
                { label: 'Laporan Menunggu', val: stats?.laporan_pending ?? 0 },
                { label: 'Sidang Terjadwal', val: stats?.sidang_scheduled ?? 0 },
                { label: 'Akun Nonaktif', val: stats?.users_inactive ?? 0 },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                  <span className="text-[var(--text-muted)]">{item.label}</span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text-strong)]">{item.val}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          {
            title: 'Tambah Mahasiswa',
            desc: 'Buat satu akun mahasiswa dengan password awal',
            href: '/dashboard/admin/kelola-users?aksi=tambah',
            icon: UserPlus,
          },
          {
            title: 'Impor CSV',
            desc: 'Unggah banyak mahasiswa sekaligus dengan pratinjau',
            href: '/dashboard/admin/kelola-users?aksi=impor',
            icon: Upload,
          },
          {
            title: 'Aksi Massal',
            desc: 'Aktifkan atau nonaktifkan per angkatan dan jalur',
            href: '/dashboard/admin/kelola-users?aksi=massal',
            icon: Users,
          },
          {
            title: 'Kelola Users',
            desc: 'Cari, filter, dan perbarui akun pengguna',
            href: '/dashboard/admin/kelola-users',
            icon: Shield,
          },
          {
            title: 'Kelola Dosen',
            desc: 'Tambah akun dosen pembimbing',
            href: '/dashboard/admin/kelola-dosen',
            icon: UserCog,
          },
          {
            title: 'Pengaturan',
            desc: 'Konfigurasi sistem dan akun',
            href: '/dashboard/settings',
            icon: Settings,
          },
        ].map((action) => (
          <Link key={action.title} href={action.href} className="block min-w-0">
            <Card variant="muted" className="h-full transition-colors hover:border-[var(--accent)]">
              <CardContent className="flex items-center justify-between gap-3 pt-5">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-strong)]">
                    <action.icon className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">{action.title}</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] break-words">{action.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
