'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { supportAPI } from '@/lib/api';
import { ADMIN_WORKSPACE_ROLES } from '@/lib/constants';
import { toast } from '@/lib/alert';
import { formatAcademicDate } from '@/lib/status-tone';
import { useAuthStore } from '@/store/auth-store';

const PAGE_URL = '/dashboard/support/tickets';
const SUPPORT_ROLES = ['mahasiswa', 'admin', 'kaprodi', 'developer'];
const STATUS = { baru: 'Baru', ditangani: 'Ditangani', diteruskan: 'Diteruskan', selesai: 'Selesai' };
const ROLE = { admin: 'Staf prodi', kaprodi: 'Kepala Prodi', developer: 'Tim teknis' };
const ACTIVITY = {
  ambil: 'Laporan diambil', balas: 'Balasan', teruskan: 'Diteruskan',
  catatan_internal: 'Catatan internal', selesai: 'Laporan ditandai selesai',
};

const PANEL = 'rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4 sm:p-5';
const MUTED = 'text-sm text-[var(--text-muted)]';
const SELECT = 'min-h-10 w-full rounded-md border border-[var(--line)] bg-[var(--surface-raised)] px-3 text-sm';

function ticketHref(id) {
  return `${PAGE_URL}?tiket=${encodeURIComponent(id)}`;
}

async function resultOf(request) {
  const response = await request;
  if (!response.ok) throw new Error(response.error || 'Permintaan gagal.');
  return response.data;
}

function NewTicketForm({ onCreated }) {
  const mutation = useMutation({
    mutationFn: (body) => resultOf(supportAPI.create(body)),
    onSuccess: ({ id }) => {
      toast.success('Laporan dikirim ke staf prodi.');
      onCreated(id);
    },
  });

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({ judul: data.get('judul'), isi: data.get('isi') });
  }

  return (
    <form onSubmit={submit} className={`${PANEL} space-y-4`}>
      <h2 className="font-semibold">Laporan baru</h2>
      <Field label="Judul" required>
        <Input name="judul" maxLength={120} required />
      </Field>
      <Field label="Isi laporan" hint="Jelaskan kendala dan langkah sebelum kendala muncul. Hindari mencantumkan kata sandi atau kode OTP." required>
        <Textarea name="isi" rows={4} maxLength={3000} required />
      </Field>
      {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
      <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Mengirim…' : 'Kirim laporan'}</Button>
    </form>
  );
}

function TicketActions({ role, ticket, onChange }) {
  const [form, setForm] = useState('');
  const mutation = useMutation({
    mutationFn: (body) => resultOf(supportAPI.act(ticket.id_tiket_bantuan, body)),
    onSuccess: () => {
      setForm('');
      toast.success('Laporan diperbarui.');
      onChange();
    },
    onError: onChange,
  });

  if (role === 'mahasiswa' || ticket.status === 'selesai') return null;

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({ action: form, isi: data.get('isi'), tujuan_peran: data.get('tujuan_peran') });
  }

  const canClaim = ADMIN_WORKSPACE_ROLES.includes(role) && ticket.status === 'baru';
  const options = [
    ['balas', 'Balas mahasiswa'],
    ['teruskan', 'Teruskan'],
    ['selesai', 'Tandai selesai'],
  ];

  return (
    <div className="space-y-3 border-t border-[var(--line)] pt-4">
      <div className="flex flex-wrap gap-2">
        {canClaim && (
          <Button disabled={mutation.isPending} onClick={() => mutation.mutate({ action: 'ambil' })}>Ambil laporan</Button>
        )}
        {ticket.bisa_menangani && options.map(([action, label]) => (
          <Button key={action} variant={action === 'balas' ? 'default' : 'outline'} disabled={mutation.isPending} onClick={() => setForm(action)}>
            {label}
          </Button>
        ))}
        {ticket.tujuan_peran === role && (
          <Button disabled={mutation.isPending} onClick={() => setForm('catatan_internal')}>Kirim catatan internal</Button>
        )}
      </div>
      {form && (
        <form key={form} onSubmit={submit} className="space-y-3">
          {form === 'teruskan' && (
            <Field label="Teruskan kepada" required>
              <select name="tujuan_peran" defaultValue="" required className={SELECT}>
                <option value="" disabled>Pilih tujuan</option>
                <option value="kaprodi">Kepala Prodi</option>
                <option value="developer">Tim teknis</option>
              </select>
            </Field>
          )}
          {form === 'selesai' ? (
            <p className={MUTED}>Tandai laporan ini selesai? Percakapan akan ditutup.</p>
          ) : (
            <Field label={form === 'balas' ? 'Balasan untuk mahasiswa' : 'Catatan internal'} required>
              <Textarea name="isi" rows={3} maxLength={3000} required />
            </Field>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Menyimpan…' : (form === 'selesai' ? 'Konfirmasi selesai' : 'Kirim')}
            </Button>
            <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => setForm('')}>Batal</Button>
          </div>
        </form>
      )}
      {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
    </div>
  );
}

function TicketDetail({ role, ticket, onChange }) {
  const status = role === 'mahasiswa' && ticket.status === 'diteruskan' ? 'Ditangani' : STATUS[ticket.status];

  return (
    <section aria-label="Detail laporan" className={`${PANEL} min-w-0 space-y-4`}>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-words text-lg font-semibold">{ticket.judul}</h2>
          <span className="rounded-full bg-[var(--surface-sunken)] px-2 py-1 text-xs font-medium">{status}</span>
        </div>
        <p className={MUTED}>
          {ticket.id_tiket_bantuan} · {formatAcademicDate(ticket.dibuat_pada, { withTime: true })}
          {ticket.nama_mahasiswa && ` · ${ticket.nama_mahasiswa}`}
        </p>
        {ticket.tujuan_peran && <p className={MUTED}>Diteruskan ke {ROLE[ticket.tujuan_peran]}</p>}
      </div>
      <p className="whitespace-pre-wrap break-words text-sm">{ticket.isi}</p>
      {ticket.activities.length > 0 && (
        <ol aria-label="Riwayat laporan" className="space-y-3 border-t border-[var(--line)] pt-4">
          {ticket.activities.map((activity) => (
            <li key={activity.id_aktivitas_tiket_bantuan} className="space-y-1 rounded-lg bg-[var(--surface-sunken)] p-3">
              <p className="text-sm font-medium">{ACTIVITY[activity.jenis]} · {ROLE[activity.peran_pelaku]}</p>
              <p className={MUTED}>{formatAcademicDate(activity.dibuat_pada, { withTime: true })}</p>
              {activity.isi && <p className="whitespace-pre-wrap break-words text-sm">{activity.isi}</p>}
            </li>
          ))}
        </ol>
      )}
      <TicketActions key={ticket.id_tiket_bantuan} role={role} ticket={ticket} onChange={onChange} />
    </section>
  );
}

export default function SupportTickets() {
  const role = useAuthStore((state) => state.role);
  const userId = useAuthStore((state) => state.userId);
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('aktif');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const selectedId = params.get('tiket');
  const enabled = SUPPORT_ROLES.includes(role);
  const queryKey = ['support-tickets', role, userId];

  const list = useQuery({
    queryKey: [...queryKey, 'list', filter, page],
    queryFn: () => resultOf(supportAPI.list(filter, page)),
    enabled,
  });
  const detail = useQuery({
    queryKey: [...queryKey, 'detail', selectedId],
    queryFn: () => resultOf(supportAPI.detail(selectedId)),
    enabled: enabled && Boolean(selectedId),
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey });
  }

  function onCreated(id) {
    setShowForm(false);
    setFilter('aktif');
    setPage(1);
    router.replace(ticketHref(id));
    refresh();
  }

  if (!enabled) return role ? <p>Menu ini tidak tersedia untuk peran Anda.</p> : <p role="status">Memuat…</p>;

  return (
    <div className="space-y-5">
      <PageHeader
        title={role === 'mahasiswa' ? 'Laporan Bantuan Saya' : 'Antrean Bantuan'}
        subtitle={role === 'mahasiswa' ? 'Kirim laporan dan lihat tanggapan staf prodi.' : 'Lihat laporan yang perlu ditindaklanjuti.'}
      >
        {role === 'mahasiswa' && (
          <Button onClick={() => setShowForm(!showForm)}>{showForm ? 'Tutup formulir' : 'Buat laporan'}</Button>
        )}
        <Button variant="outline" onClick={refresh}>Muat ulang</Button>
      </PageHeader>

      {role === 'mahasiswa' && showForm && <NewTicketForm onCreated={onCreated} />}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)]">
        <section aria-label="Daftar laporan" className={`${PANEL} min-w-0 space-y-3`}>
          <Field label="Status laporan">
            <select className={SELECT} value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}>
              <option value="aktif">Aktif</option>
              <option value="selesai">Selesai</option>
              <option value="semua">Semua</option>
              {role === 'developer' && <option value="diteruskan_ke_teknis">Diteruskan ke tim teknis</option>}
            </select>
          </Field>
          {list.isPending && <p role="status" className={MUTED}>Memuat daftar…</p>}
          {list.isError && <p role="alert" className="text-sm text-destructive">{list.error.message}</p>}
          {list.data?.tickets.length === 0 && <p className={MUTED}>Belum ada laporan pada status ini.</p>}
          <ul className="space-y-2">
            {list.data?.tickets.map((ticket) => (
              <li key={ticket.id_tiket_bantuan}>
                <Link
                  href={ticketHref(ticket.id_tiket_bantuan)}
                  aria-current={selectedId === ticket.id_tiket_bantuan ? 'true' : undefined}
                  className="block rounded-lg border border-[var(--line)] p-3 aria-[current=true]:bg-[var(--surface-sunken)] hover:bg-[var(--surface-sunken)]"
                >
                  <p className="break-words text-sm font-medium">{ticket.judul}</p>
                  <p className={MUTED}>
                    {ticket.id_tiket_bantuan} · {role === 'mahasiswa' && ticket.status === 'diteruskan' ? 'Ditangani' : STATUS[ticket.status]}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          {(page > 1 || list.data?.hasMore) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="outline" size="sm" disabled={page === 1 || list.isFetching} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
              <span className={MUTED}>Halaman {page}</span>
              <Button variant="outline" size="sm" disabled={!list.data?.hasMore || list.isFetching} onClick={() => setPage(page + 1)}>Berikutnya</Button>
            </div>
          )}
        </section>

        {selectedId && detail.isPending && <p role="status">Memuat detail laporan…</p>}
        {selectedId && detail.isError && <p role="alert" className="text-sm text-destructive">{detail.error.message}</p>}
        {detail.data && <TicketDetail role={role} ticket={detail.data} onChange={refresh} />}
        {!selectedId && <p className={`${PANEL} ${MUTED}`}>Pilih laporan untuk melihat detail dan riwayatnya.</p>}
      </div>
    </div>
  );
}
