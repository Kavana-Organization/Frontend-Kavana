'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArchiveRestore, ClipboardList, FilePlus2, Pencil, Trash2, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState } from '@/components/shared/empty-state';
import { ScopeBadge, pesanKosongLingkup, useLingkup } from '@/components/shared/scope-badge';
import { apiRequest } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';
import { toast } from '@/lib/alert';

const JENIS = [
  { id: 'file', label: 'Berkas' },
  { id: 'video', label: 'Video' },
  { id: 'link', label: 'Tautan' },
  { id: 'teks', label: 'Teks' },
  { id: 'konfirmasi', label: 'Konfirmasi' },
];

const FORM_KOSONG = {
  id: null,
  nama: '',
  deskripsi: '',
  jenis: 'file',
  wajib: true,
  tenggat: '',
};

function formatTanggal(value) {
  if (!value) return '-';
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return '-';
  return tanggal.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function LuaranProyekPage() {
  const [memuat, setMemuat] = useState(true);
  const [jadwal, setJadwal] = useState([]);
  const [jadwalId, setJadwalId] = useState('');
  const [luaran, setLuaran] = useState([]);
  const [periode, setPeriode] = useState(null);
  const [progres, setProgres] = useState([]);
  const [form, setForm] = useState(FORM_KOSONG);
  const [menyimpan, setMenyimpan] = useState(false);
  const { lingkup } = useLingkup();

  const judul = TITLE_MAP['luaran-proyek'] || 'Luaran Proyek';

  const muatJadwal = useCallback(async () => {
    const res = await apiRequest('/api/koordinator/jadwal');
    if (res.ok) {
      const daftar = Array.isArray(res.data) ? res.data : [];
      setJadwal(daftar);
      setJadwalId((sebelumnya) => sebelumnya || (daftar[0] ? String(daftar[0].id) : ''));
    }
    setMemuat(false);
  }, []);

  const muatLuaran = useCallback(async (id) => {
    if (!id) {
      setLuaran([]);
      setPeriode(null);
      return;
    }
    const res = await apiRequest(`/api/koordinator/luaran?jadwal_id=${encodeURIComponent(id)}`, { skipCache: true });
    if (!res.ok) {
      toast.error(res.error || 'Gagal memuat luaran');
      setLuaran([]);
      return;
    }
    setLuaran(Array.isArray(res.data?.daftar) ? res.data.daftar : []);
    setPeriode(res.data?.jadwal || null);
  }, []);

  const muatProgres = useCallback(async (id) => {
    if (!id) {
      setProgres([]);
      return;
    }
    const res = await apiRequest(`/api/koordinator/luaran/progres?jadwal_id=${encodeURIComponent(id)}`, { skipCache: true });
    setProgres(res.ok && Array.isArray(res.data?.daftar) ? res.data.daftar : []);
  }, []);

  useEffect(() => {
    muatJadwal();
  }, [muatJadwal]);

  useEffect(() => {
    muatLuaran(jadwalId);
    muatProgres(jadwalId);
  }, [jadwalId, muatLuaran, muatProgres]);

  const ringkasan = useMemo(() => {
    const wajib = luaran.filter((l) => l.wajib).length;
    const totalDisetujui = luaran.reduce((sum, l) => sum + Number(l.submission?.disetujui || 0), 0);
    const totalSubmission = luaran.reduce((sum, l) => sum + Number(l.submission?.total || 0), 0);
    return { wajib, totalDisetujui, totalSubmission };
  }, [luaran]);

  const simpan = async (event) => {
    event.preventDefault();
    if (!jadwalId) {
      toast.error('Pilih periode terlebih dahulu');
      return;
    }
    if (!form.nama.trim()) {
      toast.error('Nama luaran wajib diisi');
      return;
    }

    setMenyimpan(true);
    const payload = {
      jadwal_id: jadwalId,
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim() || null,
      jenis: form.jenis,
      wajib: form.wajib,
      tenggat: form.tenggat ? form.tenggat.replace('T', ' ') : null,
    };

    const res = form.id
      ? await apiRequest(`/api/koordinator/luaran/${form.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      : await apiRequest('/api/koordinator/luaran', { method: 'POST', body: JSON.stringify(payload) });

    setMenyimpan(false);

    if (!res.ok) {
      toast.error(res.error || 'Gagal menyimpan luaran');
      return;
    }

    toast.success(form.id ? 'Luaran diperbarui' : 'Luaran ditambahkan');
    setForm(FORM_KOSONG);
    muatLuaran(jadwalId);
    muatProgres(jadwalId);
  };

  const nonaktifkan = async (item) => {
    const res = await apiRequest(`/api/koordinator/luaran/${item.id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast.error(res.error || 'Gagal menonaktifkan luaran');
      return;
    }
    toast.success('Luaran dinonaktifkan');
    muatLuaran(jadwalId);
    muatProgres(jadwalId);
  };

  const salin = async () => {
    if (!jadwalId) {
      toast.error('Pilih periode terlebih dahulu');
      return;
    }
    const res = await apiRequest('/api/koordinator/luaran/salin', {
      method: 'POST',
      body: JSON.stringify({ jadwal_id: jadwalId }),
    });
    if (!res.ok) {
      toast.error(res.error || 'Tidak ada periode sebelumnya untuk disalin');
      return;
    }
    toast.success(res.data?.message || 'Luaran disalin');
    muatLuaran(jadwalId);
    muatProgres(jadwalId);
  };

  const ubah = (item) => {
    setForm({
      id: item.id,
      nama: item.nama,
      deskripsi: item.deskripsi || '',
      jenis: item.jenis,
      wajib: Boolean(item.wajib),
      tenggat: item.tenggat ? String(item.tenggat).slice(0, 16).replace(' ', 'T') : '',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={judul}
        subtitle="Tetapkan luaran yang harus dipenuhi mahasiswa pada periode proyek. Persetujuan luaran dilakukan dosen pembimbing."
      >
        <ScopeBadge />
      </PageHeader>

      <Card variant="muted">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="text-base text-[var(--text-strong)]">Periode proyek</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Luaran terikat pada periode, sehingga bisa berbeda tiap angkatan.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-[var(--text-muted)]" htmlFor="pilih-periode">
              Periode
            </label>
            <select
              id="pilih-periode"
              data-testid="luaran-pilih-periode"
              value={jadwalId}
              onChange={(e) => setJadwalId(e.target.value)}
              className="h-10 rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-strong)]"
            >
              {jadwal.length === 0 && <option value="">Belum ada periode</option>}
              {jadwal.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama} · Semester {j.semester}
                </option>
              ))}
            </select>
            <Button type="button" variant="outline" data-testid="luaran-salin" onClick={salin}>
              <ArchiveRestore className="h-4 w-4" />
              <span>Salin dari periode lalu</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Luaran aktif</p>
            <p className="mt-1 text-xl font-semibold text-[var(--text-strong)] font-mono tabular-nums">{luaran.length}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Wajib</p>
            <p className="mt-1 text-xl font-semibold text-[var(--text-strong)] font-mono tabular-nums">{ringkasan.wajib}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Disetujui / dikumpulkan</p>
            <p className="mt-1 text-xl font-semibold text-[var(--text-strong)] font-mono tabular-nums">
              {ringkasan.totalDisetujui} / {ringkasan.totalSubmission}
            </p>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={simpan} className="rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="text-xs text-[var(--text-muted)]" htmlFor="luaran-nama">Nama luaran</label>
            <Input
              id="luaran-nama"
              data-testid="luaran-nama"
              value={form.nama}
              onChange={(e) => setForm((prev) => ({ ...prev, nama: e.target.value }))}
              placeholder="Contoh: Laporan Akhir"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)]" htmlFor="luaran-jenis">Jenis</label>
            <select
              id="luaran-jenis"
              data-testid="luaran-jenis"
              value={form.jenis}
              onChange={(e) => setForm((prev) => ({ ...prev, jenis: e.target.value }))}
              className="mt-1 h-10 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-strong)]"
            >
              {JENIS.map((j) => (
                <option key={j.id} value={j.id}>{j.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)]" htmlFor="luaran-tenggat">Tenggat (opsional)</label>
            <Input
              id="luaran-tenggat"
              type="datetime-local"
              value={form.tenggat}
              onChange={(e) => setForm((prev) => ({ ...prev, tenggat: e.target.value }))}
              className="mt-1"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="text-xs text-[var(--text-muted)]" htmlFor="luaran-deskripsi">Deskripsi</label>
            <Input
              id="luaran-deskripsi"
              value={form.deskripsi}
              onChange={(e) => setForm((prev) => ({ ...prev, deskripsi: e.target.value }))}
              placeholder="Keterangan singkat untuk mahasiswa"
              className="mt-1"
            />
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-body)]">
              <input
                type="checkbox"
                checked={form.wajib}
                onChange={(e) => setForm((prev) => ({ ...prev, wajib: e.target.checked }))}
                className="h-4 w-4"
              />
              Wajib (memblokir sidang)
            </label>
          </div>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={menyimpan} data-testid="luaran-simpan">
              <FilePlus2 className="h-4 w-4" />
              <span>{form.id ? 'Simpan perubahan' : 'Tambah luaran'}</span>
            </Button>
            {Boolean(form.id) && (
              <Button type="button" variant="ghost" onClick={() => setForm(FORM_KOSONG)}>
                <X className="h-4 w-4" />
                <span>Batal</span>
              </Button>
            )}
          </div>
        </div>
      </form>

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <ClipboardList className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Daftar luaran{periode ? ` · ${periode.nama}` : ''}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {memuat ? (
            <LoadingState />
          ) : luaran.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Belum ada luaran pada periode ini"
              description={pesanKosongLingkup(
                lingkup,
                'Tambahkan luaran di formulir atas, atau salin dari periode sebelumnya.'
              )}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Luaran</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead>Wajib</TableHead>
                    <TableHead>Tenggat</TableHead>
                    <TableHead>Disetujui</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {luaran.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-strong)]">{item.nama}</p>
                        {item.deskripsi && (
                          <p className="text-xs text-[var(--text-muted)]">{item.deskripsi}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-[var(--text-body)]">
                        {JENIS.find((j) => j.id === item.jenis)?.label || item.jenis}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={item.wajib ? 'warning' : 'neutral'} label={item.wajib ? 'Wajib' : 'Opsional'} />
                      </TableCell>
                      <TableCell className="text-sm text-[var(--text-body)]">{formatTanggal(item.tenggat)}</TableCell>
                      <TableCell className="text-sm font-mono tabular-nums text-[var(--text-body)]">
                        {item.submission?.disetujui || 0} / {item.submission?.total || 0}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button type="button" variant="ghost" size="icon" aria-label={`Ubah ${item.nama}`} onClick={() => ubah(item)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Nonaktifkan ${item.nama}`}
                            onClick={() => nonaktifkan(item)}
                          >
                            <Trash2 className="h-4 w-4 text-[hsl(var(--ctp-red))]" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="text-base text-[var(--text-strong)]">Progres pemenuhan per mahasiswa</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Koordinator memantau; persetujuan tetap dilakukan dosen pembimbing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {progres.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Belum ada mahasiswa pada periode ini"
              description="Daftar progres muncul setelah mahasiswa terdaftar pada periode proyek."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mahasiswa</TableHead>
                    <TableHead>Kelompok</TableHead>
                    <TableHead>Wajib disetujui</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {progres.map((row) => (
                    <TableRow key={row.enrollment_id}>
                      <TableCell className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-strong)]">{row.mahasiswa_nama}</p>
                        <p className="text-xs text-[var(--text-muted)] font-mono">{row.npm}</p>
                      </TableCell>
                      <TableCell className="text-sm text-[var(--text-body)]">{row.kelompok_nama || '-'}</TableCell>
                      <TableCell className="text-sm font-mono tabular-nums text-[var(--text-body)]">
                        {row.wajib_disetujui} / {row.total_wajib}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={row.lengkap ? 'approved' : 'pending'}
                          label={row.lengkap ? 'Lengkap' : 'Belum lengkap'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
