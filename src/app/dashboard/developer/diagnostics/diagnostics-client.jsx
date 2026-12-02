'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plug, RefreshCw, Save, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiRequest } from '@/lib/api';
import { toast } from '@/lib/alert';

export default function DeveloperDiagnosticsClient() {
  const [integrasi, setIntegrasi] = useState(null);
  const [migrasi, setMigrasi] = useState(null);
  const [dosen, setDosen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [draf, setDraf] = useState({});
  const [menyimpan, setMenyimpan] = useState(false);

  const muat = useCallback(async () => {
    setLoading(true);
    const [a, b, c] = await Promise.all([
      apiRequest('/api/developer/integrations'),
      apiRequest('/api/developer/migrations'),
      apiRequest('/api/developer/dosen-identity'),
    ]);
    if (a.ok) setIntegrasi(a.data);
    if (b.ok) setMigrasi(b.data);
    if (c.ok) {
      setDosen(c.data);
      const awal = {};
      (c.data?.daftar || []).forEach((d) => { awal[d.id] = { kode_dosen: d.kode_dosen || '', nik: d.nik || '' }; });
      setDraf(awal);
    }
    if (!a.ok && !b.ok && !c.ok) toast.error('Gagal memuat data diagnostik');
    setLoading(false);
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const simpanIdentitas = async () => {
    const items = Object.entries(draf)
      .map(([id, nilai]) => ({ id, kode_dosen: nilai.kode_dosen, nik: nilai.nik }))
      .filter((item) => item.kode_dosen || item.nik);
    if (items.length === 0) {
      toast.error('Belum ada identitas yang diisi');
      return;
    }
    setMenyimpan(true);
    const res = await apiRequest('/api/developer/dosen-identity', {
      method: 'PATCH',
      body: JSON.stringify({ items }),
    });
    setMenyimpan(false);
    if (res.ok) {
      toast.success(res.data?.message || 'Identitas diperbarui');
      muat();
    } else {
      toast.error(res.error || 'Gagal menyimpan identitas dosen');
    }
  };

  const barisIntegrasi = integrasi ? [
    { nama: 'Basis data MySQL', ok: integrasi.mysql?.ok, keterangan: integrasi.mysql?.ok ? `${integrasi.mysql.latensi} ms` : integrasi.mysql?.pesan },
    { nama: 'Redis / Upstash', ok: integrasi.redis?.ok, keterangan: integrasi.redis?.terkonfigurasi ? (integrasi.redis?.ok ? `${integrasi.redis.latensi} ms` : integrasi.redis?.pesan) : 'tidak dikonfigurasi' },
    { nama: 'QStash (antrean)', ok: integrasi.qstash?.ok, keterangan: integrasi.qstash?.pesan },
    { nama: 'Cloudflare Turnstile', ok: integrasi.turnstile?.ok, keterangan: integrasi.turnstile?.aktif ? (integrasi.turnstile?.secret_tersedia ? 'aktif, secret tersedia' : 'aktif tapi secret tidak ada') : 'nonaktif' },
    { nama: 'Penyimpanan berkas', ok: integrasi.penyimpanan_berkas?.ok, keterangan: `${integrasi.penyimpanan_berkas?.mode}${integrasi.penyimpanan_berkas?.direktori ? ` · ${integrasi.penyimpanan_berkas.direktori}` : ''}` },
  ] : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Diagnostik Sistem"
        description="Status integrasi, kelengkapan migrasi, dan perbaikan identitas dosen."
        actions={(
          <Button variant="outline" size="sm" onClick={muat} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </Button>
        )}
      />

      {loading && !integrasi && <LoadingState label="Memeriksa sistem..." />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plug className="h-4 w-4" aria-hidden="true" />
            Status integrasi
          </CardTitle>
          <CardDescription>
            Diperiksa {integrasi?.diperiksa_pada ? new Date(integrasi.diperiksa_pada).toLocaleString('id-ID') : '-'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Layanan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Keterangan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {barisIntegrasi.map((baris) => (
                <TableRow key={baris.nama}>
                  <TableCell className="font-medium">{baris.nama}</TableCell>
                  <TableCell>
                    <StatusBadge status={baris.ok ? 'active' : 'danger'} label={baris.ok ? 'Normal' : 'Bermasalah'} />
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-muted)]">{baris.keterangan || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {migrasi && migrasi.belum?.length > 0
              ? <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            Kelengkapan migrasi
          </CardTitle>
          <CardDescription>
            {migrasi ? `${migrasi.diterapkan} dari ${migrasi.total} objek migrasi tersedia` : '-'}
            {migrasi?.belum?.length ? ` · belum: ${migrasi.belum.join(', ')}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Migrasi</TableHead>
                <TableHead>Keterangan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Detail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(migrasi?.daftar || []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-xs">{item.id}</TableCell>
                  <TableCell>{item.keterangan}</TableCell>
                  <TableCell>
                    <StatusBadge status={item.diterapkan ? 'active' : 'warning'} label={item.diterapkan ? 'Ada' : 'Belum'} />
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-muted)]">{item.detail || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-3 flex items-start gap-2 text-xs text-[var(--text-muted)]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Migrasi tidak dijalankan dari antarmuka. Terapkan lewat CLI agar setiap perubahan tercatat.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Identitas dosen untuk tanda tangan</CardTitle>
          <CardDescription>
            {dosen ? `${dosen.belum_lengkap} dari ${dosen.total_dosen_aktif} dosen aktif belum lengkap` : '-'}
            . Kode dosen maksimal 20 karakter; NIK boleh memuat huruf, titik, garis miring, dan strip.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {(dosen?.daftar || []).length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Semua dosen aktif sudah memiliki kode dosen dan NIK.</p>
          ) : (
            <>
              <div className="space-y-2">
                {(dosen?.daftar || []).map((item) => (
                  <div key={item.id} className="grid gap-2 rounded-lg border border-[var(--line)] p-3 md:grid-cols-[1.4fr_1fr_1fr]">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-strong)]">{item.nama}</p>
                      <p className="truncate text-xs text-[var(--text-muted)]">{item.email}</p>
                    </div>
                    <Field label="Kode dosen">
                      <Input
                        value={draf[item.id]?.kode_dosen ?? ''}
                        maxLength={20}
                        placeholder="mis. DSN-001"
                        onChange={(e) => setDraf((prev) => ({ ...prev, [item.id]: { ...prev[item.id], kode_dosen: e.target.value } }))}
                      />
                    </Field>
                    <Field label="NIK kepegawaian">
                      <Input
                        value={draf[item.id]?.nik ?? ''}
                        maxLength={32}
                        placeholder="mis. 1987/05-12"
                        onChange={(e) => setDraf((prev) => ({ ...prev, [item.id]: { ...prev[item.id], nik: e.target.value } }))}
                      />
                    </Field>
                  </div>
                ))}
              </div>
              <Button size="sm" onClick={simpanIdentitas} disabled={menyimpan}>
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{menyimpan ? 'Menyimpan...' : 'Simpan identitas'}</span>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
