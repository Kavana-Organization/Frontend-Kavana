/**
 * Aturan kredensial untuk akun mahasiswa yang dibuat admin.
 *
 * Dipakai untuk validasi langsung saat mengetik, dan harus sama dengan aturan
 * di server (utils/passwordPolicy.js serta validateRegisterEmail).
 */

export const STUDENT_EMAIL_DOMAIN = 'std.ulbi.ac.id';

/**
 * Periksa email mahasiswa: bentuknya valid dan domainnya wajib kampus.
 * @returns {{ ok: boolean, message: string }}
 */
export function checkStudentEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  if (!value) return { ok: false, message: 'Email wajib diisi' };

  const match = /^[a-z0-9._-]+@([a-z0-9.-]+\.[a-z]{2,})$/.exec(value);
  if (!match) return { ok: false, message: 'Format email tidak valid' };
  if (match[1] !== STUDENT_EMAIL_DOMAIN) {
    return { ok: false, message: `Email harus memakai domain @${STUDENT_EMAIL_DOMAIN}` };
  }

  return { ok: true, message: '' };
}

/** Syarat password minimal untuk akun baru. */
export const PASSWORD_RULES = [
  { id: 'length', label: 'Minimal 8 karakter', test: (value) => value.length >= 8 },
  { id: 'upper', label: 'Mengandung huruf besar (A-Z)', test: (value) => /[A-Z]/.test(value) },
  { id: 'digit', label: 'Mengandung angka (0-9)', test: (value) => /[0-9]/.test(value) },
];

/**
 * Periksa password dan kembalikan status per syarat agar bisa ditampilkan
 * sebagai daftar centang.
 * @returns {{ ok: boolean, results: {id: string, label: string, ok: boolean}[], message: string }}
 */
export function checkPassword(password) {
  const value = String(password || '');
  const results = PASSWORD_RULES.map((rule) => ({ id: rule.id, label: rule.label, ok: rule.test(value) }));
  const ok = results.every((rule) => rule.ok);

  return {
    ok,
    results,
    message: ok ? '' : 'Password belum memenuhi semua syarat di bawah',
  };
}
