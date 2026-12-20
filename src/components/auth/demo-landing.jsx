'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ArrowRight, BookOpen, CalendarCheck, ClipboardCheck, GraduationCap, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { API_BASE_URL, apiRequest } from '@/lib/api';
import { ROLE_DASHBOARD_ROUTE } from '@/lib/constants';
import { useAuthStore } from '@/store/auth-store';

const roles = [
  { id: 'mahasiswa', label: 'Mahasiswa', description: 'Ajukan proposal, isi logbook, dan kirim berkas sidang.', icon: GraduationCap },
  { id: 'dosen', label: 'Dosen Pembimbing', description: 'Tinjau luaran, beri nilai sidang, dan periksa revisi.', icon: BookOpen },
  { id: 'koordinator', label: 'Koordinator', description: 'Validasi proposal, tugaskan pembimbing, dan jadwalkan sidang.', icon: CalendarCheck },
  { id: 'penguji', label: 'Dosen Penguji', description: 'Nilai mahasiswa, tentukan revisi, dan finalisasi sidang.', icon: ClipboardCheck },
  { id: 'kaprodi', label: 'Kaprodi', description: 'Pantau kegiatan akademik di program studi.', icon: LayoutDashboard },
];

const scenarios = [
  ['awal', 'Ajukan proposal'],
  ['bimbingan', 'Catat logbook bimbingan'],
  ['luaran', 'Kirim laporan akhir'],
  ['penilaian', 'Lihat nilai dan hasil sidang'],
  ['revisi', 'Kirim revisi per luaran'],
];

export default function DemoLanding() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const role = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);
  const [selectedRole, setSelectedRole] = useState('mahasiswa');
  const [scenario, setScenario] = useState('awal');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function enter(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await apiRequest('/api/demo/login', {
        method: 'POST',
        body: JSON.stringify({ role: selectedRole, scenario }),
      });
      if (!result.ok) throw new Error(result.error || 'Sesi demo tidak dapat dimulai. Coba lagi.');
      const { token, role, user_id, roles: grantedRoles } = result.data;
      login(token, role, user_id, grantedRoles);
      router.replace(ROLE_DASHBOARD_ROUTE[role]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
      <div className="mb-8 max-w-2xl">
        <div className="mb-4 flex items-center gap-3 text-sm font-semibold">
          <Image src="/D4TI.png" alt="" width={44} height={44} className="rounded-lg border border-[var(--line)] p-1" />
          D4 Teknik Informatika ULBI
        </div>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Jelajahi Kavana</h1>
        <p className="mt-3 text-[var(--text-muted)]">Coba alur bimbingan Proyek dan Internship, dari proposal hingga sidang. Pilih peran untuk masuk tanpa registrasi.</p>
        <a href={`${API_BASE_URL}/uploads/contoh-laporan.pdf`} target="_blank" rel="noreferrer"
          className="mt-3 inline-block text-sm font-medium text-[var(--accent)] underline">
          Buka dokumen simulasi
        </a>
      </div>

      <form onSubmit={enter} className="space-y-5">
        <fieldset disabled={busy} className="min-w-0">
          <legend className="mb-3 font-semibold">Pilih peran</legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {roles.map(({ id, label, description, icon: Icon }) => (
              <label key={id} className="flex cursor-pointer gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4 has-checked:border-[var(--accent)] has-checked:bg-[var(--accent-soft)] has-focus-visible:outline-2">
                <input type="radio" name="role" value={id} checked={selectedRole === id} onChange={() => setSelectedRole(id)} className="sr-only" />
                <Icon className="size-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="mt-1 block text-sm text-[var(--text-muted)]">{description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {selectedRole === 'mahasiswa' && (
          <label className="block max-w-xs text-sm font-medium">
            Skenario mahasiswa
            <select value={scenario} onChange={(event) => setScenario(event.target.value)} disabled={busy}
              className="mt-2 block w-full rounded-md border border-[var(--line)] bg-[var(--surface-raised)] p-2.5">
              {scenarios.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-[hsl(var(--ctp-red))]">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            {busy ? 'Menyiapkan ruang demo…' : 'Masuk ke dashboard'} <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
          {role && <Button type="button" variant="outline" disabled={busy} onClick={logout}>Akhiri sesi</Button>}
        </div>
      </form>
    </main>
  );
}
