'use client';

import { useEffect, useRef } from 'react';
import { toast } from '@/lib/alert';
import { authAPI, getToken } from '@/lib/api';

/**
 * Logout otomatis karena tidak ada aktivitas.
 *
 * Tab yang ditutup tanpa logout meninggalkan token yang tetap sah sampai masa
 * berlakunya habis (7 hari). Untuk komputer lab bersama itu terlalu longgar,
 * jadi sesi diakhiri sendiri setelah tidak ada aktivitas — lewat endpoint logout
 * yang sebenarnya, sehingga token ikut dicabut di server (bukan sekadar
 * menghapus sessionStorage).
 *
 * Perilaku:
 * - aktivitas (gerak mouse, ketik, gulir, sentuh, pindah tab) memperbarui stempel
 *   waktu di localStorage, jadi tab lain yang aktif ikut menjaga sesi ini hidup
 * - saat sisa waktu <= ambang peringatan, muncul satu pemberitahuan
 * - saat waktu habis, sesi ditutup dan pengguna diarahkan ke /login?reason=idle
 */
const KUNCI_AKTIVITAS = 'kavana-last-activity';
const KUNCI_PERINGATAN = 'kavana-idle-warning-shown';
const JEDA_PERIKSA_MS = 15_000;
const JEDA_SIMPAN_MS = 30_000;

// Nilai env harus dibaca dengan nama LITERAL: Next hanya meng-inline
// `process.env.NEXT_PUBLIC_...` yang ditulis apa adanya, bukan lewat
// `process.env[nama]`. Dengan akses dinamis, ambang selalu jatuh ke bawaan.
function angkaValid(nilai, bawaan) {
  const angka = Number.parseFloat(nilai ?? '');
  return Number.isFinite(angka) && angka > 0 ? angka : bawaan;
}

const MENIT_HABIS = angkaValid(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_MINUTES, 30);
const MENIT_PERINGATAN = angkaValid(process.env.NEXT_PUBLIC_IDLE_WARNING_MINUTES, 5);
const BATAS_HABIS_MS = MENIT_HABIS * 60_000;
const BATAS_PERINGATAN_MS = Math.max(0, MENIT_PERINGATAN) * 60_000;

function bacaAktivitas() {
  try {
    return Number(localStorage.getItem(KUNCI_AKTIVITAS)) || 0;
  } catch {
    return 0;
  }
}

function simpanAktivitas(waktu) {
  try {
    localStorage.setItem(KUNCI_AKTIVITAS, String(waktu));
  } catch {
    // penyimpanan diblokir: sesi tetap jalan, hanya tidak lintas tab
  }
}

export function IdleLogout() {
  const terakhirSimpan = useRef(0);
  const sedangKeluar = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const sekarang = Date.now();
    // Stempel lama dari sesi sebelumnya tidak boleh langsung mematikan sesi
    // yang baru dibuka.
    const tersimpan = bacaAktivitas();
    if (!tersimpan || sekarang - tersimpan > BATAS_HABIS_MS) {
      simpanAktivitas(sekarang);
    }

    const tandaiAktivitas = () => {
      if (sedangKeluar.current) return;
      const waktu = Date.now();
      if (waktu - terakhirSimpan.current < JEDA_SIMPAN_MS) return;
      terakhirSimpan.current = waktu;
      simpanAktivitas(waktu);
      try {
        sessionStorage.removeItem(KUNCI_PERINGATAN);
      } catch {
        // abaikan
      }
    };

    const periksa = async () => {
      if (sedangKeluar.current) return;
      if (!getToken()) return;

      const terakhir = bacaAktivitas() || Date.now();
      const diam = Date.now() - terakhir;

      if (diam >= BATAS_HABIS_MS) {
        sedangKeluar.current = true;
        // Penanda untuk komponen lain (mis. SessionRefresh) agar tidak
        // menerbitkan token baru di tengah proses keluar.
        window.__kavanaSessionEnded = true;
        toast.info('Sesi berakhir karena tidak ada aktivitas. Silakan masuk kembali.');
        try {
          await authAPI.logout();
        } catch {
          // tetap lanjut mengakhiri sesi lokal
        }
        try {
          localStorage.removeItem(KUNCI_AKTIVITAS);
          // authAPI.logout() sudah membersihkan sessionStorage; ulangi tepat
          // sebelum pindah agar sisa penulisan asinkron tidak tertinggal.
          sessionStorage.clear();
        } catch {
          // abaikan
        }
        window.location.assign('/login?reason=idle');
        return;
      }

      if (BATAS_PERINGATAN_MS > 0 && diam >= BATAS_HABIS_MS - BATAS_PERINGATAN_MS) {
        let sudahPeringatan = false;
        try {
          sudahPeringatan = sessionStorage.getItem(KUNCI_PERINGATAN) === '1';
        } catch {
          // abaikan
        }

        if (!sudahPeringatan) {
          const sisaMenit = Math.max(1, Math.ceil((BATAS_HABIS_MS - diam) / 60_000));
          toast.warning(`Sesi akan berakhir dalam ${sisaMenit} menit karena tidak ada aktivitas.`);
          try {
            sessionStorage.setItem(KUNCI_PERINGATAN, '1');
          } catch {
            // abaikan
          }
        }
      }
    };

    const peristiwa = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'wheel'];
    peristiwa.forEach((nama) => window.addEventListener(nama, tandaiAktivitas, { passive: true }));

    const saatTerlihat = () => {
      if (document.visibilityState === 'visible') {
        tandaiAktivitas();
        void periksa();
      }
    };
    document.addEventListener('visibilitychange', saatTerlihat);

    const timer = window.setInterval(periksa, JEDA_PERIKSA_MS);

    return () => {
      peristiwa.forEach((nama) => window.removeEventListener(nama, tandaiAktivitas));
      document.removeEventListener('visibilitychange', saatTerlihat);
      window.clearInterval(timer);
    };
  }, []);

  return null;
}

export default IdleLogout;
