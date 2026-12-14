'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, Plus, AlertTriangle, CheckCircle2, Clock, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from '@/lib/alert';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/layout/page-header';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState } from '@/components/shared/empty-state';
import { useAuthStore } from '@/store/auth-store';
import { mahasiswaAPI } from '@/lib/api';
import { formatAcademicDate } from '@/lib/status-tone';

const TRACK_LABELS = {
  proyek1: 'Proyek 1',
  proyek2: 'Proyek 2',
  proyek3: 'Proyek 3',
  'proyek-1': 'Proyek 1',
  'proyek-2': 'Proyek 2',
  'proyek-3': 'Proyek 3',
};

const STATUS_UNDANGAN = {
  pending: 'Menunggu', accepted: 'Diterima', rejected: 'Ditolak',
  expired: 'Kedaluwarsa', cancelled: 'Dibatalkan',
};

const AKSI = {
  terima: { judul: 'Terima undangan?', tombol: 'Terima', sukses: 'Undangan diterima.' },
  tolak: { judul: 'Tolak undangan?', tombol: 'Tolak', sukses: 'Undangan ditolak.' },
  batalkan: { judul: 'Batalkan undangan?', tombol: 'Batalkan undangan', sukses: 'Undangan dibatalkan.' },
  gabung: { judul: 'Ajukan gabung ke kelompok?', tombol: 'Ajukan gabung', sukses: 'Permohonan dikirim ke ketua kelompok.' },
  sendiri: { judul: 'Lanjut sendiri?', tombol: 'Lanjut sendiri', sukses: 'Kelompok satu anggota berhasil dibuat dan dikunci.' },
  kunci: { judul: 'Kunci kelompok?', tombol: 'Kunci kelompok', sukses: 'Kelompok dikunci.' },
  buka: { judul: 'Buka kelompok?', tombol: 'Buka kelompok', sukses: 'Kelompok dibuka untuk permohonan gabung.' },
  keluarkan: { judul: 'Keluarkan anggota?', tombol: 'Keluarkan anggota', sukses: 'Anggota dikeluarkan dari kelompok.' },
  keluar: { judul: 'Keluar dari kelompok?', tombol: 'Keluar dari kelompok', sukses: 'Anda sudah keluar dari kelompok.' },
};

function DaftarUndangan({ masuk = false, rows, onAction }) {
  return (
    <Card variant="muted">
      <CardHeader><CardTitle>{masuk ? 'Undangan dan Permohonan Masuk' : 'Undangan dan Permohonan Terkirim'}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {rows.length === 0 && <p className="text-sm text-[var(--text-muted)]">Belum ada undangan atau permohonan.</p>}
        {rows.map((row) => (
          <div key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--line)] p-3">
            <div className="min-w-0 space-y-1">
              <p className="font-medium break-words">{masuk ? row.pengundang_nama : row.diundang_nama}</p>
              <p className="text-sm text-[var(--text-muted)]">
                {TRACK_LABELS[row.kelompok_track] || row.kelompok_track}
                {row.periode_nama && ` · ${row.periode_nama}`}
              </p>
              {row.kelompok_tujuan_id && (
                <p className="text-sm text-[var(--text-muted)]">Permohonan gabung{row.kelompok_nama && ` · ${row.kelompok_nama}`}</p>
              )}
              {row.status === 'pending' && (
                <p className="text-sm text-[var(--text-muted)]">Berlaku sampai {formatAcademicDate(row.kedaluwarsa_pada, { withTime: true })}</p>
              )}
              {row.alasan_penolakan && <p className="text-sm break-words">{row.alasan_penolakan}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{STATUS_UNDANGAN[row.status]}</Badge>
              {row.status === 'pending' && (masuk ? (
                <>
                  <Button size="sm" onClick={() => onAction({ tipe: 'terima', row })}>Terima</Button>
                  <Button size="sm" variant="outline" onClick={() => onAction({ tipe: 'tolak', row })}>Tolak</Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onAction({ tipe: 'batalkan', row })}>Batalkan</Button>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function getInitials(name) {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function KelompokPage() {
  const router = useRouter();
  const { role } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [userTrack, setUserTrack] = useState(null);
  const [myKelompok, setMyKelompok] = useState(null);
  const [members, setMembers] = useState([]);
  const [available, setAvailable] = useState([]);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState('');
  const [invitations, setInvitations] = useState({ masuk: [], keluar: [] });
  const [leaveState, setLeaveState] = useState({ allowed: false, blocks: [] });
  const [partnerNpm, setPartnerNpm] = useState('');
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const profileRes = await mahasiswaAPI.getProfile();
      const profile = profileRes.data?.data || profileRes.data || {};
      const projects = (profile.enrollments || []).filter((row) => TRACK_LABELS[row.track]);
      const preferred = selectedEnrollment || new URLSearchParams(window.location.search).get('enrollment_id');
      const enrollment = projects.find((row) => String(row.id) === preferred) || projects[0];
      if (enrollment) setSelectedEnrollment(String(enrollment.id));
      const track = enrollment?.track || profile.track || null;
      setEnrollments(projects);
      setUserTrack(track);

      const kelRes = await mahasiswaAPI.getMyKelompok(enrollment?.id);
      if (kelRes.ok) {
        const kData = kelRes.data?.data || kelRes.data || {};
        setInvitations({ masuk: kData.undangan_masuk || [], keluar: kData.undangan_keluar || [] });
        setMyKelompok(kData.kelompok || null);
        setMembers(kData.anggota || []);
        setLeaveState({ allowed: kData.bisa_keluar, blocks: kData.blokir_keluar || [] });
        if (!kData.kelompok && TRACK_LABELS[track]) {
          const availableGroups = await mahasiswaAPI.getAvailableKelompok(enrollment?.id);
          setAvailable(availableGroups.ok && Array.isArray(availableGroups.data)
            ? availableGroups.data.filter((group) => group.terkunci === 0 || group.terkunci === false)
            : []);
        } else {
          setAvailable([]);
        }
      } else {
        toast.error(kelRes.error || 'Gagal memuat kelompok');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedEnrollment]);

  useEffect(() => {
    if (role && role !== 'mahasiswa') {
      router.replace(`/dashboard/${role}`);
      return;
    }
    Promise.resolve().then(loadData);
  }, [role, router, loadData]);

  const enrollment = enrollments.find((row) => String(row.id) === selectedEnrollment) || enrollments[0];
  const hasPending = invitations.keluar.some((row) => row.status === 'pending');

  const handleInvite = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await mahasiswaAPI.undangKelompok(partnerNpm.trim(), enrollment?.id);
      if (response.ok) {
        setPartnerNpm('');
        toast.success(`Undangan terkirim ke ${response.data.diundang.nama}.`);
      } else {
        toast.error(response.error || 'Gagal mengirim undangan.');
      }
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const confirmAction = async () => {
    if (!action || busy) return;
    const handlers = {
      terima: mahasiswaAPI.terimaUndangan,
      tolak: mahasiswaAPI.tolakUndangan,
      batalkan: mahasiswaAPI.batalkanUndangan,
      keluar: () => mahasiswaAPI.keluarKelompok(enrollment?.id),
      gabung: () => mahasiswaAPI.joinKelompok(action.row.id, enrollment?.id),
      sendiri: () => mahasiswaAPI.lanjutSendiri(enrollment?.id),
      kunci: () => mahasiswaAPI.aturKunciKelompok(true, enrollment?.id),
      buka: () => mahasiswaAPI.aturKunciKelompok(false, enrollment?.id),
      keluarkan: () => mahasiswaAPI.keluarkanAnggotaKelompok(action.row.id, enrollment?.id),
    };
    setBusy(true);
    try {
      const response = await handlers[action.tipe](action.row?.id || enrollment?.id);
      if (response.ok) toast.success(AKSI[action.tipe].sukses.replace(
        'Undangan', action.row?.kelompok_tujuan_id ? 'Permohonan' : 'Undangan',
      ));
      else toast.error(response.error || 'Gagal memperbarui undangan.');
      setAction(null);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast.warning('Nama kelompok wajib diisi');
      return;
    }
    setCreating(true);
    try {
      const res = await mahasiswaAPI.createKelompok(newName.trim(), enrollment?.id);
      if (res.ok) {
        toast.success('Kelompok berhasil dibuat!');
        setNewName('');
        loadData();
      } else {
        toast.error(res.error || 'Gagal membuat kelompok');
      }
    } catch {
      toast.error('Kesalahan jaringan');
    } finally {
      setCreating(false);
    }
  };

  const invitationAction = ['terima', 'tolak', 'batalkan'].includes(action?.tipe);
  const requestAction = invitationAction && Boolean(action.row.kelompok_tujuan_id);
  const actionTitle = requestAction
    ? AKSI[action.tipe].judul.replace('undangan', 'permohonan gabung')
    : AKSI[action?.tipe]?.judul;

  if (loading) {
    return <LoadingState variant="dashboard" label="Memuat data kelompok" />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <PageHeader
        title="Kelompok Proyek"
        subtitle="Kelola kelompok proyek dan undangan untuk bergabung."
      />

      <DaftarUndangan masuk rows={invitations.masuk} onAction={setAction} />
      <DaftarUndangan rows={invitations.keluar} onAction={setAction} />

      <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open && !busy) setAction(null); }}>
        {action && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{actionTitle}</DialogTitle>
              <DialogDescription>
                {invitationAction ? (
                  <>
                    {requestAction ? 'Permohonan gabung' : 'Undangan'} {TRACK_LABELS[action.row.kelompok_track] || action.row.kelompok_track}
                    {action.row.periode_nama && ` · ${action.row.periode_nama}`}.
                    {action.tipe === 'terima' && (requestAction
                      ? ` ${action.row.pengundang_nama} akan bergabung ke kelompok Anda.`
                      : ` Anda akan bergabung dengan ${action.row.pengundang_nama} (${action.row.pengundang_npm}).`)}
                  </>
                ) : {
                  gabung: `Ketua ${action.row?.nama} akan memutuskan permohonan Anda.`,
                  sendiri: 'Sistem akan membuat kelompok satu anggota yang terkunci. Anda tetap bisa mengundang partner.',
                  keluarkan: `${action.row?.nama} akan keluar dari kelompok dan tetap terdaftar di track saat ini.`,
                  keluar: 'Track Anda tetap aktif. Anda bisa memilih kelompok lain atau lanjut sendiri.',
                  kunci: 'Permohonan gabung yang menunggu akan dibatalkan. Anda tetap bisa mengundang partner.',
                  buka: 'Mahasiswa dari track dan periode yang sama bisa mengajukan permohonan gabung.',
                }[action.tipe]}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Kembali</Button>
              <Button disabled={busy} onClick={confirmAction}>{AKSI[action.tipe].tombol}</Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {!TRACK_LABELS[userTrack] && (
        <EmptyState
          icon={userTrack ? Users : AlertTriangle}
          title={userTrack ? 'Track Internship (Individu)' : 'Track Belum Dipilih'}
          description={userTrack ? 'Internship dilakukan secara individual.' : 'Anda bisa memilih track atau menerima undangan proyek yang masuk.'}
          action={!userTrack && <Button onClick={() => router.push('/dashboard/mahasiswa/track')}>Pilih Track</Button>}
        />
      )}

      {enrollments.length > 1 && (
        <Field label="Track kelompok">
          {(a11y) => (
            <select {...a11y} value={enrollment.id} onChange={(event) => setSelectedEnrollment(event.target.value)}
              className="min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--surface-raised)] px-3">
              {enrollments.map((row) => <option key={row.id} value={row.id}>{TRACK_LABELS[row.track]}</option>)}
            </select>
          )}
        </Field>
      )}

      {enrollment && !hasPending && members.length < 2 && (!myKelompok || leaveState.allowed) && (
        <Card variant="muted">
          <CardHeader><CardTitle>Undang Partner</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="space-y-3">
              <Field label="NPM partner" required>
                {(a11y) => <Input {...a11y} required value={partnerNpm} maxLength={32} onChange={(event) => setPartnerNpm(event.target.value)} />}
              </Field>
              <Button type="submit" disabled={busy || !partnerNpm.trim()}>Kirim undangan</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* My Kelompok Section */}
      {TRACK_LABELS[userTrack] && (
      <Card variant="muted">
        <CardHeader>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
                <Users className="h-4 w-4" /> Kelompok Saya
              </CardTitle>
              <CardDescription className="text-[var(--text-muted)]">
                Track: {TRACK_LABELS[userTrack] || userTrack}
              </CardDescription>
            </div>
            {myKelompok && (
              <Badge variant="outline">
                {myKelompok.terkunci ? 'Terkunci' : 'Terbuka untuk permohonan'}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {myKelompok ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-sunken)] p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-base text-[var(--text-strong)] break-words">
                    {myKelompok.nama}
                  </h3>
                  <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                    Anggota {members.length}/2
                  </span>
                </div>

                <div className="space-y-2.5">
                  {members.map((m, i) => (
                    <div
                      key={m.id || i}
                      className="rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] flex items-center gap-3 p-3"
                    >
                      <div className="h-9 w-9 rounded-md bg-[var(--surface-sunken)] border border-[var(--line)] text-[var(--text-strong)] flex items-center justify-center text-xs font-semibold">
                        {getInitials(m.nama)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--text-strong)] truncate">
                          {m.nama}
                          {String(m.id) === String(myKelompok.ketua_mahasiswa_id) && <Badge variant="outline" className="ml-2">Ketua</Badge>}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                          {m.npm}
                        </p>
                      </div>
                      {myKelompok.saya_ketua && leaveState.allowed && String(m.id) !== String(myKelompok.ketua_mahasiswa_id) && (
                        <Button size="sm" variant="outline" onClick={() => setAction({ tipe: 'keluarkan', row: m })}>
                          Keluarkan
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                {members.length < 2 ? (
                  <p className="text-xs text-[hsl(var(--ctp-peach))] mt-3 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>Satu anggota. Anda bisa lanjut sendiri atau mengundang partner.</span>
                  </p>
                ) : (
                  <p className="text-xs text-[hsl(var(--ctp-green))] mt-3 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Kelompok sudah lengkap (2/2 anggota).</span>
                  </p>
                )}
              </div>
              {myKelompok.saya_ketua && leaveState.allowed && members.length === 1 && (
                <Button variant="outline" onClick={() => setAction({ tipe: myKelompok.terkunci ? 'buka' : 'kunci' })}>
                  {myKelompok.terkunci ? 'Buka kelompok' : 'Kunci kelompok'}
                </Button>
              )}
              {leaveState.allowed && (
                <Button variant="outline" onClick={() => setAction({ tipe: 'keluar' })}>Keluar dari kelompok</Button>
              )}
              {leaveState.blocks.length > 0 && (
                <div className="space-y-1 text-sm text-[var(--text-muted)]">
                  <p className="font-medium">Keluar dari kelompok diblokir</p>
                  <ul className="list-disc pl-5">{leaveState.blocks.map((item) => <li key={item.kode}>{item.alasan}</li>)}</ul>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="Belum tergabung dalam kelompok"
              description="Sebelum mengajukan proposal, buat kelompok, ajukan gabung, atau lanjut sendiri."
              action={enrollment && <Button disabled={busy || creating || hasPending} onClick={() => setAction({ tipe: 'sendiri' })}>Lanjut sendiri</Button>}
            />
          )}
        </CardContent>
      </Card>
      )}

      {TRACK_LABELS[userTrack] && !myKelompok && (
        <>
          {/* Create Group */}
          <Card variant="muted">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
                <Plus className="h-4 w-4" /> Buat Kelompok Baru
              </CardTitle>
              <CardDescription className="text-[var(--text-muted)]">
                Bentuk kelompok proyek baru dan undang rekan Anda untuk bergabung.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Field
                label="Nama kelompok"
                required
                hint="Masukkan nama kelompok proyek untuk memulai tim baru."
              >
                {(a11y) => (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Input
                      {...a11y}
                      placeholder="Nama kelompok"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)] min-h-[44px] flex-1"
                    />
                    <Button
                      onClick={handleCreate}
                      disabled={creating || busy || hasPending}
                      className="min-h-[44px] shrink-0"
                    >
                      <Plus className="h-4 w-4 mr-1.5" />
                      <span>{creating ? 'Membuat...' : 'Buat Kelompok'}</span>
                    </Button>
                  </div>
                )}
              </Field>
            </CardContent>
          </Card>

          {/* Available Groups */}
          <Card variant="muted">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
                <UserPlus className="h-4 w-4" /> Kelompok Tersedia
              </CardTitle>
              <CardDescription className="text-[var(--text-muted)]">
                Daftar kelompok proyek yang masih membutuhkan anggota.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {available.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="Tidak ada kelompok tersedia"
                  description="Belum ada kelompok lain yang membuka pendaftaran anggota pada track ini."
                />
              ) : (
                <div className="space-y-3">
                  {available.map((k) => (
                    <div
                      key={k.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--surface-sunken)] flex items-center justify-between gap-3 p-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 shrink-0 rounded-lg bg-[var(--surface-raised)] border border-[var(--line)] text-[var(--text-strong)] flex items-center justify-center">
                          <Users className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-strong)] truncate">
                            {k.nama}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                            {k.jumlah_anggota}/2 anggota · {TRACK_LABELS[k.track] || k.track}
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => setAction({ tipe: 'gabung', row: k })}
                        disabled={busy || creating || hasPending}
                        size="sm"
                        className="min-h-[44px] shrink-0"
                      >
                        <UserPlus className="h-4 w-4 mr-1.5" /> Ajukan gabung
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </motion.div>
  );
}
