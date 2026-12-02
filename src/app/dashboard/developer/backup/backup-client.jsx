'use client';

import { useCallback, useEffect, useState } from 'react';
import { Archive, Download, HardDriveDownload, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState } from '@/components/shared/empty-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiRequest, API_BASE_URL } from '@/lib/api';
import { toast } from '@/lib/alert';

function ukuran(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function waktu(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function DeveloperBackupClient() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const muat = useCallback(async () => {
    setLoading(true);
    const res = await apiRequest('/api/developer/backups');
    if (res.ok) setData(res.data);
    else toast.error(res.error || 'Gagal memuat daftar cadangan');
    setLoading(false);
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const buatCadangan = async (lengkap) => {
    setBusy('buat');
    const res = await apiRequest('/api/developer/backups', {
      method: 'POST',
      body: JSON.stringify({ include_data: lengkap }),
    });
    setBusy('');
    if (res.ok) {
      toast.success(`Cadangan dibuat: ${res.data?.data?.nama || res.data?.nama || ''}`);
      muat();
    } else {
      toast.error(res.error || 'Cadangan gagal dibuat');
    }
  };

  const hapus = async (nama) => {
    if (!window.confirm(`Hapus cadangan ${nama}?`)) return;
    setBusy(nama);
    const res = await apiRequest(`/api/developer/backups/${encodeURIComponent(nama)}`, { method: 'DELETE' });
    setBusy('');
    if (res.ok) { toast.success('Cadangan dihapus'); muat(); }
    else toast.error(res.error || 'Gagal menghapus cadangan');
  };

  const ujiRestore = async (nama) => {
    if (!window.confirm(`Uji restore ${nama} ke basis data sementara? Data asli tidak disentuh.`)) return;
    setBusy(nama);
    const res = await apiRequest(`/api/developer/backups/${encodeURIComponent(nama)}/uji-restore`, { method: 'POST' });
    setBusy('');
    const hasil = res.data?.data ?? res.data;
    if (res.ok && hasil?.berhasil) {
      toast.success(`Uji restore berhasil: ${hasil.tabel_dipulihkan} tabel, ${hasil.baris_mahasiswa} mahasiswa`);
    } else {
      toast.error(hasil?.pesan || res.error || 'Uji restore gagal');
    }
  };

  const unduh = async (nama) => {
    const token = typeof window !== 'undefined' ? window.sessionStorage.getItem('authToken') : null;
    if (!token) {
      toast.error('Sesi developer tidak ditemukan, silakan masuk ulang');
      return;
    }
    setBusy(nama);
    try {
      // Memakai API_BASE_URL yang sama dengan apiRequest; alamat frontend tidak
      // menyajikan berkas cadangan sehingga URL relatif akan gagal.
      const res = await fetch(`${API_BASE_URL}/api/developer/backups/${encodeURIComponent(nama)}`, {
        headers: { authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        let pesan = `Unduhan gagal (${res.status})`;
        try {
          const galat = await res.json();
          if (galat?.message) pesan = galat.message;
        } catch { /* balasan bukan JSON */ }
        toast.error(pesan);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nama;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Cadangan diunduh');
    } catch {
      toast.error('Gagal mengunduh cadangan');
    } finally {
      setBusy('');
    }
  };

  const ringkasan = data?.ringkasan;
  const daftar = data?.daftar || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cadangan Data"
        description="Buat, unduh, dan uji pemulihan cadangan basis data. Data asli tidak pernah diubah."
        actions={(
          <Button variant="outline" size="sm" onClick={muat} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </Button>
        )}
      />

      {loading && !data && <LoadingState label="Memuat cadangan..." />}

      {ringkasan && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Cadangan tersimpan</CardDescription>
              <CardTitle className="text-2xl">{ringkasan.jumlah}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-xs text-[var(--text-muted)]">
              total {ukuran(ringkasan.total_ukuran)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Cadangan terakhir</CardDescription>
              <CardTitle className="text-base">
                {ringkasan.terakhir ? waktu(ringkasan.terakhir.dibuat_pada) : 'Belum ada'}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-xs">
              {ringkasan.kadaluarsa
                ? (
                  <StatusBadge
                    status="warning"
                    label={ringkasan.umur_jam === null ? 'Belum pernah dibuat' : `Sudah ${ringkasan.umur_jam} jam`}
                  />
                )
                : <StatusBadge status="active" label={`${ringkasan.umur_jam} jam lalu`} />}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Retensi</CardDescription>
              <CardTitle className="text-2xl">{ringkasan.retensi_hari} hari</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-xs text-[var(--text-muted)]">
              cadangan lebih tua dihapus otomatis
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Buat cadangan sekarang</CardDescription>
            </CardHeader>
            <CardContent className="pt-0 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => buatCadangan(true)} disabled={busy === 'buat'}>
                <HardDriveDownload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{busy === 'buat' ? 'Membuat...' : 'Lengkap'}</span>
              </Button>
              <Button size="sm" variant="outline" onClick={() => buatCadangan(false)} disabled={busy === 'buat'}>
                Struktur saja
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Archive className="h-4 w-4" aria-hidden="true" />
            Berkas cadangan
          </CardTitle>
          <CardDescription>
            Disimpan di {ringkasan?.direktori || 'direktori cadangan'}. Unduhan memerlukan token developer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {daftar.length === 0 ? (
            <EmptyState
              title="Belum ada cadangan"
              description="Buat cadangan pertama dengan tombol di atas agar data bisa dipulihkan."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Berkas</TableHead>
                  <TableHead>Dibuat</TableHead>
                  <TableHead>Ukuran</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead className="text-right">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daftar.map((item) => (
                  <TableRow key={item.nama}>
                    <TableCell className="font-mono text-xs">{item.nama}</TableCell>
                    <TableCell>{waktu(item.dibuat_pada)}</TableCell>
                    <TableCell>{ukuran(item.ukuran)}</TableCell>
                    <TableCell>
                      <StatusBadge status={item.jenis === 'otomatis' ? 'active' : 'neutral'} label={item.jenis} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => unduh(item.nama)} title="Unduh">
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => ujiRestore(item.nama)}
                          disabled={busy === item.nama}
                          title="Uji restore ke basis data sementara"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => hapus(item.nama)}
                          disabled={busy === item.nama}
                          title="Hapus"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catatan penting</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-sm text-[var(--text-muted)]">
          <p>Cadangan berisi data lengkap, termasuk sandi terenkripsi. Hanya unduh ke perangkat tepercaya.</p>
          <p>Restore ke basis data produksi tidak disediakan di antarmuka. Gunakan tombol uji restore untuk memastikan berkas sehat.</p>
          <p>Cadangan berada di server yang sama. Simpan salinan di luar server secara berkala.</p>
        </CardContent>
      </Card>
    </div>
  );
}
