'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, ChevronDown, ClipboardCheck, ExternalLink, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { BulkReviewControls, useBulkReview } from '@/components/shared/bulk-review';
import { EmptyState } from '@/components/shared/empty-state';
import { apiRequest } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';
import { toast } from '@/lib/alert';

const LABEL_STATUS = {
  submitted: { status: 'pending', label: 'Menunggu review' },
  approved: { status: 'approved', label: 'Disetujui' },
  rejected: { status: 'rejected', label: 'Ditolak' },
};

const LABEL_JENIS = {
  file: 'Berkas',
  video: 'Video',
  link: 'Tautan',
  teks: 'Teks',
  konfirmasi: 'Konfirmasi',
};

function reviewLuaran(id, status, note) {
  return apiRequest(`/api/dosen/luaran/submission/${id}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ status, review_note: note || null }),
  });
}

function formatWaktu(value) {
  if (!value) return '-';
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return '-';
  return tanggal.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function kelompokkanLuaran(daftar) {
  const groups = new Map();

  for (const item of daftar) {
    const proyek = item.track?.startsWith('proyek');
    const kelompok = proyek && item.kelompok_id;
    const key = JSON.stringify([
      item.jadwal_id, item.track, kelompok ? 'kelompok' : 'mahasiswa',
      kelompok || item.mahasiswa_id || item.enrollment_id || item.id,
    ]);

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        nama: kelompok ? item.kelompok_nama || 'Kelompok proyek' : item.mahasiswa_nama || 'Mahasiswa',
        identitas: kelompok ? null : [item.npm, proyek ? 'Kelompok belum tercatat' : null].filter(Boolean).join(' · '),
        anggota: kelompok ? new Set() : null,
        items: [],
      });
    }

    const group = groups.get(key);
    group.items.push(item);
    for (const nama of item.anggota_nama || [item.mahasiswa_nama]) {
      if (nama) group.anggota?.add(nama);
    }
  }

  return [...groups.values()];
}

function DetailLuaran({ item, pilihan, catatan, ubahCatatan, putuskan, disabled }) {
  const status = LABEL_STATUS[item.status] || { status: 'neutral', label: item.status };

  return (
    <li className="flex min-w-0 flex-col gap-3 p-3 sm:flex-row sm:justify-between sm:p-4">
      <div className="flex min-w-0 items-start gap-2.5">
        {pilihan && (
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0"
            {...pilihan}
            disabled={disabled}
            aria-label={`Pilih luaran ${item.luaran_nama} dari ${item.mahasiswa_nama}`}
          />
        )}
        <div className="min-w-0 space-y-1 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium text-[var(--text-strong)]">{item.luaran_nama}</h3>
            <StatusBadge status={status.status} label={status.label} />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {LABEL_JENIS[item.jenis] || item.jenis}
            {item.wajib ? ' · Wajib' : ''}
            {item.berlaku_kelompok ? ' · Untuk kelompok' : ''}
          </p>
          {item.file_url ? (
            <a href={item.file_url} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-[var(--accent)] underline"
              aria-label={`Buka berkas ${item.luaran_nama}`}>
              Buka berkas <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : item.teks && <p className="whitespace-pre-wrap text-sm">{item.teks}</p>}
          <p className="text-xs text-[var(--text-muted)]">Dikirim {formatWaktu(item.updated_at)}</p>
          {item.catatan_mahasiswa && (
            <p className="text-xs text-[var(--text-muted)]">Catatan mahasiswa: {item.catatan_mahasiswa}</p>
          )}
          {item.reviewed_at && (
            <p className="text-xs text-[var(--text-muted)]">Ditinjau {formatWaktu(item.reviewed_at)}</p>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:w-52 sm:shrink-0">
        <Input value={catatan} onChange={(event) => ubahCatatan(event.target.value)}
          placeholder="Catatan (opsional)" aria-label={`Catatan untuk ${item.luaran_nama}`} className="h-9" />
        <div className="flex flex-wrap gap-1.5 sm:justify-end">
          <Button type="button" size="sm" disabled={disabled || item.status === 'approved'} onClick={() => putuskan('approved')}>
            <CheckCircle2 className="size-4" /> Setujui
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={disabled || item.status === 'rejected'} onClick={() => putuskan('rejected')}>
            <XCircle className="size-4" /> Tolak
          </Button>
        </div>
      </div>
    </li>
  );
}

export default function LuaranDosenPage() {
  const [memuat, setMemuat] = useState(true);
  const [daftar, setDaftar] = useState([]);
  const [ringkasan, setRingkasan] = useState({ total: 0, menunggu: 0 });
  const [catatan, setCatatan] = useState({});
  const [memproses, setMemproses] = useState(null);
  const [saring, setSaring] = useState('submitted');

  const judul = TITLE_MAP['luaran-approve'] || 'Persetujuan Luaran';
  const route = usePathname();

  const muat = useCallback(async () => {
    const res = await apiRequest('/api/dosen/luaran', { skipCache: true });
    if (!res.ok) {
      toast.error(res.error || 'Gagal memuat pengumpulan luaran');
      setMemuat(false);
      return;
    }
    setDaftar(Array.isArray(res.data?.daftar) ? res.data.daftar : []);
    setRingkasan({
      total: Number(res.data?.ringkasan?.total) || 0,
      menunggu: Number(res.data?.ringkasan?.menunggu) || 0,
    });
    setMemuat(false);
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const putuskan = async (item, status) => {
    setMemproses(item.id);
    const res = await reviewLuaran(item.id, status, (catatan[item.id] ?? item.review_note ?? '').trim());
    setMemproses(null);

    if (!res.ok) {
      toast.error(res.error || 'Gagal menyimpan keputusan');
      return;
    }

    toast.success(res.data?.message || (status === 'approved' ? 'Luaran disetujui' : 'Luaran ditolak'));
    muat();
  };

  const groups = useMemo(() => kelompokkanLuaran(daftar), [daftar]);
  const tersaring = groups.filter((group) => saring === 'semua' || group.items.some((item) => item.status === saring));
  const bisaPilih = saring === 'submitted' || saring === 'semua';
  const reviewable = bisaPilih
    ? daftar.filter((item) => item.status === 'submitted').map(({ id }) => ({ key: id, target: id }))
    : [];
  const bulk = useBulkReview(reviewable, reviewLuaran, muat);
  const sedangMemproses = bulk.busy || memproses !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={judul}
        subtitle="Tinjau laporan dan luaran lain yang dikirim mahasiswa bimbingan Anda. Setujui seluruh luaran wajib sebelum penjadwalan sidang."
        actions={
          <Button variant="outline" asChild>
            <Link href={route.replace(/luaran-approve\/?$/, 'laporan-approve')}>Laporan Sidang Lama</Link>
          </Button>
        }
      />

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="text-base text-[var(--text-strong)]">Ringkasan</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            {ringkasan.menunggu > 0
              ? `${ringkasan.menunggu} pengumpulan menunggu keputusan Anda.`
              : 'Tidak ada pengumpulan yang menunggu keputusan.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
            { id: 'submitted', label: `Menunggu (${ringkasan.menunggu})` },
            { id: 'approved', label: 'Disetujui' },
            { id: 'rejected', label: 'Ditolak' },
            { id: 'semua', label: `Semua (${ringkasan.total})` },
          ].map((opsi) => (
            <Button
              key={opsi.id}
              type="button"
              size="sm"
              variant={saring === opsi.id ? 'default' : 'outline'}
              disabled={bulk.busy || memproses !== null}
              aria-pressed={saring === opsi.id}
              onClick={() => {
                if (saring !== opsi.id) bulk.clear();
                setSaring(opsi.id);
              }}
            >
              {opsi.label}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--text-strong)]">
            <ClipboardCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Pengumpulan luaran</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!memuat && (
            <BulkReviewControls bulk={bulk} total={reviewable.length} label="pengumpulan luaran"
              disabled={memproses !== null}
              emptyMessage="Aksi massal tersedia pada pengumpulan luaran yang menunggu review." />
          )}
          {memuat ? (
            <LoadingState />
          ) : tersaring.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Belum ada pengumpulan pada filter ini"
              description="Pengumpulan dari mahasiswa bimbingan Anda akan tampil di sini."
            />
          ) : (
            <ul className="space-y-3">
              {tersaring.map((group) => {
                const statusCounts = Object.entries(LABEL_STATUS)
                  .map(([status, { label }]) => {
                    const count = group.items.filter((item) => item.status === status).length;
                    return count ? `${count} ${label.toLowerCase()}` : null;
                  })
                  .filter(Boolean);
                const identitas = group.anggota ? [...group.anggota].join(', ') : group.identitas;

                return (
                  <li key={group.key}>
                    <details className="group rounded-lg border border-[var(--line)] bg-[var(--surface-raised)]">
                      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg p-3 hover:bg-[var(--surface-sunken)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] [&::-webkit-details-marker]:hidden sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)_auto] sm:p-4">
                        <span className="min-w-0 wrap-anywhere">
                          <span className="block text-sm font-medium text-[var(--text-strong)]">{group.nama}</span>
                          {identitas && <span className="block text-xs text-[var(--text-muted)]">{identitas}</span>}
                        </span>
                        <span className="col-span-2 row-start-2 text-xs text-[var(--text-muted)] sm:col-span-1 sm:row-start-auto sm:text-right">
                          <span className="block font-medium text-[var(--text-strong)]">{group.items.length} luaran</span>
                          {statusCounts.join(' · ')}
                        </span>
                        <span className="col-start-2 row-start-1 flex items-center gap-1 text-xs font-medium text-[var(--accent)] sm:col-start-3">
                          <span className="group-open:hidden">Lihat detail</span>
                          <span className="hidden group-open:inline">Tutup detail</span>
                          <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
                        </span>
                      </summary>
                      <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                        {group.items.map((item) => (
                          <DetailLuaran
                            key={item.id}
                            item={item}
                            pilihan={bisaPilih && item.status === 'submitted' ? bulk.checkbox(item.id) : null}
                            catatan={catatan[item.id] ?? item.review_note ?? ''}
                            ubahCatatan={(value) => setCatatan((prev) => ({ ...prev, [item.id]: value }))}
                            putuskan={(status) => putuskan(item, status)}
                            disabled={sedangMemproses}
                          />
                        ))}
                      </ul>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
