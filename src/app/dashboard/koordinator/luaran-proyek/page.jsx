'use client';
import { BobotSidang } from '@/components/shared/penilaian-sidang';

import { useEffect, useState } from 'react';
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
import { ConfirmActionDialog } from '@/components/shared/confirm-action-dialog';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState, ErrorState } from '@/components/shared/empty-state';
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

const NAMA_TRACK = { 2: 'Proyek 1', 3: 'Proyek 2', 5: 'Proyek 3', 7: 'Internship 1', 8: 'Internship 2' };
const NAMA_JALUR = { regular: 'Reguler', rpl: 'RPL', both: 'Reguler dan RPL' };

function labelPeriode(periode) {
  const track = NAMA_TRACK[periode.semester] || `Semester ${periode.semester}`;
  const jalur = NAMA_JALUR[periode.jalur_scope];
  return [track, periode.nama, jalur, periode.status === 'completed' ? 'Selesai' : null]
    .filter(Boolean).join(' · ');
}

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
  const [jadwal, setJadwal] = useState([]);
  const [memuatJadwal, setMemuatJadwal] = useState(true);
  const [galatJadwal, setGalatJadwal] = useState(null);
  const [versiJadwal, setVersiJadwal] = useState(0);
  const [jadwalId, setJadwalId] = useState('');
  const [hasilPeriode, setHasilPeriode] = useState(null);
  const [versi, setVersi] = useState(0);
  const [form, setForm] = useState(FORM_KOSONG);
  const [aksi, setAksi] = useState(null);
  const [targetNonaktif, setTargetNonaktif] = useState(null);
  const { lingkup } = useLingkup();

  const judul = TITLE_MAP['luaran-proyek'] || 'Luaran Proyek';
  const periode = jadwal.find((item) => String(item.id) === jadwalId);
  const hasil = hasilPeriode?.id === jadwalId ? hasilPeriode : null;
  const selesai = (hasil?.luaran.data?.jadwal?.status || periode?.status) === 'completed';
  const luaran = hasil?.luaran.ok ? hasil.luaran.data?.daftar || [] : [];
  const dataProgres = hasil?.progres.ok ? hasil.progres.data : null;
  const perKelompok = (dataProgres?.jadwal?.track || NAMA_TRACK[periode?.semester] || '')
    .toLowerCase().startsWith('proyek');
  const individu = dataProgres?.daftar || [];
  const progres = perKelompok
    ? [...(dataProgres?.kelompok || []), ...individu.filter((row) => !row.kelompok_id)]
    : individu;
  const bisaUbah = Boolean(periode && hasil?.luaran.ok && !selesai && !aksi);

  const muatUlang = () => setVersi((nilai) => nilai + 1);

  useEffect(() => {
    let aktif = true;
    apiRequest('/api/koordinator/jadwal').then((res) => {
      if (!aktif) return;
      if (res.ok) {
        const daftar = Array.isArray(res.data) ? res.data : [];
        setJadwal(daftar);
        const awal = daftar.find((item) => item.status === 'active')
          || daftar.find((item) => item.status !== 'completed') || daftar[0];
        setJadwalId((id) => id || (awal ? String(awal.id) : ''));
      } else {
        setGalatJadwal(res.error || 'Gagal memuat periode');
      }
      setMemuatJadwal(false);
    });
    return () => { aktif = false; };
  }, [versiJadwal]);

  const ulangiJadwal = () => {
    setMemuatJadwal(true);
    setGalatJadwal(null);
    setVersiJadwal((nilai) => nilai + 1);
  };

  useEffect(() => {
    if (!jadwalId) return;
    let aktif = true;
    const query = `?jadwal_id=${encodeURIComponent(jadwalId)}`;
    Promise.all([
      apiRequest(`/api/koordinator/luaran${query}`, { skipCache: true }),
      apiRequest(`/api/koordinator/luaran/progres${query}`, { skipCache: true }),
    ]).then(([hasilLuaran, hasilProgres]) => {
      if (aktif) setHasilPeriode({ id: jadwalId, luaran: hasilLuaran, progres: hasilProgres });
    });
    return () => { aktif = false; };
  }, [jadwalId, versi]);

  const ringkasan = {
    wajib: luaran.filter((item) => item.wajib).length,
    totalDisetujui: luaran.reduce((total, item) => total + Number(item.submission?.disetujui || 0), 0),
    totalSubmission: luaran.reduce((total, item) => total + Number(item.submission?.total || 0), 0),
  };

  const simpan = async (event) => {
    event.preventDefault();
    if (!bisaUbah) return;
    if (!form.nama.trim()) {
      toast.error('Nama luaran wajib diisi');
      return;
    }

    setAksi('simpan');
    const payload = {
      ...(!form.id && { jadwal_id: jadwalId }),
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim() || null,
      jenis: form.jenis,
      wajib: form.wajib,
      tenggat: form.tenggat ? form.tenggat.replace('T', ' ') : null,
    };

    const res = form.id
      ? await apiRequest(`/api/koordinator/luaran/${form.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      : await apiRequest('/api/koordinator/luaran', { method: 'POST', body: JSON.stringify(payload) });

    setAksi(null);

    if (!res.ok) {
      toast.error(res.error || 'Gagal menyimpan luaran');
      return;
    }

    toast.success(form.id ? 'Luaran diperbarui' : 'Luaran ditambahkan');
    setForm(FORM_KOSONG);
    muatUlang();
  };

  const nonaktifkan = async () => {
    if (!bisaUbah || !targetNonaktif) return;
    setAksi('nonaktifkan');
    const res = await apiRequest(`/api/koordinator/luaran/${targetNonaktif.id}`, { method: 'DELETE' });
    setAksi(null);
    if (!res.ok) {
      toast.error(res.error || 'Gagal menonaktifkan luaran');
      return;
    }
    if (form.id === targetNonaktif.id) setForm(FORM_KOSONG);
    setTargetNonaktif(null);
    toast.success('Luaran dinonaktifkan');
    muatUlang();
  };

  const salin = async () => {
    if (!bisaUbah) return;
    setAksi('salin');
    const res = await apiRequest('/api/koordinator/luaran/salin', {
      method: 'POST',
      body: JSON.stringify({ jadwal_id: jadwalId }),
    });
    setAksi(null);
    if (!res.ok) {
      toast.error(res.error || 'Tidak ada periode sebelumnya untuk disalin');
      return;
    }
    toast.success(res.data?.message || 'Luaran disalin');
    muatUlang();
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
        subtitle="Atur luaran berdasarkan track dan periode. Dosen pembimbing meninjau pengumpulan mahasiswa."
      >
        <ScopeBadge />
      </PageHeader>

      <Card variant="muted">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="text-base text-[var(--text-strong)]">Track dan periode</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Pilih periode dari track yang ditugaskan ke akun Anda.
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
              disabled={memuatJadwal || Boolean(aksi) || jadwal.length === 0}
              onChange={(event) => {
                setForm(FORM_KOSONG);
                setHasilPeriode(null);
                setJadwalId(event.target.value);
              }}
              className="h-10 rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-strong)]"
            >
              {jadwal.length === 0 && <option value="">{memuatJadwal ? 'Memuat periode…' : 'Belum ada periode'}</option>}
              {jadwal.map((j) => (
                <option key={j.id} value={j.id}>
                  {labelPeriode(j)}
                </option>
              ))}
            </select>
            <Button type="button" variant="outline" data-testid="luaran-salin" onClick={salin} disabled={!bisaUbah}>
              <ArchiveRestore className="h-4 w-4" />
              <span>{aksi === 'salin' ? 'Menyalin…' : 'Salin dari periode lalu'}</span>
            </Button>
          </div>
        </CardHeader>
        {galatJadwal && <CardContent><ErrorState description={galatJadwal} onRetry={ulangiJadwal} /></CardContent>}
        {selesai && (
          <CardContent>
            <p className="text-sm text-[var(--text-muted)]">Periode selesai. Daftar luaran dan progres tetap bisa dilihat.</p>
          </CardContent>
        )}
        {hasil?.luaran.ok && <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
        </CardContent>}
      </Card>

      {periode && <BobotSidang key={jadwalId} id={jadwalId} />}
      {periode && !selesai && hasil?.luaran.ok && <form onSubmit={simpan} className="rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4">
        <fieldset disabled={Boolean(aksi)} className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="text-xs text-[var(--text-muted)]" htmlFor="luaran-nama">Nama luaran</label>
            <Input
              id="luaran-nama"
              data-testid="luaran-nama"
              value={form.nama}
              onChange={(e) => setForm((prev) => ({ ...prev, nama: e.target.value }))}
              required
              maxLength={150}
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
            <Button type="submit" disabled={!bisaUbah} data-testid="luaran-simpan">
              <FilePlus2 className="h-4 w-4" />
              <span>{aksi === 'simpan' ? 'Menyimpan…' : form.id ? 'Simpan perubahan' : 'Tambah luaran'}</span>
            </Button>
            {Boolean(form.id) && (
              <Button type="button" variant="ghost" onClick={() => setForm(FORM_KOSONG)}>
                <X className="h-4 w-4" />
                <span>Batal</span>
              </Button>
            )}
          </div>
        </fieldset>
      </form>}

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <ClipboardList className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Daftar luaran{periode ? ` · ${periode.nama}` : ''}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {memuatJadwal || (periode && !hasil) ? (
            <LoadingState />
          ) : hasil && !hasil.luaran.ok ? (
            <ErrorState description={hasil.luaran.error || 'Gagal memuat luaran'} onRetry={muatUlang} />
          ) : luaran.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={periode ? "Belum ada luaran pada periode ini" : "Belum ada periode yang bisa dipilih"}
              description={pesanKosongLingkup(
                lingkup,
                periode && !selesai
                  ? 'Tambahkan luaran atau salin dari periode sebelumnya dalam track ini. Tenggat ditetapkan ulang setelah disalin.'
                  : ''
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
                    {!selesai && <TableHead className="text-right">Aksi</TableHead>}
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
                      {!selesai && <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button type="button" variant="ghost" size="icon" aria-label={`Ubah ${item.nama}`} disabled={!bisaUbah} onClick={() => ubah(item)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Nonaktifkan ${item.nama}`}
                            disabled={!bisaUbah}
                            onClick={() => setTargetNonaktif(item)}
                          >
                            <Trash2 className="h-4 w-4 text-[hsl(var(--ctp-red))]" />
                          </Button>
                        </div>
                      </TableCell>}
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
          <CardTitle className="text-base text-[var(--text-strong)]">{perKelompok ? 'Progres pemenuhan per kelompok' : 'Progres pemenuhan per mahasiswa'}</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Koordinator memantau; persetujuan tetap dilakukan dosen pembimbing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {memuatJadwal || (periode && !hasil) ? (
            <LoadingState />
          ) : hasil && !hasil.progres.ok ? (
            <ErrorState description={hasil.progres.error || 'Gagal memuat progres'} onRetry={muatUlang} />
          ) : progres.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={periode ? 'Belum ada data progres pada periode ini' : 'Pilih periode untuk melihat progres'}
              description="Progres muncul setelah mahasiswa terdaftar pada periode ini."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{perKelompok ? 'Kelompok / Anggota' : 'Mahasiswa'}</TableHead>
                    <TableHead>Wajib disetujui</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {progres.map((row) => (
                    <TableRow key={row.anggota ? row.kelompok_id : row.enrollment_id}>
                      <TableCell className="min-w-0 whitespace-normal">
                        <p className="text-sm font-medium text-[var(--text-strong)]">
                          {row.anggota ? row.kelompok_nama || 'Kelompok Proyek' : row.mahasiswa_nama}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {row.anggota
                            ? row.anggota.map(({ nama, npm }) => `${nama} (${npm})`).join(' · ')
                            : row.npm}
                        </p>
                        {perKelompok && !row.anggota && (
                          <p className="text-xs text-[var(--text-muted)]">Belum masuk kelompok</p>
                        )}
                      </TableCell>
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

      <ConfirmActionDialog
        open={Boolean(targetNonaktif)}
        onOpenChange={(open) => { if (!open) setTargetNonaktif(null); }}
        title={`Nonaktifkan ${targetNonaktif?.nama || 'luaran'}?`}
        description="Luaran ini tidak lagi muncul di daftar aktif. Pengumpulan sebelumnya tetap tersimpan."
        confirmLabel="Nonaktifkan"
        loading={aksi === 'nonaktifkan'}
        onConfirm={nonaktifkan}
      />
    </div>
  );
}
