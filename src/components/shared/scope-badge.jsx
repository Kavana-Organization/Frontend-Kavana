'use client';

import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * Cakupan kerja koordinator.
 *
 * Koordinator hanya ditugaskan pada semester tertentu, dan satu semester
 * mewakili satu track (mis. semester 5 = Proyek 3). Server sudah menyaring data
 * sesuai cakupan itu; komponen ini menampilkannya agar pengguna tidak
 * menyangka daftar yang kosong berarti sistem rusak.
 */
export function useLingkup() {
  const [lingkup, setLingkup] = useState(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    let aktif = true;

    const muat = async () => {
      const hasil = await apiRequest('/api/koordinator/lingkup');
      if (!aktif) return;

      if (hasil?.ok && hasil.data) {
        setLingkup(hasil.data);
      } else {
        // Endpoint tidak tersedia atau pengguna memang bukan koordinator:
        // jangan menampilkan apa pun, dan jangan mengklaim data kosong.
        setLingkup(null);
      }
      setMemuat(false);
    };

    muat();

    return () => {
      aktif = false;
    };
  }, []);

  return { lingkup, memuat };
}

export function ScopeBadge({ className }) {
  const { lingkup, memuat } = useLingkup();

  if (memuat || !lingkup?.aktif) return null;

  const label = lingkup.label || (lingkup.labels || []).join(', ');

  return (
    <span
      data-testid="scope-badge"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)]',
        className
      )}
      title={
        lingkup.kosong
          ? 'Belum ada penugasan koordinator untuk akun ini'
          : `Data dibatasi pada ${label}`
      }
    >
      <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
      {lingkup.kosong ? (
        <span>Belum ditugaskan ke proyek mana pun</span>
      ) : (
        <span>
          Ruang lingkup: <span className="text-[var(--text-strong)]">{label}</span>
        </span>
      )}
    </span>
  );
}

/**
 * Pesan pengganti saat daftar kosong, dibedakan antara "memang belum ada data"
 * dan "ada data tetapi di luar cakupan Anda".
 */
export function pesanKosongLingkup(lingkup, pesanBiasa) {
  if (!lingkup?.aktif) return pesanBiasa;

  const label = lingkup.label || (lingkup.labels || []).join(', ');

  if (lingkup.kosong) {
    return 'Akun ini belum ditugaskan sebagai koordinator proyek mana pun, sehingga tidak ada data yang dapat ditampilkan. Hubungi Kaprodi untuk penugasan.';
  }

  return `Tidak ada data pada lingkup ${label}. Data proyek lain memang tidak ditampilkan untuk akun ini.`;
}

export default ScopeBadge;
