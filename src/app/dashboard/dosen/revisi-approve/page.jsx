'use client';

import { PanelSidang } from '@/components/shared/penilaian-sidang';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ClipboardCheck, FileText, Users } from 'lucide-react';
import { toast } from '@/lib/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { EmptyState, ErrorState } from '@/components/shared/empty-state';
import { formatAcademicDate } from '@/lib/status-tone';
import { useAuthStore } from '@/store/auth-store';
import { dosenAPI } from '@/lib/api';
import { TITLE_MAP } from '@/lib/constants';
import { BulkReviewControls, useBulkReview } from '@/components/shared/bulk-review';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';

const STATUS_LABEL = {
  pending: { label: 'Menunggu', statusKey: 'pending' },
  approved: { label: 'ACC', statusKey: 'approved' },
  rejected: { label: 'Ditolak', statusKey: 'rejected' },
  needs_revision: { label: 'Revisi', statusKey: 'revisi' },
};

function formatDateTime(value) {
  return formatAcademicDate(value, { withTime: true });
}

export default function DosenRevisiApprovePage() {
  const router = useRouter();
  const pathname = usePathname();
  const { role } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('approved');
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pageTitle = useMemo(() => {
    const segments = String(pathname || '').split('/').filter(Boolean);
    const segment = segments[segments.length - 1];
    return TITLE_MAP[segment] || TITLE_MAP['revisi-approve'] || 'Approve Revisi Sidang';
  }, [pathname]);

  useEffect(() => {
    if (role && !['dosen', 'penguji', 'koordinator', 'kaprodi'].includes(role)) {
      router.replace(`/dashboard/${role}`);
      return;
    }
    loadData();
  }, [role, router]);

  const loadData = async () => {
    setLoadError(null);
    try {
      const res = await dosenAPI.getRevisiList();
      if (res.ok) {
        setList(Array.isArray(res.data) ? res.data : []);
      } else {
        setLoadError(res.error || 'Gagal memuat daftar revisi sidang.');
      }
    } catch (err) {
      console.error(err);
      setLoadError('Gagal memuat daftar revisi sidang.');
    } finally {
      setLoading(false);
    }
  };

  const openReview = (item) => {
    setSelected(item);
    setReviewStatus(item?.status === 'pending' ? 'approved' : (item?.status || 'approved'));
    setReviewNote(item?.catatan_dosen || '');
  };

  const handleSubmit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await dosenAPI.reviewRevisi(selected.id, {
        status: reviewStatus,
        catatan_dosen: reviewNote.trim() || undefined,
      });
      if (res.ok) {
        toast.success('Revisi berhasil di-review');
        setSelected(null);
        await loadData();
      } else {
        toast.error(res.error || 'Gagal review revisi');
      }
    } catch {
      toast.error('Kesalahan jaringan');
    } finally {
      setSubmitting(false);
    }
  };

  const reviewable = list.filter((item) => item.status === 'pending')
    .map(({ id }) => ({ key: id, target: id }));
  const bulk = useBulkReview(reviewable, (id, status, note) =>
    dosenAPI.reviewRevisi(id, { status, catatan_dosen: note || undefined }), loadData);

  if (loading) {
    return <LoadingState variant="table" label="Memuat daftar revisi sidang" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        subtitle="Periksa luaran yang Anda minta untuk direvisi."
      />

      <PanelSidang mode="review" />
      <h3 className="font-semibold">Revisi sidang lama</h3>
      {loadError ? (
        <ErrorState
          title="Gagal memuat daftar revisi sidang"
          description={loadError}
          onRetry={loadData}
        />
      ) : null}

      <Card variant="muted">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[var(--text-strong)]">
            <ClipboardCheck className="h-4 w-4 shrink-0" />
            <span>Daftar Pengajuan Revisi</span>
          </CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Periksa berkas perbaikan dan tetapkan status persetujuan revisi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BulkReviewControls bulk={bulk} total={reviewable.length} label="revisi sidang"
            allowSelectAll={false} allowReject={false} disabled={submitting}
            emptyMessage="Persetujuan massal tersedia pada revisi sidang yang menunggu review." />
          {list.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Belum ada revisi yang menunggu review"
              description="Pengajuan revisi pasca sidang dari mahasiswa bimbingan akan muncul di sini."
            />
          ) : (
            <Table stackOnMobile>
              <TableHeader>
                <TableRow>
                  {reviewable.length > 0 && <TableHead className="w-12">Pilih</TableHead>}
                  <TableHead>Mahasiswa / Kelompok</TableHead>
                  <TableHead className="w-[140px]">Ronde & Waktu</TableHead>
                  <TableHead>Catatan & Berkas</TableHead>
                  <TableHead className="w-[150px]">Status</TableHead>
                  <TableHead className="w-[110px] text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((item) => {
                  const st = STATUS_LABEL[item.status] || STATUS_LABEL.pending;
                  const isGroup = item.grouping_mode === 'kelompok';
                  const displayName = isGroup
                    ? (item.kelompok_nama || `Kelompok ${item.kelompok_id}`)
                    : (item.mahasiswa_nama || '-');

                  return (
                    <TableRow key={item.id}>
                      {reviewable.length > 0 && (
                        <TableCell data-label="Pilih">
                          {item.status === 'pending' && (
                            <input type="checkbox" className="size-4" {...bulk.checkbox(item.id)} disabled={bulk.busy || submitting}
                              aria-label={`Pilih revisi sidang ${displayName}, ronde ${item.revision_round}`} />
                          )}
                        </TableCell>
                      )}
                      <TableCell data-label="Mahasiswa" className="whitespace-normal break-words">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-[var(--text-strong)] break-words">
                            {displayName}
                          </span>
                          {isGroup ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[hsl(var(--ctp-blue)/0.35)] bg-[hsl(var(--ctp-blue)/0.12)] px-1.5 py-0.5 text-[11px] font-medium text-[hsl(var(--ctp-blue))]">
                              <Users className="h-3 w-3" /> Kelompok
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums break-words">
                          {item.npm || '-'} · {item.judul_proyek || '-'}
                        </p>
                        {isGroup && item.anggota_nama ? (
                          <p className="mt-0.5 text-xs text-[var(--text-body)] break-words">
                            Anggota: {item.anggota_nama}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell data-label="Ronde & Waktu" className="whitespace-normal font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        <div className="font-medium text-[var(--text-strong)]">Ronde {item.revision_round}</div>
                        <div>{formatDateTime(item.submitted_at)}</div>
                      </TableCell>
                      <TableCell data-label="Catatan & Berkas" className="whitespace-normal break-words max-w-md">
                        {item.catatan_mahasiswa ? (
                          <p className="text-sm text-[var(--text-body)] whitespace-pre-line break-words">
                            {item.catatan_mahasiswa}
                          </p>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">-</span>
                        )}
                        {item.file_url ? (
                          <a
                            href={item.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span>Lihat file revisi</span>
                          </a>
                        ) : null}
                      </TableCell>
                      <TableCell data-label="Status">
                        <StatusBadge status={st.statusKey} label={st.label} />
                      </TableCell>
                      <TableCell data-label="Aksi" className="sm:text-right">
                        <Button type="button" size="sm" variant="outline" disabled={bulk.busy || submitting} onClick={() => openReview(item)}>
                          Review
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <DashboardDialog
        open={!!selected}
        onOpenChange={(open) => { if (!open) setSelected(null); }}
        title="Review Revisi"
      >
        <h3 className="text-lg font-semibold text-[var(--text-strong)] mb-3">Review Revisi Sidang</h3>
        {selected ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-body)] break-words">
              {selected.grouping_mode === 'kelompok'
                ? (selected.kelompok_nama || `Kelompok ${selected.kelompok_id}`)
                : selected.mahasiswa_nama}{' '}
              · Ronde {selected.revision_round}
            </p>
            <Field label="Status">
              {(a11y) => (
                <Select name="status" value={reviewStatus} onValueChange={setReviewStatus}>
                  <SelectTrigger
                    id={a11y.id}
                    aria-describedby={a11y['aria-describedby']}
                    className="w-full bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]"
                  >
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--surface-raised)] border-[var(--line)]">
                    <SelectItem value="approved">ACC (Disetujui)</SelectItem>
                    <SelectItem value="needs_revision">Revisi (Perlu Perbaikan)</SelectItem>
                    <SelectItem value="rejected">Ditolak</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Catatan untuk Mahasiswa" hint="Berikan arahan perbaikan atau konfirmasi kelengkapan revisi.">
              {(a11y) => (
                <Textarea
                  {...a11y}
                  name="catatan_dosen"
                  rows={4}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Tuliskan catatan revisi atau alasan penolakan"
                  className="bg-[var(--surface-sunken)] border-[var(--line)] text-[var(--text-strong)]"
                />
              )}
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                Batal
              </Button>
              <Button type="button" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Menyimpan...' : 'Simpan Review'}
              </Button>
            </div>
          </div>
        ) : null}
      </DashboardDialog>
    </div>
  );
}
