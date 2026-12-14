'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  MapPin,
  Plus,
  UserRound,
  Users,
} from 'lucide-react';
import { toast } from '@/lib/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState, ErrorState } from '@/components/shared/empty-state';
import { ScopeBadge, pesanKosongLingkup, useLingkup } from '@/components/shared/scope-badge';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';
import { useAuthStore } from '@/store/auth-store';
import { koordinatorAPI } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';
import { formatAcademicDate } from '@/lib/status-tone';
import { cn } from '@/lib/utils';

const INITIAL_FORM = { target: '', penguji_id: '', tanggal: '', waktu: '', ruangan: '' };

const HASIL_OPTIONS = [
  { value: 'lulus', label: 'Lulus (Tanpa Revisi)' },
  { value: 'lulus_revisi', label: 'Lulus dengan Revisi' },
  { value: 'tidak_lulus', label: 'Tidak Lulus' },
];

function normalizeId(value) {
  const id = String(value ?? '').trim();
  return id || null;
}

function formatTanggal(value) {
  return formatAcademicDate(value);
}

function formatWaktu(value) {
  if (!value) return '-';
  return String(value).slice(0, 5);
}

function statusLabel(status) {
  const raw = String(status || '').toLowerCase();
  if (raw === 'scheduled') return 'Terjadwal';
  if (raw === 'ongoing') return 'Berlangsung';
  if (raw === 'completed') return 'Selesai';
  return status || 'Terjadwal';
}

function getStatusKey(status) {
  const raw = String(status || '').toLowerCase();
  if (raw === 'completed') return 'approved';
  if (raw === 'ongoing') return 'pending';
  return 'terjadwal';
}

function isProyekTrack(track) {
  return String(track || '').toLowerCase().includes('proyek');
}

function normalizeWaktu(value) {
  if (!value) return '';
  const str = String(value);
  return str.length >= 5 ? str.slice(0, 5) : str;
}

const ACTIVE_STATUSES = new Set(['scheduled', 'ongoing']);

export default function JadwalSidangPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { role } = useAuthStore();
  const { lingkup } = useLingkup();
  const [loading, setLoading] = useState(true);
  const [jadwal, setJadwal] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [kandidat, setKandidat] = useState([]);
  const [menjadwalkan, setMenjadwalkan] = useState(false);
  const [penguji, setPenguji] = useState([]);
  const [hasilTarget, setHasilTarget] = useState(null);
  const [hasilForm, setHasilForm] = useState({ hasil_sidang: 'lulus', catatan_sidang: '' });
  const [submittingHasil, setSubmittingHasil] = useState(false);
  const [selectedDateFilter, setSelectedDateFilter] = useState('all');
  const [loadError, setLoadError] = useState(false);

  const pageTitle = useMemo(() => {
    const segments = String(pathname || '').split('/').filter(Boolean);
    const segment = segments[segments.length - 1];
    return TITLE_MAP[segment] || TITLE_MAP['jadwal-sidang'] || 'Jadwal Sidang';
  }, [pathname]);

  useEffect(() => {
    if (role && !['koordinator', 'kaprodi'].includes(role)) {
      router.replace(`/dashboard/${role}`);
      return;
    }
    loadData();
  }, [role, router]);

  const loadData = async () => {
    try {
      const [sidangRes, kandidatRes, pengujiRes] = await Promise.all([
        koordinatorAPI.getAllSidang(),
        koordinatorAPI.getSidangCandidates(),
        koordinatorAPI.getPengujiList(),
      ]);

      if (sidangRes.ok) {
        setJadwal(Array.isArray(sidangRes.data) ? sidangRes.data : []);
        setLoadError(false);
      } else {
        setLoadError(true);
      }
      setKandidat(kandidatRes.ok && Array.isArray(kandidatRes.data) ? kandidatRes.data : []);
      if (!kandidatRes.ok) setLoadError(true);
      if (pengujiRes.ok) setPenguji(Array.isArray(pengujiRes.data) ? pengujiRes.data : []);
    } catch (err) {
      console.error(err);
      setLoadError(true);
      toast.error('Gagal memuat data sidang');
    } finally {
      setLoading(false);
    }
  };

  const opsiKandidat = useMemo(() => kandidat.map((item) => ({
    value: item.kelompok_id ? `kelompok:${item.kelompok_id}:${item.jadwal_id ?? ''}` : `mahasiswa:${item.id}`,
    label: item.kelompok_id ? (item.kelompok_nama || `Kelompok ${item.kelompok_id}`) : item.nama,
    members: item.kelompok_id ? item.anggota?.map((member) => member.nama).filter(Boolean).join(', ') : null,
    dosenId: normalizeId(item.dosen_id),
    target: item.kelompok_id
      ? { kelompok_id: item.kelompok_id, jadwal_id: item.jadwal_id }
      : { mahasiswa_id: item.id },
    disabled: item.sidang_eligible !== true,
    reason: item.sidang_ineligible_reason,
  })).sort((a, b) => a.label.localeCompare(b.label)), [kandidat]);

  const eligibleOptions = opsiKandidat.filter((item) => !item.disabled);
  const ineligibleOptions = opsiKandidat.filter((item) => item.disabled);
  const hasRemainingCandidate = eligibleOptions.length > 0;
  const selected = eligibleOptions.find((item) => item.value === form.target);
  const selectedDosenId = selected?.dosenId;

  const conflictWarning = useMemo(() => {
    const pengujiId = normalizeId(form.penguji_id);
    const tanggal = form.tanggal;
    const waktu = normalizeWaktu(form.waktu);

    if (selectedDosenId && pengujiId && selectedDosenId === pengujiId) {
      return 'Dosen pembimbing dan penguji tidak boleh orang yang sama.';
    }
    if (!tanggal || !waktu) return null;

    const slotJadwal = (Array.isArray(jadwal) ? jadwal : []).filter((j) => {
      if (!ACTIVE_STATUSES.has(String(j?.status || '').toLowerCase())) return false;
      return String(j?.tanggal || '').slice(0, 10) === tanggal
        && normalizeWaktu(j?.waktu) === waktu;
    });

    if (form.ruangan.trim() && slotJadwal.some(
      (item) => item.ruangan?.trim().toLowerCase() === form.ruangan.trim().toLowerCase()
    )) {
      return 'Ruangan sudah dipakai pada tanggal dan jam tersebut.';
    }

    if (selectedDosenId) {
      const conflict = slotJadwal.find((j) => (
        normalizeId(j?.dosen_id) === selectedDosenId || normalizeId(j?.penguji_id) === selectedDosenId
      ));
      if (conflict) {
        return `Dosen pembimbing (${conflict.dosen_nama || conflict.penguji_nama || 'dosen'}) sudah dijadwalkan pada slot ini.`;
      }
    }

    if (pengujiId) {
      const conflict = slotJadwal.find((j) => (
        normalizeId(j?.dosen_id) === pengujiId || normalizeId(j?.penguji_id) === pengujiId
      ));
      if (conflict) {
        return `Penguji yang dipilih sudah dijadwalkan sebagai ${normalizeId(conflict.dosen_id) === pengujiId ? 'pembimbing' : 'penguji'} pada slot ini.`;
      }
    }

    return null;
  }, [form.penguji_id, form.tanggal, form.waktu, form.ruangan, selectedDosenId, jadwal]);

  const groupedJadwal = useMemo(() => {
    const raw = Array.isArray(jadwal) ? jadwal : [];
    const result = [];
    const kelompokMap = new Map();

    raw.forEach((entry) => {
      const proyekKelompok = isProyekTrack(entry?.track) && entry?.kelompok_id;

      if (!proyekKelompok) {
        result.push({
          ...entry,
          display_nama: isProyekTrack(entry?.track)
            ? (entry.kelompok_nama || 'Kelompok proyek belum tercatat')
            : (entry?.mahasiswa_nama || entry?.nama || '-'),
          display_npm: entry?.npm || '-',
          anggota_nama: [entry?.mahasiswa_nama || entry?.nama].filter(Boolean),
        });
        return;
      }

      const key = [
        entry.kelompok_id,
        entry.tanggal,
        entry.waktu,
        entry.ruangan,
        entry.dosen_id,
        entry.penguji_id,
      ].join(':');

      if (!kelompokMap.has(key)) {
        kelompokMap.set(key, {
          ...entry,
          anggota_nama: [],
          anggota_npm: [],
        });
      }

      const grouped = kelompokMap.get(key);
      if (entry?.mahasiswa_nama && !grouped.anggota_nama.includes(entry.mahasiswa_nama)) {
        grouped.anggota_nama.push(entry.mahasiswa_nama);
      }
      if (entry?.npm && !grouped.anggota_npm.includes(entry.npm)) {
        grouped.anggota_npm.push(entry.npm);
      }
    });

    kelompokMap.forEach((entry) => {
      result.push({
        ...entry,
        display_nama:
          entry.kelompok_nama ||
          `Kelompok ${entry.anggota_nama.join(' & ')}`,
        display_npm: entry.anggota_npm.join(', '),
      });
    });

    return result;
  }, [jadwal]);

  // PG-4 & DIM-1: Responsive Calendar / Date-Grouped Strip without horizontal overflow at 390x844
  const calendarDates = useMemo(() => {
    const map = new Map();
    for (const item of groupedJadwal) {
      const dateKey = String(item?.tanggal || '').slice(0, 10) || 'tanpa-tanggal';
      if (!map.has(dateKey)) {
        map.set(dateKey, {
          dateKey,
          label: item?.tanggal ? formatTanggal(item.tanggal) : 'Belum Terjadwal',
          count: 0,
          rooms: new Set(),
        });
      }
      const entry = map.get(dateKey);
      entry.count += 1;
      if (item?.ruangan) entry.rooms.add(item.ruangan);
    }
    return Array.from(map.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [groupedJadwal]);

  const visibleJadwal = useMemo(() => {
    if (selectedDateFilter === 'all') return groupedJadwal;
    return groupedJadwal.filter(
      (j) => (String(j?.tanggal || '').slice(0, 10) || 'tanpa-tanggal') === selectedDateFilter
    );
  }, [groupedJadwal, selectedDateFilter]);

  const handleSchedule = async (event) => {
    event.preventDefault();
    if (menjadwalkan || conflictWarning) return;

    if (!selected || !form.penguji_id || !form.tanggal || !form.waktu || !form.ruangan.trim()) {
      toast.error('Pilih peserta dan lengkapi jadwal sidang');
      return;
    }

    setMenjadwalkan(true);
    try {
      const result = await koordinatorAPI.scheduleSidang({
        ...selected.target,
        penguji_id: form.penguji_id,
        tanggal: form.tanggal,
        waktu: form.waktu.length === 5 ? `${form.waktu}:00` : form.waktu,
        ruangan: form.ruangan.trim(),
      });
      if (!result.ok) {
        toast.error(result.error || 'Gagal menjadwalkan sidang');
        return;
      }
      toast.success(result.data?.message || 'Jadwal sidang berhasil dibuat');
      setShowModal(false);
      setForm(INITIAL_FORM);
      await loadData();
    } finally {
      setMenjadwalkan(false);
    }
  };

  const openHasil = (item) => {
    setHasilTarget(item);
    setHasilForm({
      hasil_sidang: item?.hasil_sidang || 'lulus',
      catatan_sidang: item?.catatan_sidang || '',
    });
  };

  const handleSubmitHasil = async (e) => {
    e.preventDefault();
    if (!hasilTarget) return;
    setSubmittingHasil(true);
    try {
      const res = await koordinatorAPI.setHasilSidang(hasilTarget.id, {
        hasil_sidang: hasilForm.hasil_sidang,
        catatan_sidang: hasilForm.catatan_sidang.trim() || undefined,
      });
      if (res.ok) {
        toast.success(res.data?.message || 'Hasil sidang berhasil disimpan');
        setHasilTarget(null);
        loadData();
      } else {
        toast.error(res.error || 'Gagal menyimpan hasil sidang');
      }
    } catch {
      toast.error('Kesalahan jaringan');
    } finally {
      setSubmittingHasil(false);
    }
  };

  if (loading) {
    return <LoadingState variant="table" label="Memuat jadwal sidang" />;
  }

  const inputCls = 'bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]';

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        subtitle="Atur jadwal presentasi sidang, ruang, penguji utama, dan tetapkan hasil sidang."
      >
        <Button
          type="button"
          onClick={() => {
            setShowModal(true);
            setForm(INITIAL_FORM);
          }}
          disabled={!hasRemainingCandidate}
        >
          <Plus className="h-4 w-4" />
          <span>Jadwalkan</span>
        </Button>
        <ScopeBadge />
      </PageHeader>

      {/* PG-4 & DIM-1: Responsive Calendar Strip (zero horizontal scroll at 390x844) */}
      {calendarDates.length > 0 && (
        <Card variant="muted" data-testid="jadwal-kalender-strip">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
                <CalendarClock className="h-4 w-4 shrink-0" />
                <span>Kalender Pelaksanaan Sidang</span>
              </CardTitle>
              <CardDescription className="text-[var(--text-muted)]">
                Pilih tanggal pada kalender sidang untuk memfilter sesi per hari.
              </CardDescription>
            </div>
            {selectedDateFilter !== 'all' && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setSelectedDateFilter('all')}
              >
                Semua Tanggal
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {calendarDates.map((d) => {
                const isSelected = selectedDateFilter === d.dateKey;
                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedDateFilter((prev) => (prev === d.dateKey ? 'all' : d.dateKey))
                    }
                    className={cn(
                      'flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-colors min-w-0',
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--line)] bg-[var(--surface-raised)] hover:bg-[var(--surface-sunken)]'
                    )}
                  >
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-strong)]">
                      {d.label}
                    </span>
                    <span className="mt-1 text-xs text-[var(--text-muted)]">
                      {d.count} sesi · {Array.from(d.rooms).slice(0, 2).join(', ') || 'Ruang belum diset'}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Card variant="muted">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span>Daftar Jadwal Sidang</span>
            </CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Menampilkan seluruh sesi sidang terjadwal dan status penyelesaiannya.
            </CardDescription>
          </div>
          <span className="w-fit rounded-md border border-[var(--line)] bg-[var(--surface-raised)] px-2.5 py-1 text-xs font-mono font-medium tabular-nums text-[var(--text-body)]">
            {visibleJadwal.length} sesi
          </span>
        </CardHeader>
        <CardContent>
          {loadError ? (
            <ErrorState
              title="Gagal memuat daftar jadwal sidang"
              description="Data jadwal sidang belum dapat diambil dari server."
              onRetry={loadData}
            />
          ) : visibleJadwal.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Belum ada jadwal sidang"
              description={pesanKosongLingkup(
                lingkup,
                'Gunakan tombol Jadwalkan untuk menentukan tanggal, ruang, dan penguji mahasiswa yang layak sidang.'
              )}
            />
          ) : (
            <div className="space-y-3">
              {visibleJadwal.map((j, i) => (
                <div
                  key={`${j.kelompok_id || 'mhs'}:${j.id || i}:${j.tanggal || ''}:${j.waktu || ''}`}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-sm font-semibold text-[var(--text-strong)] break-words">
                        {j.display_nama || '-'}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] break-words">
                        <span className="font-mono tabular-nums">{j.display_npm || '-'}</span>
                        {' · '}
                        {j.judul_proyek || '-'}
                      </p>
                      {isProyekTrack(j?.track) && Array.isArray(j?.anggota_nama) && j.anggota_nama.length > 1 ? (
                        <p className="text-xs text-[var(--text-body)] break-words">
                          Anggota: {j.anggota_nama.join(', ')}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[var(--text-body)] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                          {formatTanggal(j.tanggal)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                          {formatWaktu(j.waktu)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-sans">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                          {j.ruangan || '-'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--text-muted)]">
                        <span className="rounded-md border border-[var(--line)] bg-[var(--surface-sunken)] px-2 py-0.5 text-[var(--text-body)] break-words">
                          Pembimbing: {j.dosen_nama || '-'}
                        </span>
                        <span className="rounded-md border border-[var(--line)] bg-[var(--surface-sunken)] px-2 py-0.5 text-[var(--text-body)] break-words">
                          Penguji: {j.penguji_nama || '-'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0">
                      <StatusBadge status={getStatusKey(j.status)} label={statusLabel(j.status)} />
                      {String(j.status || '').toLowerCase() !== 'completed' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openHasil(j)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Selesaikan</span>
                        </Button>
                      ) : j.hasil_sidang ? (
                        <StatusBadge
                          status={j.hasil_sidang}
                          label={HASIL_OPTIONS.find((o) => o.value === j.hasil_sidang)?.label || j.hasil_sidang}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <DashboardDialog
        open={showModal}
        onOpenChange={setShowModal}
        title="Jadwalkan Sidang"
        className="max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <h3 className="mb-4 text-lg font-semibold text-[var(--text-strong)]">Jadwalkan Sidang</h3>
        <form data-testid="jadwal-sidang-form" onSubmit={handleSchedule} className="space-y-4">
          <fieldset className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-3.5">
            <legend className="px-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Sidang
            </legend>
            <Field label="Mahasiswa / Kelompok" required>
              {(a11y) => (
                <Select
                  name="mahasiswa_id"
                  value={form.target}
                  onValueChange={(value) => setForm({ ...form, target: value })}
                >
                  <SelectTrigger
                    id={a11y.id}
                    aria-describedby={a11y['aria-describedby']}
                    className={cn(inputCls, 'w-full')}
                  >
                    <SelectValue placeholder="Pilih kelompok (proyek) / mahasiswa (internship)" />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)]">
                    {eligibleOptions.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}{item.members ? ` · ${item.members}` : ''}
                      </SelectItem>
                    ))}
                    {ineligibleOptions.length > 0 ? (
                      <div className="px-2 py-1 text-xs uppercase tracking-wide text-[var(--text-muted)]">
                        Belum layak sidang
                      </div>
                    ) : null}
                    {ineligibleOptions.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        disabled
                        className="opacity-60"
                      >
                        <span className="flex flex-col">
                          <span>{item.label}</span>
                          {item.reason ? (
                            <span className="text-xs text-[hsl(var(--ctp-peach))]">
                              {item.reason}
                            </span>
                          ) : null}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          </fieldset>

          <fieldset className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-3.5">
            <legend className="px-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Ruang dan Waktu
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Tanggal" required>
                {(a11y) => (
                  <Input
                    {...a11y}
                    name="tanggal"
                    type="date"
                    value={form.tanggal}
                    onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                    className={inputCls}
                  />
                )}
              </Field>
              <Field label="Waktu" required>
                {(a11y) => (
                  <Input
                    {...a11y}
                    name="waktu"
                    type="time"
                    value={form.waktu}
                    onChange={(e) => setForm({ ...form, waktu: e.target.value })}
                    className={inputCls}
                  />
                )}
              </Field>
            </div>
            <Field label="Ruangan" required>
              {(a11y) => (
                <Input
                  {...a11y}
                  name="ruangan"
                  value={form.ruangan}
                  onChange={(e) => setForm({ ...form, ruangan: e.target.value })}
                  placeholder="Contoh: Lab Informatika 301"
                  className={inputCls}
                />
              )}
            </Field>
          </fieldset>

          <fieldset className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-3.5">
            <legend className="px-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Penguji
            </legend>
            <Field label="Penguji Utama" required>
              {(a11y) => (
                <Select
                  name="penguji_id"
                  value={form.penguji_id}
                  onValueChange={(value) => setForm({ ...form, penguji_id: value })}
                >
                  <SelectTrigger
                    id={a11y.id}
                    aria-describedby={a11y['aria-describedby']}
                    className={cn(inputCls, 'w-full')}
                  >
                    <SelectValue placeholder="Pilih penguji" />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)]">
                    {penguji.map((dosen) => (
                      <SelectItem key={dosen.id} value={String(dosen.id)}>
                        {dosen.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          </fieldset>

          <fieldset className="space-y-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-3.5">
            <legend className="px-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Catatan
            </legend>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Syarat kelayakan: bimbingan minimal 8 sesi disetujui dan laporan sidang disetujui. Penguji utama tidak boleh sama dengan dosen pembimbing atau bentrok pada tanggal dan waktu yang sama.
            </p>
            {!hasRemainingCandidate ? (
              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-3 py-2 text-xs text-[var(--text-muted)] flex items-start gap-2">
                <Users className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>
                  {ineligibleOptions.length > 0
                    ? 'Belum ada mahasiswa/kelompok yang layak sidang. Pastikan bimbingan ≥ 8 dan laporan sidang sudah disetujui.'
                    : 'Semua mahasiswa eligible sudah memiliki jadwal sidang.'}
                </span>
              </div>
            ) : null}
            {conflictWarning ? (
              <div
                role="alert"
                className="rounded-lg border border-[hsl(var(--ctp-peach)/0.45)] bg-[hsl(var(--ctp-peach)/0.10)] px-3 py-2 text-xs text-[hsl(var(--ctp-peach))] flex items-start gap-2"
              >
                <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{conflictWarning}</span>
              </div>
            ) : null}
          </fieldset>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--line)]">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={menjadwalkan || Boolean(conflictWarning)}>
              <UserRound className="h-4 w-4" />
              <span>{menjadwalkan ? 'Menjadwalkan…' : 'Jadwalkan'}</span>
            </Button>
          </div>
        </form>
      </DashboardDialog>

      <DashboardDialog
        open={!!hasilTarget}
        onOpenChange={(open) => {
          if (!open) setHasilTarget(null);
        }}
        title="Selesaikan Sidang"
        className="max-w-md max-h-[90vh] overflow-y-auto"
      >
        <h3 className="mb-3 text-lg font-semibold text-[var(--text-strong)]">Tandai Hasil Sidang</h3>
        {hasilTarget ? (
          <form onSubmit={handleSubmitHasil} className="space-y-4">
            <p className="text-sm text-[var(--text-body)] break-words">
              {hasilTarget.display_nama || hasilTarget.mahasiswa_nama || '-'} ·{' '}
              <span className="font-mono text-xs tabular-nums">
                {formatTanggal(hasilTarget.tanggal)} {formatWaktu(hasilTarget.waktu)}
              </span>
            </p>
            <Field label="Hasil Sidang" required>
              {(a11y) => (
                <Select
                  name="hasil_sidang"
                  value={hasilForm.hasil_sidang}
                  onValueChange={(v) => setHasilForm({ ...hasilForm, hasil_sidang: v })}
                >
                  <SelectTrigger
                    id={a11y.id}
                    aria-describedby={a11y['aria-describedby']}
                    className={cn(inputCls, 'w-full')}
                  >
                    <SelectValue placeholder="Pilih hasil" />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)]">
                    {HASIL_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Catatan Sidang (Opsional)">
              {(a11y) => (
                <Textarea
                  {...a11y}
                  name="catatan_sidang"
                  rows={3}
                  value={hasilForm.catatan_sidang}
                  onChange={(e) => setHasilForm({ ...hasilForm, catatan_sidang: e.target.value })}
                  placeholder="Catatan untuk mahasiswa, mis. poin revisi"
                  className={inputCls}
                />
              )}
            </Field>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-3 py-2 text-xs text-[var(--text-muted)]">
              {hasilForm.hasil_sidang === 'lulus_revisi'
                ? 'Mahasiswa akan menerima email dan menu revisi sidang akan terbuka.'
                : 'Hasil ini akan langsung men-set sidang ke status completed.'}
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--line)]">
              <Button type="button" variant="outline" onClick={() => setHasilTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={submittingHasil}>
                {submittingHasil ? 'Menyimpan...' : 'Simpan Hasil'}
              </Button>
            </div>
          </form>
        ) : null}
      </DashboardDialog>
    </div>
  );
}
