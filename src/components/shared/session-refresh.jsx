'use client';

import { useEffect, useRef } from 'react';
import { authAPI, getToken, setToken } from '@/lib/api';

/**
 * Perpanjang token sebelum kedaluwarsa.
 *
 * Masa berlaku token kini 12 jam (sebelumnya 7 hari) supaya token yang bocor
 * tidak bisa dipakai berhari-hari. Karena itu sesi panjang — mis. bimbingan
 * berjam-jam — harus tetap mulus: token diperbarui sendiri sebelum habis
 * lewat POST /api/auth/refresh, yang menerbitkan token baru.
 *
 * Pembaruan dijadwalkan pada 20% terakhir masa berlaku, minimal 5 menit sebelum
 * habis, dan paling sering sekali per 5 menit agar tidak membanjiri server.
 */
const JEDA_MIN_PERBARUI_MS = 5 * 60_000;
const SISA_MINIMAL_MS = 5 * 60_000;
const PERIKSA_MS = 60_000;
const BATAS_AKTIF_MS = 10 * 60_000;

function bacaKedaluwarsa(token) {
  try {
    const bagian = token.split('.')[1];
    if (!bagian) return 0;
    const isi = JSON.parse(atob(bagian.replace(/-/g, '+').replace(/_/g, '/')));
    return Number(isi?.exp) ? Number(isi.exp) * 1000 : 0;
  } catch {
    return 0;
  }
}

export function SessionRefresh() {
  const terakhirPerbarui = useRef(0);
  const sedangPerbarui = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const perbarui = async () => {
      if (sedangPerbarui.current) return;
      if (window.__kavanaSessionEnded) return;

      const token = getToken();
      if (!token) return;

      const kedaluwarsa = bacaKedaluwarsa(token);
      if (!kedaluwarsa) return;

      const sisa = kedaluwarsa - Date.now();
      if (sisa <= 0) return;

      const sudahWaktunya = sisa <= SISA_MINIMAL_MS;
      if (!sudahWaktunya) return;
      if (Date.now() - terakhirPerbarui.current < JEDA_MIN_PERBARUI_MS) return;

      // Hanya perpanjang bila pengguna memang masih aktif. Tanpa syarat ini,
      // sesi yang baru saja diakhiri karena diam (idle logout) bisa hidup lagi
      // karena pemeriksa ini menerbitkan token baru tepat setelahnya.
      let terakhirAktivitas = 0;
      try {
        terakhirAktivitas = Number(localStorage.getItem('kavana-last-activity')) || 0;
      } catch {
        terakhirAktivitas = 0;
      }
      if (terakhirAktivitas && Date.now() - terakhirAktivitas > BATAS_AKTIF_MS) return;

      sedangPerbarui.current = true;
      try {
        const hasil = await authAPI.refreshSession();
        // Bisa saja sesi berakhir saat permintaan masih berjalan.
        if (window.__kavanaSessionEnded) return;
        if (hasil?.ok && hasil.data?.token) {
          setToken(hasil.data.token);
          terakhirPerbarui.current = Date.now();
        }
      } catch {
        // Gagal memperbarui bukan alasan mengeluarkan pengguna; percobaan
        // berikutnya terjadi pada pemeriksaan selanjutnya.
      } finally {
        sedangPerbarui.current = false;
      }
    };

    const saatTerlihat = () => {
      if (document.visibilityState === 'visible') void perbarui();
    };

    void perbarui();
    const timer = window.setInterval(perbarui, PERIKSA_MS);
    document.addEventListener('visibilitychange', saatTerlihat);
    window.addEventListener('focus', perbarui);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', saatTerlihat);
      window.removeEventListener('focus', perbarui);
    };
  }, []);

  return null;
}

export default SessionRefresh;
