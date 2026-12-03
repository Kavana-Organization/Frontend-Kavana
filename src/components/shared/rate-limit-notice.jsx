'use client';

import { useEffect } from 'react';
import { toast } from '@/lib/alert';

/**
 * Pemberitahuan saat server menolak karena batas permintaan (429).
 *
 * `lib/api.js` bersifat beku (lihat scripts/ui-guard.mjs), sehingga penanganan
 * diletakkan di sini dengan membungkus `window.fetch` sekali saat aplikasi
 * dimuat. Setiap 429 memunculkan satu toast berisi lama tunggu dari header
 * `Retry-After`, dan dibatasi agar tidak membanjiri layar saat halaman
 * memicu banyak permintaan sekaligus.
 */
const JEDA_TOAST_MS = 8000;

export function RateLimitNotice() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.__kavanaRateLimitAktif) return undefined;

    const fetchAsli = window.fetch.bind(window);
    window.__kavanaRateLimitAktif = true;

    window.fetch = async (...args) => {
      const res = await fetchAsli(...args);

      if (res.status === 429) {
        const sekarang = Date.now();
        if (!window.__kavanaRateLimitTerakhir || sekarang - window.__kavanaRateLimitTerakhir > JEDA_TOAST_MS) {
          window.__kavanaRateLimitTerakhir = sekarang;

          let detik = 60;
          const retry = Number.parseInt(res.headers.get('Retry-After') || '', 10);
          if (Number.isFinite(retry) && retry > 0) detik = retry;

          const menit = Math.ceil(detik / 60);
          const tunggu = detik >= 60 ? `${menit} menit` : `${detik} detik`;
          toast.error(`Permintaan terlalu sering. Tunggu ${tunggu} lalu coba lagi.`);
        }
      }

      return res;
    };

    return () => {
      window.fetch = fetchAsli;
      window.__kavanaRateLimitAktif = false;
    };
  }, []);

  return null;
}
