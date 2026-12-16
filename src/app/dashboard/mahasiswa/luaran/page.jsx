'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileUp, Link2, ListChecks, Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState } from '@/components/shared/empty-state';
import { apiRequest } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';
import { toast } from '@/lib/alert';
import BerkasSidang from './berkas-sidang';

const LABEL_JENIS = {
  file: 'Berkas',
  video: 'Video',
  link: 'Tautan',
  teks: 'Teks',
  konfirmasi: 'Konfirmasi',
};

const LABEL_STATUS = {
  submitted: { status: 'pending', label: 'Menunggu review' },
  approved: { status: 'approved', label: 'Disetujui' },
  rejected: { status: 'rejected', label: 'Ditolak' },
};

function formatTanggal(value) {
  if (!value) return null;
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return null;
  return tanggal.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function SatuLuaran({ item, proyek, adaKelompok, onKirim }) {
  const [teks, setTeks] = useState(item.teks || '');
  const [berkas, setBerkas] = useState(null);
  const [mengirim, setMengirim] = useState(false);

  const status = item.submission_status ? LABEL_STATUS[item.submission_status] : null;
  const butuhBerkas = item.jenis === 'file' || item.jenis === 'video';
  const tenggat = formatTanggal(item.tenggat);

  const kirim = async () => {
    setMengirim(true);
    const hasil = await onKirim(item, {
      berkas,
      teks: butuhBerkas ? null : teks.trim(),
      berlakuKelompok: proyek && adaKelompok,
    });
    setMengirim(false);
    if (hasil) setBerkas(null);
  };

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--text-strong)]">
            <span>{item.nama}</span>
            {item.wajib && <StatusBadge status="warning" label="Wajib" />}
            {status && <StatusBadge status={status.status} label={status.label} />}
          </p>
          {item.deskripsi && <p className="mt-1 text-sm text-[var(--text-muted)]">{item.deskripsi}</p>}
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Jenis: {LABEL_JENIS[item.jenis] || item.jenis}
            {tenggat ? ` · Tenggat ${tenggat}` : ''}
          </p>
        </div>
        {item.submission_status === 'approved' && (
          <CheckCircle2 className="h-5 w-5 text-[hsl(var(--ctp-green))]" aria-label="Sudah disetujui" />
        )}
      </div>

      {item.review_note && (
        <p className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] p-3 text-xs text-[var(--text-body)]">
          <span className="font-medium text-[var(--text-strong)]">Catatan pembimbing: </span>
          {item.review_note}
        </p>
      )}

      {item.file_url && (
        <p className="mt-3 text-xs">
          <a href={item.file_url} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">
            Lihat berkas yang sudah dikirim
          </a>
        </p>
      )}

      {!butuhBerkas && item.teks && (
        <p className="mt-3 break-words rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] p-3 text-xs text-[var(--text-body)]">
          {item.teks}
        </p>
      )}

      <div className="mt-3 space-y-3">
        {butuhBerkas ? (
          <div>
            <label className="text-xs text-[var(--text-muted)]" htmlFor={`berkas-${item.id}`}>
              {item.jenis === 'video' ? 'Unggah video MP4 (maks 10 MB)' : 'Unggah berkas (maks 10 MB)'}
            </label>
            <Input
              id={`berkas-${item.id}`}
              data-testid={`luaran-berkas-${item.id}`}
              type="file"
              accept={
                item.jenis === 'video'
                  ? '.mp4,video/mp4'
                  : '.pdf,.docx,.xlsx,.pptx,.zip,.jpg,.jpeg,.png'
              }
              onChange={(e) => setBerkas(e.target.files?.[0] || null)}
              className="mt-1"
            />
          </div>
        ) : (
          <div>
            <label className="text-xs text-[var(--text-muted)]" htmlFor={`teks-${item.id}`}>
              {item.jenis === 'link'
                ? 'Tautan (URL)'
                : item.jenis === 'teks'
                  ? 'Isi teks'
                  : 'Catatan (opsional)'}
            </label>
            <Input
              id={`teks-${item.id}`}
              data-testid={`luaran-teks-${item.id}`}
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              placeholder={item.jenis === 'link' ? 'https://...' : 'Tulis di sini'}
              className="mt-1"
            />
          </div>
        )}

        {proyek && (
          <p className="text-xs text-[var(--text-muted)]">
            {adaKelompok ? 'Luaran ini dikirim untuk seluruh anggota kelompok.' : 'Buat atau gabung kelompok untuk mengirim luaran.'}
          </p>
        )}

        <Button
          type="button"
          onClick={kirim}
          disabled={mengirim || (proyek && !adaKelompok)}
          data-testid={`luaran-kirim-${item.id}`}
        >
          {butuhBerkas ? <FileUp className="h-4 w-4" /> : item.jenis === 'link' ? <Link2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          <span>{item.submission_status ? 'Kirim ulang' : 'Kirim luaran'}</span>
        </Button>
      </div>
    </div>
  );
}

export default function LuaranMahasiswaPage() {
  const [memuat, setMemuat] = useState(true);
  const [data, setData] = useState({ enrollment: null, jadwal: null, daftar: [], laporanDariLuaran: null });

  const judul = TITLE_MAP.luaran || 'Luaran Proyek';

  const muat = useCallback(async () => {
    const res = await apiRequest('/api/mahasiswa/luaran', { skipCache: true });
    if (!res.ok) {
      toast.error(res.error || 'Gagal memuat luaran');
      setMemuat(false);
      return;
    }
    setData({
      enrollment: res.data?.enrollment || null,
      jadwal: res.data?.jadwal || null,
      daftar: Array.isArray(res.data?.daftar) ? res.data.daftar : [],
      laporanDariLuaran: res.data?.laporan_dari_luaran === true,
    });
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const kirim = async (item, { berkas, teks, berlakuKelompok }) => {
    let res;
    if (berkas) {
      const formData = new FormData();
      formData.append('file', berkas);
      formData.append('berlaku_kelompok', berlakuKelompok ? 'true' : 'false');
      res = await apiRequest(`/api/mahasiswa/luaran/${item.id}/submit`, { method: 'POST', body: formData });
    } else {
      res = await apiRequest(`/api/mahasiswa/luaran/${item.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ teks, berlaku_kelompok: berlakuKelompok }),
      });
    }

    if (!res.ok) {
      toast.error(res.error || 'Gagal mengirim luaran');
      return false;
    }

    toast.success(res.data?.message || 'Luaran berhasil dikirim');
    muat();
    return true;
  };

  const ringkasan = useMemo(() => {
    const wajib = data.daftar.filter((l) => l.wajib);
    const disetujui = wajib.filter((l) => l.submission_status === 'approved').length;
    return { totalWajib: wajib.length, disetujui };
  }, [data.daftar]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={judul}
        subtitle="Kirim laporan sidang dan luaran periode Anda dari halaman ini. Dosen pembimbing meninjau luaran wajib sebelum sidang dapat dijadwalkan."
      />

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <ListChecks className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>{data.jadwal?.nama || 'Periode proyek'}</span>
          </CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            {data.jadwal
              ? `Semester ${data.jadwal.semester} · Luaran wajib disetujui ${ringkasan.disetujui} dari ${ringkasan.totalWajib}`
              : 'Anda belum terdaftar pada periode proyek.'}
          </CardDescription>
        </CardHeader>
      </Card>

      {memuat ? (
        <LoadingState />
      ) : data.daftar.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Belum ada luaran untuk Anda"
          description="Luaran akan muncul setelah koordinator menetapkannya pada periode proyek Anda."
        />
      ) : (
        <div className="space-y-3">
          {data.daftar.map((item) => (
            <SatuLuaran
              key={item.id}
              item={item}
              proyek={String(data.enrollment?.track || '').startsWith('proyek')}
              adaKelompok={Boolean(data.enrollment?.kelompok_id)}
              onKirim={kirim}
            />
          ))}
        </div>
      )}

      {!memuat && data.laporanDariLuaran !== null && (
        <BerkasSidang arsipSaja={data.laporanDariLuaran} />
      )}
    </div>
  );
}
