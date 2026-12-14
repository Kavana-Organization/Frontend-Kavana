'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  MessageSquare,
  QrCode,
  ShieldX,
  XCircle,
} from 'lucide-react';
import { toast } from '@/lib/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/ui/field';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingState } from '@/components/shared/loading-state';
import { EmptyState, ErrorState } from '@/components/shared/empty-state';
import { formatAcademicDate } from '@/lib/status-tone';
import { useAuthStore } from '@/store/auth-store';
import { dosenAPI } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';
import { BulkReviewControls, useBulkReview } from '@/components/shared/bulk-review';

const STATUS_LABEL = {
  approved: 'ACC',
  pending: 'Menunggu',
  waiting: 'Menunggu',
  rejected: 'Ditolak',
  needs_revision: 'Perlu Revisi',
};

const FILTER_LABEL = {
  all: 'Semua',
  waiting: 'Menunggu',
  approved: 'ACC',
  rejected: 'Ditolak',
  needs_revision: 'Perlu Revisi',
};

const REVIEWABLE_STATUSES = new Set(['pending', 'waiting']);
const FILTER_OPTIONS = ['all', 'waiting', 'needs_revision', 'approved', 'rejected'];

const REVIEW_ACTIONS = {
  approved: { title: 'Setujui bimbingan?', label: 'Setujui', field: 'Catatan pembimbing (opsional)' },
  needs_revision: { title: 'Minta revisi bimbingan?', label: 'Minta Revisi', field: 'Arahan revisi' },
  rejected: { title: 'Tolak bimbingan?', label: 'Tolak', field: 'Alasan penolakan' },
};

function normalizeStatus(value) {
  return String(value || '').toLowerCase();
}

function isReviewableStatus(value) {
  return REVIEWABLE_STATUSES.has(normalizeStatus(value));
}

function pickDisplayStatus(currentStatus, incomingStatus) {
  const current = normalizeStatus(currentStatus);
  const incoming = normalizeStatus(incomingStatus);

  if (current === 'needs_revision' || incoming === 'needs_revision') return 'needs_revision';
  if (isReviewableStatus(incoming)) return incoming;
  if (isReviewableStatus(current)) return current;
  if (current === 'approved' && incoming === 'rejected') return incoming;
  if (!current && incoming) return incoming;
  return current;
}

function aggregateBimbinganForDisplay(list) {
  const map = new Map();

  (Array.isArray(list) ? list : []).forEach((item) => {
    const status = normalizeStatus(item?.status);
    const isProyek = String(item?.track || '').includes('proyek');
    const hasKelompok = !!item?.kelompok_id;

    if (!isProyek || !hasKelompok) {
      const key = `mhs:${item.id}`;
      map.set(key, {
        ...item,
        display_key: key,
        display_name: isProyek ? 'Kelompok proyek belum tercatat' : (item.mahasiswa_nama || '-'),
        display_sub: isProyek ? (item.mahasiswa_nama || '-') : (item.npm || '-'),
        ids: [item.id],
        status,
        is_group: false,
      });
      return;
    }

    const tanggalKey = String(item?.tanggal || '').slice(0, 10);
    const key = `grp:${item.kelompok_id}:${item.jadwal_id ?? ''}:${item.minggu_ke}:${tanggalKey}:${item.topik || ''}`;
    const current = map.get(key);

    if (!current) {
      map.set(key, {
        ...item,
        display_key: key,
        display_name: item.kelompok_nama || `Kelompok ${item.kelompok_id}`,
        display_sub: item.mahasiswa_nama || '-',
        anggota_nama: [item.mahasiswa_nama].filter(Boolean),
        ids: [item.id],
        status,
        is_group: true,
      });
      return;
    }

    current.ids.push(item.id);
    if (item.mahasiswa_nama && !current.anggota_nama.includes(item.mahasiswa_nama)) {
      current.anggota_nama.push(item.mahasiswa_nama);
      current.display_sub = current.anggota_nama.join(', ');
    }
    current.status = pickDisplayStatus(current.status, status);
  });

  return Array.from(map.values()).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export default function BimbinganApprovePage() {
  const router = useRouter();
  const pathname = usePathname();
  const { role } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('all');
  const [detailRow, setDetailRow] = useState(null);
  const [actionModal, setActionModal] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [qrModal, setQrModal] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  const pageTitle = useMemo(() => {
    const segments = String(pathname || '').split('/').filter(Boolean);
    const segment = segments[segments.length - 1];
    return TITLE_MAP[segment] || TITLE_MAP['bimbingan-approve'] || 'Approve Bimbingan';
  }, [pathname]);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await dosenAPI.getBimbinganList();
      if (res.ok) {
        setList(Array.isArray(res.data) ? res.data : []);
      } else {
        setLoadError(res.error || 'Gagal memuat daftar bimbingan.');
      }
    } catch (err) {
      console.error(err);
      setLoadError('Gagal memuat daftar bimbingan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role && !['dosen', 'penguji', 'koordinator', 'kaprodi'].includes(role)) {
      router.replace(`/dashboard/${role}`);
      return;
    }
    loadData();
  }, [loadData, role, router]);

  const openReview = (row, status) => {
    setCatatan('');
    setActionModal({ id: row.id, status });
  };

  const handleAction = async () => {
    if (!actionModal || reviewing || bulk.busy) return;
    const { id, status } = actionModal;
    const note = catatan.trim();
    if (status !== 'approved' && !note) return;
    setReviewing(true);
    try {
      const res = await dosenAPI.approveBimbingan(id, status, note);
      if (!res.ok) {
        toast.error(res.error || 'Gagal menyimpan review');
        return;
      }
      toast.success(status === 'needs_revision' ? 'Permintaan revisi dikirim.' : `Bimbingan ${status === 'approved' ? 'disetujui' : 'ditolak'}.`);
      setActionModal(null);
      setDetailRow(null);
      setCatatan('');
      await loadData();
    } finally {
      setReviewing(false);
    }
  };

  const openQrModal = async (bimbinganId) => {
    if (!bimbinganId) return;
    setQrLoading(true);
    setQrModal({ bimbingan_id: bimbinganId });
    try {
      const res = await dosenAPI.getBimbinganSignature(bimbinganId);
      if (res.ok) {
        setQrModal({ bimbingan_id: bimbinganId, ...res.data });
      } else {
        toast.error(res.error || 'Tanda tangan belum tersedia');
        setQrModal(null);
      }
    } catch {
      toast.error('Kesalahan jaringan');
      setQrModal(null);
    } finally {
      setQrLoading(false);
    }
  };

  const handleCopyVerifyUrl = async (url) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('URL verifikasi disalin');
    } catch {
      toast.error('Gagal menyalin URL');
    }
  };

  const displayList = useMemo(() => aggregateBimbinganForDisplay(list), [list]);

  const filtered = displayList.filter((b) => {
    if (filter === 'all') return true;
    const status = normalizeStatus(b.status);
    if (filter === 'waiting') return isReviewableStatus(status);
    return status === filter;
  });

  const reviewable = filtered.filter((b) => isReviewableStatus(b.status))
    .map((b) => ({ key: b.display_key, target: b.id }));
  const bulk = useBulkReview(reviewable, dosenAPI.approveBimbingan, loadData);
  const waitingCount = displayList.filter((b) => isReviewableStatus(b.status)).length;
  const reviewAction = REVIEW_ACTIONS[actionModal?.status];
  const approvedCount = displayList.filter((b) => normalizeStatus(b.status) === 'approved').length;

  if (loading) {
    return <LoadingState variant="table" label="Memuat daftar bimbingan" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        subtitle="Tinjau catatan sesi bimbingan mahasiswa, setujui atau minta revisi, dan akses QR verifikasi."
      />

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x border border-[var(--line)] rounded-xl bg-[var(--surface-raised)]">
        <div className="p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Total</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text-strong)] font-mono tabular-nums">
            {displayList.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Menunggu review</p>
          <p className="mt-1 text-2xl font-semibold text-[hsl(var(--ctp-peach))] font-mono tabular-nums">
            {waitingCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">ACC</p>
          <p className="mt-1 text-2xl font-semibold text-[hsl(var(--ctp-green))] font-mono tabular-nums">
            {approvedCount}
          </p>
        </div>
      </div>

      {loadError ? (
        <ErrorState
          title="Gagal memuat daftar bimbingan"
          description={loadError}
          onRetry={loadData}
        />
      ) : null}

      <Card variant="muted">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
            <MessageSquare className="h-4 w-4 shrink-0" />
            <span>Daftar Bimbingan</span>
          </CardTitle>
          <div role="group" aria-label="Filter status bimbingan" className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((f) => (
              <Button
                key={f}
                type="button"
                size="sm"
                variant={filter === f ? 'default' : 'outline'}
                aria-pressed={filter === f}
                disabled={bulk.busy || reviewing}
                onClick={() => {
                  if (filter !== f) bulk.clear();
                  setFilter(f);
                }}
              >
                {FILTER_LABEL[f] || f}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <BulkReviewControls
            bulk={bulk}
            disabled={reviewing}
            total={reviewable.length}
            label="sesi bimbingan"
            emptyMessage={waitingCount
              ? 'Pilih filter sesi yang menunggu persetujuan untuk menggunakan aksi massal.'
              : 'Aksi massal tersedia saat ada sesi bimbingan yang menunggu persetujuan.'}
          />
          {filtered.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="Tidak ada data"
              description="Belum ada sesi bimbingan yang cocok dengan filter saat ini."
            />
          ) : (
            <Table stackOnMobile>
              <TableHeader>
                <TableRow>
                  {reviewable.length > 0 && <TableHead className="w-12">Pilih</TableHead>}
                  <TableHead>Mahasiswa / Kelompok</TableHead>
                  <TableHead className="w-[150px]">Sesi</TableHead>
                  <TableHead>Topik</TableHead>
                  <TableHead className="w-[130px]">Status</TableHead>
                  <TableHead className="w-[180px] text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => {
                  const status = normalizeStatus(b.status);
                  const statusLabel = STATUS_LABEL[status] || STATUS_LABEL.waiting;
                  return (
                    <TableRow key={b.display_key}>
                      {reviewable.length > 0 && (
                        <TableCell data-label="Pilih">
                          {isReviewableStatus(status) && (
                            <input type="checkbox" className="size-4" {...bulk.checkbox(b.display_key)}
                              aria-label={`Pilih bimbingan ${b.display_name}, ${b.topik || b.id}`} />
                          )}
                        </TableCell>
                      )}
                      <TableCell data-label="Mahasiswa" className="whitespace-normal break-words">
                        <button
                          type="button"
                          onClick={() => setDetailRow(b)}
                          className="text-left hover:underline focus-visible:outline-none focus-visible:underline min-w-0 py-1 [@media(pointer:coarse)]:min-h-11"
                        >
                          <div className="text-sm font-semibold text-[var(--text-strong)] break-words">
                            {b.display_name || '-'}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] font-mono tabular-nums break-words">
                            {b.display_sub || '-'}
                          </div>
                        </button>
                      </TableCell>
                      <TableCell data-label="Sesi" className="whitespace-normal font-mono text-xs tabular-nums text-[var(--text-body)]">
                        <div>Minggu {b.minggu_ke || '-'}</div>
                        <div className="text-[var(--text-muted)]">{formatAcademicDate(b.tanggal)}</div>
                      </TableCell>
                      <TableCell data-label="Topik" className="whitespace-normal break-words text-sm text-[var(--text-body)] max-w-md">
                        {b.topik || b.kegiatan || '-'}
                      </TableCell>
                      <TableCell data-label="Status">
                        <StatusBadge status={status} label={statusLabel} />
                      </TableCell>
                      <TableCell data-label="Aksi" className="sm:text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="outline"
                                aria-label={`Lihat detail bimbingan ${b.display_name || ''}`}
                                onClick={() => setDetailRow(b)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Lihat detail</TooltipContent>
                          </Tooltip>

                          {isReviewableStatus(status) && (
                            <>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="outline"
                                    aria-label={`Setujui bimbingan ${b.display_name || ''}`}
                                    disabled={bulk.busy || reviewing}
                                    onClick={() => openReview(b, 'approved')}
                                    className="border-[hsl(var(--ctp-green)/0.4)] bg-[hsl(var(--ctp-green)/0.12)] text-[hsl(var(--ctp-green))] hover:bg-[hsl(var(--ctp-green)/0.20)]"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Setujui bimbingan</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="outline"
                                    aria-label={`Tolak bimbingan ${b.display_name || ''}`}
                                    disabled={bulk.busy || reviewing}
                                    onClick={() => openReview(b, 'rejected')}
                                    className="border-[hsl(var(--ctp-red)/0.4)] bg-[hsl(var(--ctp-red)/0.12)] text-[hsl(var(--ctp-red))] hover:bg-[hsl(var(--ctp-red)/0.20)]"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Tolak bimbingan</TooltipContent>
                              </Tooltip>
                            </>
                          )}

                          {isReviewableStatus(status) && (
                            <Button type="button" size="sm" variant="outline" disabled={bulk.busy || reviewing}
                              onClick={() => openReview(b, 'needs_revision')}>
                              Minta Revisi
                            </Button>
                          )}

                          {status === 'approved' ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  aria-label={`Lihat QR tanda tangan ${b.display_name || ''}`}
                                  onClick={() => openQrModal((b.ids && b.ids[0]) || b.id)}
                                  className="border-[hsl(var(--ctp-blue)/0.4)] bg-[hsl(var(--ctp-blue)/0.12)] text-[hsl(var(--ctp-blue))] hover:bg-[hsl(var(--ctp-blue)/0.20)]"
                                >
                                  <QrCode className="h-4 w-4" />
                                  <span className="text-xs font-semibold">QR</span>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Lihat QR tanda tangan</TooltipContent>
                            </Tooltip>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Detail Drawer (Right Sheet) */}
      <Sheet open={!!detailRow} onOpenChange={(open) => { if (!open) setDetailRow(null); }}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          {detailRow ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={normalizeStatus(detailRow.status)}
                    label={STATUS_LABEL[normalizeStatus(detailRow.status)] || STATUS_LABEL.waiting}
                  />
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    Minggu {detailRow.minggu_ke || '-'}
                  </span>
                </div>
                <SheetTitle className="break-words">{detailRow.display_name || '-'}</SheetTitle>
                <SheetDescription className="break-words">
                  {detailRow.display_sub || '-'} · {formatAcademicDate(detailRow.tanggal)}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4 px-4 text-sm">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-sunken)] p-3.5 space-y-2">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-muted)]">Topik / Kegiatan</p>
                    <p className="mt-0.5 text-[var(--text-strong)] break-words">
                      {detailRow.topik || detailRow.kegiatan || '-'}
                    </p>
                  </div>
                  {detailRow.catatan ? (
                    <div className="pt-2 border-t border-[var(--line)]">
                      <p className="text-xs font-medium text-[var(--text-muted)]">Catatan mahasiswa</p>
                      <p className="mt-0.5 text-[var(--text-body)] whitespace-pre-line break-words">
                        {detailRow.catatan}
                      </p>
                    </div>
                  ) : null}
                </div>

                {detailRow.catatan_pembimbing && (
                  <div>
                    <p className="text-xs font-semibold">Catatan pembimbing</p>
                    <p className="whitespace-pre-line break-words">{detailRow.catatan_pembimbing}</p>
                  </div>
                )}
                {detailRow.revisi_file_url && (
                  <div>
                    <p className="text-xs font-semibold">Hasil revisi terakhir</p>
                    <a href={detailRow.revisi_file_url} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">
                      Buka hasil revisi di Google Drive
                    </a>
                    {detailRow.catatan_revisi_mahasiswa && <p className="whitespace-pre-line break-words">{detailRow.catatan_revisi_mahasiswa}</p>}
                  </div>
                )}

                {normalizeStatus(detailRow.status) === 'approved' ? (
                  <div className="rounded-xl border border-[hsl(var(--ctp-blue)/0.35)] bg-[hsl(var(--ctp-blue)/0.08)] p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-strong)]">QR Verifikasi Bimbingan</p>
                      <p className="text-xs text-[var(--text-muted)]">Tanda tangan digital sesi telah diterbitkan.</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openQrModal((detailRow.ids && detailRow.ids[0]) || detailRow.id)}
                    >
                      <QrCode className="h-4 w-4" />
                      <span>Buka QR</span>
                    </Button>
                  </div>
                ) : null}
              </div>

              {isReviewableStatus(detailRow.status) ? (
                <SheetFooter className="border-t border-[var(--line)] sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={bulk.busy || reviewing}
                    onClick={() => openReview(detailRow, 'rejected')}
                    className="border-[hsl(var(--ctp-red)/0.4)] text-[hsl(var(--ctp-red))]"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Tolak</span>
                  </Button>
                  <Button type="button" variant="outline" disabled={bulk.busy || reviewing}
                    onClick={() => openReview(detailRow, 'needs_revision')}>
                    Minta Revisi
                  </Button>
                  <Button
                    type="button"
                    disabled={bulk.busy || reviewing}
                    onClick={() => openReview(detailRow, 'approved')}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Setujui</span>
                  </Button>
                </SheetFooter>
              ) : null}
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <DashboardDialog open={!!reviewAction} title={reviewAction?.title}
        onOpenChange={(open) => { if (!open && !reviewing) setActionModal(null); }}>
        {reviewAction && (
          <>
            <h3 className="text-lg font-semibold mb-3">{reviewAction.title}</h3>
            <Field label={reviewAction.field} required={actionModal.status !== 'approved'}>
              {(a11y) => (
                <Textarea {...a11y} name="catatan" value={catatan} maxLength={1000}
                  onChange={(event) => setCatatan(event.target.value)} rows={3} disabled={reviewing} />
              )}
            </Field>
            <div className="flex justify-end gap-3 mt-4">
              <Button type="button" variant="outline" disabled={reviewing} onClick={() => setActionModal(null)}>Batal</Button>
              <Button type="button" variant={actionModal.status === 'rejected' ? 'destructive' : 'default'}
                disabled={reviewing || (actionModal.status !== 'approved' && !catatan.trim())}
                onClick={handleAction}>
                {reviewing ? 'Menyimpan…' : reviewAction.label}
              </Button>
            </div>
          </>
        )}
      </DashboardDialog>

      {/* QR Signature Dialog */}
      <DashboardDialog
        open={!!qrModal}
        title="Tanda Tangan QR Bimbingan"
        onOpenChange={(open) => { if (!open) setQrModal(null); }}
      >
        <h3 className="text-lg font-semibold text-[var(--text-strong)] mb-3 flex items-center gap-2">
          <QrCode className="h-4 w-4" /> Tanda Tangan QR Bimbingan
        </h3>
        {qrLoading ? (
          <LoadingState variant="form" label="Memuat QR tanda tangan" />
        ) : qrModal?.signature ? (
          <div className="space-y-4">
            {qrModal.signature.status === 'revoked' ? (
              <div className="rounded-xl border border-[hsl(var(--ctp-red)/0.45)] bg-[hsl(var(--ctp-red)/0.10)] px-3 py-2 text-xs text-[hsl(var(--ctp-red))] flex items-center gap-2">
                <ShieldX className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Tanda tangan ini telah dicabut
                  {qrModal.signature.revoked_reason ? ` (${qrModal.signature.revoked_reason})` : ''}.
                </span>
              </div>
            ) : null}

            <div className="flex flex-col items-center gap-2">
              {qrModal.signature.qr_data_url ? (
                <Image
                  src={qrModal.signature.qr_data_url}
                  alt="QR tanda tangan bimbingan"
                  width={176}
                  height={176}
                  unoptimized
                  className="h-44 w-44 rounded-xl border border-[var(--line)] bg-white p-2"
                />
              ) : (
                <div className="h-44 w-44 rounded-xl border border-[var(--line)] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  QR tidak tersedia
                </div>
              )}
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] tabular-nums">
                Token: {String(qrModal.signature.token).slice(0, 8)}…
              </p>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-sunken)] p-3 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Nama</span>
                <span className="text-[var(--text-strong)] text-right break-words">{qrModal.signature.dosen_nama || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">Kode Dosen</span>
                <span className="text-[var(--text-strong)] font-mono tabular-nums">{qrModal.signature.dosen_kode || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">NIDN</span>
                <span className="text-[var(--text-strong)] font-mono tabular-nums">{qrModal.signature.dosen_nidn || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-muted)]">NIK</span>
                <span className="text-[var(--text-strong)] font-mono tabular-nums">{qrModal.signature.dosen_nik_masked || '—'}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-end">
              {qrModal.signature.verify_url ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyVerifyUrl(qrModal.signature.verify_url)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin URL</span>
                  </Button>
                  <Button asChild size="sm">
                    <a
                      href={qrModal.signature.verify_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Buka Verifikasi</span>
                    </a>
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)] py-4 text-center">Belum ada data tanda tangan.</p>
        )}
      </DashboardDialog>
    </div>
  );
}
