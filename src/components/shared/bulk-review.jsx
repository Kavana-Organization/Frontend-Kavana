import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { DashboardDialog } from '@/components/shared/dashboard-dialog';
import { toast } from '@/lib/alert';
import { REVIEW_QUEUE_REFRESH_EVENT } from '@/lib/realtime';

export function useBulkReview(items, review, reload) {
  const [selection, setSelection] = useState(new Set());
  const [decision, setDecision] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const selected = items.filter(({ key }) => selection.has(key));

  useEffect(() => {
    function refreshQueue() {
      if (!running.current) void reload();
    }

    window.addEventListener(REVIEW_QUEUE_REFRESH_EVENT, refreshQueue);
    return () => window.removeEventListener(REVIEW_QUEUE_REFRESH_EVENT, refreshQueue);
  }, [reload]);

  function close() {
    if (!running.current) setDecision(null);
  }

  async function submit() {
    if (!decision || running.current) return;
    const reason = note.trim();
    if (decision.status === 'rejected' && !reason) return;

    const current = new Map(items.map((item) => [item.key, item]));
    const failed = [];
    let firstError = '';
    running.current = true;
    setBusy(true);
    try {
      for (const key of decision.keys) {
        try {
          const item = current.get(key);
          if (!item) throw new Error('Item sudah tidak tersedia dalam antrean.');
          const response = await review(item.target, decision.status, reason);
          if (!response.ok) throw new Error(response.error || 'Permintaan gagal.');
        } catch (error) {
          failed.push(key);
          firstError ||= error.message || 'Kesalahan jaringan.';
        }
      }

      const succeeded = decision.keys.length - failed.length;
      if (succeeded) {
        toast.success(`${succeeded} item berhasil ${decision.status === 'approved' ? 'disetujui' : 'ditolak'}.`);
      }
      if (failed.length) toast.error(`${failed.length} item gagal. ${firstError}`);
      setSelection(new Set(failed));
      setDecision(null);
      await reload();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return {
    busy,
    count: selected.length,
    allSelected: items.length > 0 && selected.length === items.length,
    clear: () => setSelection(new Set()),
    selectAll: () => setSelection(new Set(items.map(({ key }) => key))),
    checkbox: (key) => ({
      checked: selection.has(key),
      disabled: busy,
      onChange: (event) => {
        const checked = event.target.checked;
        setSelection((previous) => {
          const next = new Set(previous);
          if (checked) next.add(key);
          else next.delete(key);
          return next;
        });
      },
    }),
    open: (status) => {
      if (!selected.length || running.current) return;
      setNote('');
      setDecision({ status, keys: selected.map(({ key }) => key) });
    },
    decision,
    note,
    setNote,
    close,
    submit,
  };
}

export function BulkReviewControls({
  bulk, total, label, emptyMessage, allowSelectAll = true, allowReject = true, disabled = false,
}) {
  if (!total && !bulk.decision) {
    return <p className="mb-4 text-sm text-[var(--text-muted)]">{emptyMessage}</p>;
  }
  const rejecting = bulk.decision?.status === 'rejected';
  const action = rejecting ? 'Tolak' : 'Setujui';
  const title = `${action} ${bulk.decision?.keys.length ?? 0} ${label}?`;
  const blocked = disabled || bulk.busy;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {(allowSelectAll || bulk.count > 0) && (
        <Button type="button" variant="outline" size="sm" disabled={blocked}
          onClick={!allowSelectAll || bulk.allSelected ? bulk.clear : bulk.selectAll}>
          {!allowSelectAll || bulk.allSelected ? 'Hapus pilihan' : `Pilih semua hasil filter (${total})`}
        </Button>
      )}
      <span role="status" className="text-sm text-[var(--text-muted)]">{bulk.count} dipilih</span>
      <Button type="button" size="sm" disabled={blocked || !bulk.count} onClick={() => bulk.open('approved')}>
        Setujui terpilih
      </Button>
      {allowReject && (
        <Button type="button" variant="outline" size="sm" disabled={blocked || !bulk.count} onClick={() => bulk.open('rejected')}>
          Tolak terpilih
        </Button>
      )}
      <DashboardDialog open={!!bulk.decision} onOpenChange={(open) => { if (!open) bulk.close(); }} title={title}>
        <h3 className="text-lg font-semibold">{title}</h3>
        <Field label={rejecting ? 'Alasan penolakan' : 'Catatan (opsional)'}>
          {(a11y) => (
            <Textarea {...a11y} required={rejecting} disabled={bulk.busy}
              value={bulk.note} onChange={(event) => bulk.setNote(event.target.value)}
              placeholder="Catatan ini berlaku untuk semua item yang dipilih." />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={bulk.busy} onClick={bulk.close}>Batal</Button>
          <Button type="button" variant={rejecting ? 'destructive' : 'default'}
            disabled={blocked || (rejecting && !bulk.note.trim())} onClick={bulk.submit}>
            {bulk.busy ? 'Memproses…' : action}
          </Button>
        </div>
      </DashboardDialog>
    </div>
  );
}
