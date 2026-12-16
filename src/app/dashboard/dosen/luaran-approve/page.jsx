'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, ClipboardCheck, ExternalLink, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
    const res = await reviewLuaran(item.id, status, (catatan[item.id] || '').trim());
    setMemproses(null);

    if (!res.ok) {
      toast.error(res.error || 'Gagal menyimpan keputusan');
      return;
    }

    toast.success(res.data?.message || (status === 'approved' ? 'Luaran disetujui' : 'Luaran ditolak'));
    muat();
  };

  const tersaring = useMemo(
    () => (saring === 'semua' ? daftar : daftar.filter((item) => item.status === saring)),
    [daftar, saring]
  );

  const reviewable = tersaring.filter((item) => item.status === 'submitted')
    .map(({ id }) => ({ key: id, target: id }));
  const bulk = useBulkReview(reviewable, reviewLuaran, muat);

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
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {reviewable.length > 0 && <TableHead className="w-12">Pilih</TableHead>}
                    <TableHead>Mahasiswa</TableHead>
                    <TableHead>Luaran</TableHead>
                    <TableHead>Isi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Keputusan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tersaring.map((item) => {
                    const status = LABEL_STATUS[item.status] || { status: 'neutral', label: item.status };
                    return (
                      <TableRow key={item.id}>
                        {reviewable.length > 0 && (
                          <TableCell>
                            {item.status === 'submitted' && (
                              <input type="checkbox" className="size-4" {...bulk.checkbox(item.id)}
                                disabled={bulk.busy || memproses !== null}
                                aria-label={`Pilih luaran ${item.luaran_nama} dari ${item.mahasiswa_nama}`} />
                            )}
                          </TableCell>
                        )}
                        <TableCell className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-strong)]">
                            {item.kelompok_nama || (item.track?.startsWith('proyek') ? 'Kelompok proyek belum tercatat' : item.mahasiswa_nama)}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {item.kelompok_nama || item.track?.startsWith('proyek')
                              ? (item.anggota_nama || [item.mahasiswa_nama]).filter(Boolean).join(', ')
                              : item.npm}
                          </p>
                        </TableCell>
                        <TableCell className="min-w-0">
                          <p className="text-sm text-[var(--text-strong)]">{item.luaran_nama}</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {LABEL_JENIS[item.jenis] || item.jenis}
                            {item.wajib ? ' · Wajib' : ''}
                            {item.berlaku_kelompok ? ' · Untuk kelompok' : ''}
                          </p>
                        </TableCell>
                        <TableCell className="min-w-0 max-w-[16rem]">
                          {item.file_url ? (
                            <a
                              href={item.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[var(--accent)] underline"
                            >
                              <span>Buka berkas</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : item.teks ? (
                            <p className="break-words text-xs text-[var(--text-body)]">{item.teks}</p>
                          ) : (
                            <p className="text-xs text-[var(--text-muted)]">-</p>
                          )}
                          <p className="mt-1 text-xs text-[var(--text-muted)]">Dikirim {formatWaktu(item.updated_at)}</p>
                          {item.catatan_mahasiswa && (
                            <p className="mt-1 text-xs text-[var(--text-muted)]">Catatan: {item.catatan_mahasiswa}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={status.status} label={status.label} />
                          {item.status === 'approved' && (
                            <p className="mt-1 text-xs text-[var(--text-muted)]">{formatWaktu(item.reviewed_at)}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col items-end gap-2">
                            <Input
                              value={catatan[item.id] ?? item.review_note ?? ''}
                              onChange={(e) => setCatatan((prev) => ({ ...prev, [item.id]: e.target.value }))}
                              placeholder="Catatan (opsional)"
                              aria-label={`Catatan untuk ${item.luaran_nama}`}
                              className="h-9 w-48"
                            />
                            <div className="flex gap-1">
                              <Button
                                type="button"
                                size="sm"
                                disabled={bulk.busy || memproses !== null || item.status === 'approved'}
                                onClick={() => putuskan(item, 'approved')}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Setujui</span>
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={bulk.busy || memproses !== null || item.status === 'rejected'}
                                onClick={() => putuskan(item, 'rejected')}
                              >
                                <XCircle className="h-4 w-4" />
                                <span>Tolak</span>
                              </Button>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
