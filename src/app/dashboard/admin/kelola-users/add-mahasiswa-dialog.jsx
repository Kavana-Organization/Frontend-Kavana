'use client';

import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { toast } from '@/lib/alert';
import { apiRequest } from '@/lib/api';
import { checkPassword, checkStudentEmail } from '@/lib/credentials';
import { STUDENT_EMAIL_DOMAIN_LABEL } from '@/lib/validators';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const EMPTY_FORM = {
  nama: '',
  npm: '',
  email: '',
  angkatan: '',
  jalur: 'regular',
  no_wa: '',
  password: '',
};

/** Tahun ajaran yang selalu bisa dipilih walau belum ada mahasiswanya. */
/**
 * Daftar angkatan yang bisa dipilih: rentang berurutan dari enam tahun
 * terakhir sampai tahun depan, ditambah angkatan lama yang memang sudah ada
 * di data. Rentang dibuat utuh supaya tidak muncul lubang seperti 2024, 2026,
 * 2027 ketika suatu tahun belum punya mahasiswa.
 */
function buildAngkatanChoices(existing = []) {
  const currentYear = new Date().getFullYear();
  const knownYears = existing
    .map((year) => Number(year))
    .filter((year) => Number.isInteger(year));

  const newest = Math.max(currentYear + 1, ...knownYears);
  const oldest = Math.min(currentYear - 5, ...knownYears);

  const years = [];
  for (let year = newest; year >= oldest; year -= 1) {
    years.push(year);
  }
  return years;
}

/**
 * Tambah satu mahasiswa secara manual.
 * Password ditentukan admin, dan akun wajib ganti password saat login pertama
 * kecuali admin mematikan centangnya.
 */
export function AddMahasiswaDialog({ open, onOpenChange, onCreated, angkatanOptions = [] }) {
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    angkatan: String(new Date().getFullYear()),
  });
  const [forceChange, setForceChange] = useState(true);
  const [saving, setSaving] = useState(false);

  const angkatanChoices = useMemo(() => buildAngkatanChoices(angkatanOptions), [angkatanOptions]);
  const emailCheck = checkStudentEmail(form.email);
  const passwordCheck = checkPassword(form.password);

  const update = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const reset = () => {
    setForm({ ...EMPTY_FORM, angkatan: String(new Date().getFullYear()) });
    setForceChange(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.nama.trim() || !form.npm.trim() || !form.email.trim()) {
      toast.error('NPM, nama, dan email wajib diisi');
      return;
    }
    if (!emailCheck.ok) {
      toast.error(emailCheck.message);
      return;
    }
    if (!passwordCheck.ok) {
      toast.error(passwordCheck.message);
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/mahasiswa', {
        method: 'POST',
        body: JSON.stringify({
          nama: form.nama.trim(),
          npm: form.npm.trim(),
          email: form.email.trim(),
          angkatan: form.angkatan.trim() || null,
          jalur: form.jalur,
          no_wa: form.no_wa.trim() || null,
          password: form.password,
          force_change_password: forceChange,
        }),
      });

      if (!res.ok) {
        toast.error(res.error || 'Gagal menambah mahasiswa');
        return;
      }

      toast.success('Mahasiswa berhasil ditambahkan');
      reset();
      onOpenChange(false);
      onCreated?.();
    } catch {
      toast.error('Kesalahan jaringan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardDialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        if (!next) reset();
        onOpenChange(next);
      }}
      title="Tambah Mahasiswa"
      description="Isi data akun mahasiswa baru dan tentukan password awalnya."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Nama Lengkap" required>
          {(a11y) => (
            <Input {...a11y} value={form.nama} onChange={update('nama')} placeholder="Nama sesuai data akademik" />
          )}
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="NPM" required hint="6-20 digit angka.">
            {(a11y) => (
              <Input
                {...a11y}
                value={form.npm}
                onChange={(event) => setForm((prev) => ({ ...prev, npm: event.target.value.replace(/\D/g, '').slice(0, 20) }))}
                placeholder="714240001"
                inputMode="numeric"
                className="font-mono tabular-nums"
              />
            )}
          </Field>
          <Field label="Angkatan" hint="Pilih tahun masuk mahasiswa.">
            {(a11y) => (
              <Select
                value={form.angkatan}
                onValueChange={(value) => setForm((prev) => ({ ...prev, angkatan: value }))}
              >
                <SelectTrigger
                  id={a11y.id}
                  aria-describedby={a11y['aria-describedby']}
                  className="w-full bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)] font-mono tabular-nums"
                >
                  <SelectValue placeholder="Pilih angkatan" />
                </SelectTrigger>
                <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)] text-[var(--text-strong)]">
                  {angkatanChoices.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        </div>
        <Field
          label="Email"
          required
          hint={`Wajib memakai email kampus ${STUDENT_EMAIL_DOMAIN_LABEL}.`}
          error={form.email && !emailCheck.ok ? emailCheck.message : undefined}
        >
          {(a11y) => (
            <Input
              {...a11y}
              type="email"
              value={form.email}
              onChange={update('email')}
              placeholder="nama@msstudent.ulbi.ac.id"
              autoComplete="off"
            />
          )}
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Jalur">
            {(a11y) => (
              <Select
                name="jalur"
                value={form.jalur}
                onValueChange={(value) => setForm((prev) => ({ ...prev, jalur: value }))}
              >
                <SelectTrigger
                  id={a11y.id}
                  aria-describedby={a11y['aria-describedby']}
                  className="w-full bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]"
                >
                  <SelectValue placeholder="Pilih jalur" />
                </SelectTrigger>
                <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)] text-[var(--text-strong)]">
                  <SelectItem value="regular">REGULAR</SelectItem>
                  <SelectItem value="rpl">RPL</SelectItem>
                </SelectContent>
              </Select>
            )}
          </Field>
          <Field label="No. WhatsApp">
            {(a11y) => (
              <Input
                {...a11y}
                value={form.no_wa}
                onChange={update('no_wa')}
                placeholder="08xxxxxxxxxx"
                className="font-mono tabular-nums"
              />
            )}
          </Field>
        </div>
        <Field
          label="Password Awal"
          required
          error={form.password && !passwordCheck.ok ? passwordCheck.message : undefined}
        >
          {(a11y) => (
            <div className="space-y-2">
              <Input
                {...a11y}
                type="text"
                value={form.password}
                onChange={update('password')}
                placeholder="Password awal"
                autoComplete="new-password"
              />
              <ul className="space-y-1" aria-label="Syarat password">
                {passwordCheck.results.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1.5 text-xs ${
                      rule.ok ? 'text-[hsl(var(--ctp-green))]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {rule.ok ? (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Field>
        <label className="flex items-start gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-3.5 py-2.5">
          <Checkbox
            checked={forceChange}
            onCheckedChange={(checked) => setForceChange(checked === true)}
            className="mt-0.5"
            aria-describedby="force-change-hint"
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-[var(--text-strong)]">Wajib ganti password saat login pertama</span>
            <span id="force-change-hint" className="block text-xs text-[var(--text-muted)]">
              Mahasiswa tidak bisa memakai menu lain sebelum mengganti password awal.
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Tambah Mahasiswa'}
          </Button>
        </div>
      </form>
    </DashboardDialog>
  );
}
