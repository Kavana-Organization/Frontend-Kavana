/**
 * Aturan kredensial untuk akun mahasiswa yang dibuat admin.
 *
 * Dipakai untuk validasi langsung saat mengetik, dan harus sama dengan aturan
 * di server (utils/passwordPolicy.js serta validateRegisterEmail).
 */

import { validateRegisterEmail } from './validators.js';

/**
 * Periksa email mahasiswa: bentuknya valid dan domainnya wajib kampus.
 * @returns {{ ok: boolean, message: string }}
 */
export function checkStudentEmail(email) {
  const { valid, error } = validateRegisterEmail(email);
  return { ok: valid, message: error ?? '' };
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
