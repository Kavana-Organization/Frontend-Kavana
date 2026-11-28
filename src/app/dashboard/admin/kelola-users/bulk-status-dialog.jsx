'use client';

import { useMemo, useState } from 'react';
import { toast } from '@/lib/alert';
import { apiRequest } from '@/lib/api';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { StatusBadge } from '@/components/shared/status-badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

/**
 * Aktifkan atau nonaktifkan mahasiswa sekaligus berdasarkan angkatan dan/atau
 * jalur. Selalu lewat pratinjau lebih dulu supaya admin melihat jumlah akun
 * yang terkena sebelum menekan tombol simpan.
 */
export function BulkStatusDialog({ open, onOpenChange, onDone, angkatanOptions = [] }) {
  const [isActive, setIsActive] = useState(false);
  const [angkatan, setAngkatan] = useState('semua');
  const [jalur, setJalur] = useState('semua');
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  const hasFilter = angkatan !== 'semua' || jalur !== 'semua';

  const filterLabel = useMemo(() => {
    const parts = [];
    if (angkatan !== 'semua') parts.push(`angkatan ${angkatan}`);
    if (jalur !== 'semua') parts.push(`jalur ${jalur.toUpperCase()}`);
    return parts.join(' dan ');
  }, [angkatan, jalur]);

  const reset = () => {
    setIsActive(false);
    setAngkatan('semua');
    setJalur('semua');
    setPreview(null);
  };

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPreview(null); // pratinjau lama tidak berlaku lagi
  };

  const handlePreview = async () => {
    if (!hasFilter) {
      toast.error('Pilih angkatan atau jalur lebih dulu');
      return;
    }

    setBusy(true);
    try {
      const res = await apiRequest('/api/admin/users/bulk-status/preview', {
        method: 'POST',
        body: JSON.stringify({
          is_active: isActive,
          angkatan: angkatan === 'semua' ? null : angkatan,
          jalur: jalur === 'semua' ? null : jalur,
        }),
      });

      if (!res.ok) {
        toast.error(res.error || 'Gagal menghitung jumlah akun');
        return;
      }
      setPreview(res.data);
    } catch {
      toast.error('Kesalahan jaringan');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (!preview || preview.total === 0) return;

    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/users/bulk-status', {
        method: 'POST',
        body: JSON.stringify({
          is_active: isActive,
          angkatan: angkatan === 'semua' ? null : angkatan,
          jalur: jalur === 'semua' ? null : jalur,
        }),
      });

      if (!res.ok) {
        toast.error(res.error || 'Gagal memperbarui status');
        return;
      }

      toast.success(
        `${res.data.updated} akun ${isActive ? 'diaktifkan' : 'dinonaktifkan'}`
      );
      reset();
      onOpenChange(false);
      onDone?.();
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
      title="Aksi Massal Mahasiswa"
      description="Ubah status aktif sekelompok mahasiswa berdasarkan angkatan dan jalur."
    >
      <div className="space-y-4">
        <Field label="Aksi">
          {(a11y) => (
            <Select
              value={isActive ? 'aktifkan' : 'nonaktifkan'}
              onValueChange={(value) => {
                setIsActive(value === 'aktifkan');
                setPreview(null);
              }}
            >
              <SelectTrigger
                id={a11y.id}
                aria-describedby={a11y['aria-describedby']}
                className="w-full bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)] text-[var(--text-strong)]">
                <SelectItem value="nonaktifkan">Nonaktifkan akun</SelectItem>
                <SelectItem value="aktifkan">Aktifkan akun</SelectItem>
              </SelectContent>
            </Select>
          )}
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Angkatan">
            {(a11y) => (
              <Select value={angkatan} onValueChange={changeFilter(setAngkatan)}>
                <SelectTrigger
                  id={a11y.id}
                  aria-describedby={a11y['aria-describedby']}
                  className="w-full bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)] text-[var(--text-strong)]">
                  <SelectItem value="semua">Semua angkatan</SelectItem>
                  {angkatanOptions.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>

          <Field label="Jalur">
            {(a11y) => (
              <Select value={jalur} onValueChange={changeFilter(setJalur)}>
                <SelectTrigger
                  id={a11y.id}
                  aria-describedby={a11y['aria-describedby']}
                  className="w-full bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)] text-[var(--text-strong)]">
                  <SelectItem value="semua">Semua jalur</SelectItem>
                  <SelectItem value="regular">REGULAR</SelectItem>
                  <SelectItem value="rpl">RPL</SelectItem>
                </SelectContent>
              </Select>
            )}
          </Field>
        </div>

        {!hasFilter && (
          <p className="text-xs text-[var(--text-muted)]">
            Pilih angkatan atau jalur lebih dulu. Tanpa filter, tidak ada akun yang diubah.
          </p>
        )}

        {preview && (
          <div className="space-y-2 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-3.5 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={preview.total > 0 ? (isActive ? 'active' : 'waiting') : 'neutral'}
                label={`${preview.total} akun`}
              />
              <span className="text-sm text-[var(--text-body)]">
                akan {isActive ? 'diaktifkan' : 'dinonaktifkan'} · {filterLabel}
              </span>
            </div>
            {preview.sample?.length > 0 && (
              <ul className="space-y-0.5 text-xs text-[var(--text-muted)]">
                {preview.sample.map((row) => (
                  <li key={row.npm}>
                    {row.npm} · {row.nama} · {row.angkatan || '-'} · {String(row.jalur || '').toUpperCase()}
                  </li>
                ))}
                {preview.total > preview.sample.length && <li>dan {preview.total - preview.sample.length} lainnya</li>}
              </ul>
            )}
            {preview.total === 0 && (
              <p className="text-xs text-[var(--text-muted)]">Tidak ada mahasiswa yang cocok dengan filter ini.</p>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handlePreview}
            disabled={busy || saving || !hasFilter}
          >
            {busy ? 'Menghitung...' : 'Periksa dulu'}
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={saving || !preview || preview.total === 0}
          >
            {saving
              ? 'Memproses...'
              : `${isActive ? 'Aktifkan' : 'Nonaktifkan'} ${preview?.total || 0} akun`}
          </Button>
        </div>
      </div>
    </DashboardDialog>
  );
}
