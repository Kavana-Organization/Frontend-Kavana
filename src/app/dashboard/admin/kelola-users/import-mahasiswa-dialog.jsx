'use client';

import { useRef, useState } from 'react';
import { Check, Download, FileUp, X } from 'lucide-react';
import { toast } from '@/lib/alert';
import { apiRequest } from '@/lib/api';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import { StatusBadge } from '@/components/shared/status-badge';
import { downloadTemplateXlsx, readImportFile } from '@/lib/spreadsheet';
import { checkPassword } from '@/lib/credentials';

const STATUS_TONE = {
  ok: { status: 'active', label: 'Siap' },
  duplicate_in_file: { status: 'warning', label: 'Duplikat file' },
  duplicate_npm: { status: 'warning', label: 'NPM terdaftar' },
  duplicate_email: { status: 'warning', label: 'Email terdaftar' },
  invalid_email: { status: 'inactive', label: 'Email salah' },
  invalid_npm: { status: 'inactive', label: 'NPM salah' },
  invalid_angkatan: { status: 'inactive', label: 'Angkatan salah' },
  invalid_jalur: { status: 'inactive', label: 'Jalur salah' },
  missing_field: { status: 'inactive', label: 'Data kurang' },
};

function StatusChip({ status }) {
  const tone = STATUS_TONE[status] || { status: 'neutral', label: status };
  return <StatusBadge status={tone.status} label={tone.label} />;
}

/**
 * Impor mahasiswa dari Excel/CSV dalam dua langkah: pratinjau dulu, baru simpan.
 * Pratinjau memakai aturan validasi yang sama dengan proses impor di server.
 */
export function ImportMahasiswaDialog({ open, onOpenChange, onImported }) {
  const fileRef = useRef(null);
  const [step, setStep] = useState('upload'); // upload | preview | result
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [ignoredColumns, setIgnoredColumns] = useState([]);
  const [password, setPassword] = useState('');
  const [forceChange, setForceChange] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const reset = () => {
    setStep('upload');
    setFileName('');
    setPreview(null);
    setIgnoredColumns([]);
    setPassword('');
    setForceChange(true);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    try {
      const parsed = await readImportFile(file);

      if (parsed.headerError) {
        toast.error(parsed.headerError);
        return;
      }
      if (parsed.rows.length === 0) {
        toast.error('Tidak ada baris data di file ini');
        return;
      }

      const res = await apiRequest('/api/admin/mahasiswa/import/preview', {
        method: 'POST',
        body: JSON.stringify({ rows: parsed.rows }),
      });

      if (!res.ok) {
        toast.error(res.error || 'Gagal memeriksa file');
        return;
      }

      setFileName(file.name);
      setIgnoredColumns(parsed.ignoredColumns || []);
      setPreview(res.data);
      setStep('preview');
    } catch {
      toast.error('Berkas tidak bisa dibaca. Gunakan file .xlsx hasil template.');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    const rows = (preview?.rows || []).filter((row) => row.status === 'ok');
    if (rows.length === 0) {
      toast.error('Tidak ada baris yang siap diimpor');
      return;
    }
    const batchCheck = checkPassword(password);
    if (!batchCheck.ok) {
      toast.error(batchCheck.message);
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/api/admin/mahasiswa/import', {
        method: 'POST',
        body: JSON.stringify({ rows, password, force_change_password: forceChange }),
      });

      if (!res.ok) {
        toast.error(res.error || 'Impor gagal');
        return;
      }

      setResult(res.data);
      setStep('result');
      onImported?.();
    } catch {
      toast.error('Kesalahan jaringan');
    } finally {
      setBusy(false);
    }
  };

  const summary = preview?.summary;
  const rows = preview?.rows || [];
  const passwordCheck = checkPassword(password);
  const readyRows = rows.filter((row) => row.status === 'ok');
  const problemRows = rows.filter((row) => row.status !== 'ok');

  return (
    <DashboardDialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) reset();
        onOpenChange(next);
      }}
      title="Impor Mahasiswa dari Excel"
      description="Unggah berkas .xlsx atau .csv, periksa pratinjau, lalu simpan."
      className="max-w-3xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-strong)]">Template Excel</p>
          <p className="text-xs text-[var(--text-muted)]">
            Kolom: npm, nama, email, angkatan, jalur, no_wa. Jalur diisi regular atau rpl.
            Berkas berisi lembar data dan lembar petunjuk.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => downloadTemplateXlsx()}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Unduh Template</span>
        </Button>
      </div>

      {step === 'upload' && (
        <div className="space-y-3 pt-4">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            onChange={handleFile}
            className="hidden"
            id="berkas-mahasiswa-input"
          />
          <label
            htmlFor="berkas-mahasiswa-input"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-sunken)] px-4 py-8 text-center transition-colors hover:border-[var(--accent)]"
          >
            <FileUp className="h-5 w-5 text-[var(--text-muted)]" aria-hidden="true" />
            <span className="text-sm font-medium text-[var(--text-strong)]">
              {busy ? 'Memeriksa file...' : 'Pilih berkas Excel atau CSV'}
            </span>
            <span className="text-xs text-[var(--text-muted)]">Maksimal 500 baris per impor</span>
          </label>
        </div>
      )}

      {step === 'preview' && summary && (
        <div className="space-y-3 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="neutral" label={`${fileName || 'berkas.xlsx'} · ${summary.total} baris`} />
            <StatusBadge status="active" label={`${summary.ready} siap`} />
            {summary.rejected > 0 && <StatusBadge status="warning" label={`${summary.rejected} bermasalah`} />}
            {summary.truncated && <StatusBadge status="inactive" label="Dipangkas ke 500 baris" />}
          </div>

          {ignoredColumns.length > 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              Kolom diabaikan: {ignoredColumns.join(', ')}
            </p>
          )}

          <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--line)]">
            <table className="w-full text-sm">
              <caption className="sr-only">Hasil pratinjau impor mahasiswa</caption>
              <thead className="sticky top-0 bg-[var(--surface-sunken)] text-left text-xs text-[var(--text-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Baris</th>
                  <th scope="col" className="px-3 py-2 font-medium">NPM</th>
                  <th scope="col" className="px-3 py-2 font-medium">Nama</th>
                  <th scope="col" className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row.line}-${row.npm}`} className="border-t border-[var(--line)]">
                    <td className="px-3 py-2 font-mono tabular-nums text-[var(--text-muted)]">{row.line}</td>
                    <td className="px-3 py-2 font-mono tabular-nums text-[var(--text-strong)]">{row.npm || '-'}</td>
                    <td className="px-3 py-2 min-w-0 break-words text-[var(--text-body)]">
                      {row.nama || '-'}
                      <span className="block text-xs text-[var(--text-muted)]">{row.message}</span>
                    </td>
                    <td className="px-3 py-2"><StatusChip status={row.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {problemRows.length > 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              {problemRows.length} baris tidak akan diimpor. Perbaiki file lalu unggah ulang, atau lanjutkan
              dan impor hanya baris yang siap.
            </p>
          )}

          <Field
            label="Password Awal untuk Batch Ini"
            required
            hint="Minimal 8 karakter, dipakai semua mahasiswa pada impor ini."
            error={password && !passwordCheck.ok ? passwordCheck.message : undefined}
          >
            {(a11y) => (
              <div className="space-y-2">
                <Input
                  {...a11y}
                  type="text"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Password awal batch"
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
            />
            <span className="text-sm text-[var(--text-strong)]">
              Wajib ganti password saat login pertama
            </span>
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={reset} disabled={busy}>
              Ganti file
            </Button>
            <Button type="button" onClick={handleImport} disabled={busy || readyRows.length === 0}>
              {busy ? 'Mengimpor...' : `Impor ${readyRows.length} mahasiswa`}
            </Button>
          </div>
        </div>
      )}

      {step === 'result' && result && (
        <div className="space-y-3 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="active" label={`${result.created} akun dibuat`} />
            {result.skipped > 0 && <StatusBadge status="warning" label={`${result.skipped} dilewati`} />}
            {result.failed?.length > 0 && <StatusBadge status="inactive" label={`${result.failed.length} gagal`} />}
          </div>
          <p className="text-sm text-[var(--text-body)]">
            Sampaikan password awal ke mahasiswa lewat jalur resmi. Mereka wajib menggantinya saat login
            pertama.
          </p>
          {result.failed?.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] p-3 text-xs text-[var(--text-body)]">
              {result.failed.map((item) => (
                <li key={`${item.line}-${item.npm}`}>
                  Baris {item.line} · {item.npm} — {item.message}
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={reset}>
              Impor lagi
            </Button>
            <Button
              type="button"
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
            >
              Selesai
            </Button>
          </div>
        </div>
      )}
    </DashboardDialog>
  );
}
