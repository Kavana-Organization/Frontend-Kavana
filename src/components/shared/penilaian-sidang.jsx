'use client';

import { useEffect, useState } from 'react';
import { REALTIME_EVENTS, REVIEW_QUEUE_REFRESH_EVENT } from '@/lib/realtime';
import { API_BASE_URL, apiRequest, triggerMutationEvent } from '@/lib/api';
import { toast } from '@/lib/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const base = '/api/sidang/penilaian/';
const box =
  'min-w-0 space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface-raised)] p-4 text-sm [overflow-wrap:anywhere]';
const muted = 'text-xs text-[var(--text-muted)]';
const hasil = { lulus: 'Lulus', lulus_revisi: 'Lulus dengan Revisi', tidak_lulus: 'Tidak Lulus' };
function useData(path) {
  const [state, setState] = useState({});
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    apiRequest(base + path, { skipCache: true }).then((r) => {
      if (live)
        setState({
          path,
          data: r.ok ? r.data : null,
          error: r.ok ? null : r.error || 'Gagal memuat penilaian.',
        });
    });
    return () => {
      live = false;
    };
  }, [path, refresh]);
  useEffect(() => {
    const update = () => setRefresh((n) => n + 1);
    window.addEventListener(REVIEW_QUEUE_REFRESH_EVENT, update);
    return () => window.removeEventListener(REVIEW_QUEUE_REFRESH_EVENT, update);
  }, []);
  return { ...(state.path === path ? state : {}), reload: () => setRefresh((n) => n + 1) };
}

export function BobotSidang({ id }) {
  const { data, error, reload } = useData('bobot/' + id);
  const [b, setB] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!data) return <p role="status">{error || 'Memuat bobot…'}</p>;
  const nilai = data.terkunci ? data.bobot : (b ?? data.bobot);
  return (
    <form
      className={box}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await apiRequest(base + 'bobot/' + id, {
          method: 'PATCH',
          body: JSON.stringify({ bobot: Number(nilai) }),
        });
        setBusy(false);
        if (r.ok) {
          toast.success('Bobot disimpan');
          reload();
        } else {
          if (r.status === 409) reload();
          toast.error(r.error);
        }
      }}
    >
      <h3 className="font-semibold">Bobot penilaian sidang</h3>
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Penguji utama (%)
          <Input
            type="number"
            min="1"
            max="99"
            required
            value={nilai}
            disabled={busy || data.terkunci}
            onChange={(e) => setB(e.target.value)}
          />
        </label>
        <p className="pb-2">Pembimbing {100 - Number(nilai)}%</p>
        {!data.terkunci && <Button disabled={busy}>Simpan bobot</Button>}
      </div>
      <p className={muted}>
        Porsi pembimbing dibagi rata untuk internship. Bobot terkunci setelah nilai pertama disimpan atau
        periode selesai.
      </p>
    </form>
  );
}

function Isi({ jenis, isi }) {
  if (!isi) return null;
  if (['link', 'file', 'video'].includes(jenis) && /^(https?:\/\/|\/(?!\/))/i.test(isi))
    return (
      <a
        className="underline"
        href={isi.startsWith('/') ? API_BASE_URL + isi : isi}
        target="_blank"
        rel="noopener noreferrer"
      >
        Buka {jenis === 'link' ? 'tautan' : 'berkas'}
      </a>
    );
  return <p className="whitespace-pre-wrap">{isi}</p>;
}

function Nilai({ s, aksi }) {
  const saya = s.formulir.find((f) => f.saya);
  const utama = s.formulir[0].saya;
  const [dirty, setDirty] = useState(false);
  const [pilih, setPilih] = useState(saya.permintaan?.map((p) => p.id) || []);
  const ada = s.formulir.some((f) => f.permintaan?.length);
  const siap = s.formulir.every((f) => f.selesai);
  return (
    <>
      <form
        className="space-y-3"
        onChange={() => setDirty(true)}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          aksi('nilai', {
            nilai: s.anggota.map((m) => ({ id: m.id, angka: Number(fd.get('n' + m.id)) })),
            permintaan: pilih.map((id) => ({ id, catatan: fd.get('r' + id) })),
          });
        }}
      >
        <h4 className="font-semibold">Nilai individual · 0–100</h4>
        {s.anggota.map((m) => (
          <label className="block" key={m.id}>
            {m.nama} · {m.npm}
            <Input
              required
              name={'n' + m.id}
              type="number"
              step="0.01"
              min="0"
              max="100"
              defaultValue={saya.nilai?.find((n) => n.id === m.id)?.angka}
            />
          </label>
        ))}
        <h4 className="font-semibold">Luaran yang perlu direvisi</h4>
        <p className={muted}>Centang luaran dan tulis catatan. Kosongkan pilihan jika tidak ada revisi.</p>
        {!s.luaran.length && <p>Belum ada luaran untuk periode ini.</p>}
        {s.luaran.map((l) => (
          <div key={l.id} className="space-y-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pilih.includes(l.id)}
                onChange={(e) =>
                  setPilih(e.target.checked ? [...pilih, l.id] : pilih.filter((id) => id !== l.id))
                }
              />
              {l.nama}
            </label>
            <Isi jenis={l.jenis} isi={l.file_url || l.teks} />
            {pilih.includes(l.id) && (
              <Textarea
                aria-label={'Catatan ' + l.nama}
                name={'r' + l.id}
                required
                maxLength={4000}
                defaultValue={saya.permintaan?.find((p) => p.id === l.id)?.catatan}
              />
            )}
          </div>
        ))}
        <Button type="submit">Simpan nilai dan catatan</Button>
      </form>
      {utama && (
        <form
          className="space-y-3 border-t pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            aksi('final', Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          {s.formulir.slice(1).map((f) =>
            f.permintaan?.map((p) => (
              <p key={f.id + p.id}>
                {f.nama} · {p.nama} — {p.catatan}
              </p>
            )),
          )}
          <label className="block">
            Keputusan penguji utama
            <select
              required
              name="hasil"
              defaultValue=""
              className="mt-1 w-full rounded-lg border bg-[var(--surface-raised)] p-2"
            >
              <option value="" disabled>
                Pilih hasil sidang
              </option>
              <option value="lulus" disabled={ada}>
                Lulus
              </option>
              <option value="lulus_revisi" disabled={!ada}>
                Lulus dengan Revisi
              </option>
              <option value="tidak_lulus">Tidak Lulus</option>
            </select>
          </label>
          <Textarea
            name="catatan"
            aria-label="Catatan sidang"
            placeholder="Catatan sidang, wajib jika tidak lulus"
            maxLength={4000}
          />
          <p className={muted}>
            {dirty
              ? 'Simpan perubahan nilai dahulu.'
              : !siap
                ? 'Menunggu seluruh penilai.'
                : ada
                  ? 'Ada permintaan revisi. Keputusan akan mengunci nilai.'
                  : 'Keputusan akan mengunci nilai.'}
          </p>
          <Button disabled={dirty || !siap} type="submit">
            Finalisasi hasil sidang
          </Button>
        </form>
      )}
    </>
  );
}

function Revisi({ item, s, mode, aksi }) {
  const saya = s.formulir.find((f) => f.saya);
  const last = item.riwayat.at(-1);
  const ulang = last?.review.some((r) => !r.setuju);
  const selesai = item.peminta.every((p) => last?.review.some((r) => r.id === p.id && r.setuju));
  const boleh = s.hasil === 'lulus_revisi' && !s.terkunci;
  const periksa =
    mode === 'review' &&
    item.peminta.some((p) => p.id === saya?.id) &&
    last &&
    !last.review.some((r) => r.id === saya.id);
  return (
    <section className={box}>
      <h4 className="font-semibold">
        {item.nama} ·{' '}
        {selesai ? 'Disetujui' : ulang ? 'Perlu diperbaiki' : last ? 'Menunggu review' : 'Belum dikirim'}
      </h4>
      {item.peminta.map((p) => (
        <p key={p.id}>
          <strong>{p.nama}</strong> — {p.catatan}
        </p>
      ))}
      {item.riwayat.map((v, i) => (
        <details key={v.waktu} open={v === last}>
          <summary className="cursor-pointer">
            Versi {i + 1} · {new Date(v.waktu).toLocaleString('id-ID')}
          </summary>
          <Isi jenis={item.jenis} isi={v.isi} />
          {item.peminta.map((p) => {
            const r = v.review.find((a) => a.id === p.id);
            return (
              <p key={p.id}>
                {p.nama} · {!r ? 'Menunggu' : r.setuju ? 'Disetujui' : 'Revisi ulang'} {r?.catatan}
              </p>
            );
          })}
        </details>
      ))}
      {boleh && mode === 'mahasiswa' && (!last || ulang) && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set('luaran', item.id);
            aksi('kirim', fd);
          }}
        >
          {['file', 'video'].includes(item.jenis) ? (
            <label className="block">
              Berkas revisi · maks. 10 MB
              <Input
                type="file"
                name="file"
                required
                accept={item.jenis === 'video' ? '.mp4' : '.pdf,.docx,.xlsx,.pptx,.zip,.jpg,.jpeg,.png'}
              />
            </label>
          ) : item.jenis === 'konfirmasi' ? (
            <label>
              <input type="checkbox" required name="isi" value="Ya" /> Konfirmasi perbaikan
            </label>
          ) : item.jenis === 'link' ? (
            <Input name="isi" aria-label="Tautan revisi" type="url" required placeholder="https://…" />
          ) : (
            <Textarea name="isi" aria-label="Teks revisi" required maxLength={4000} />
          )}
          {ulang && (
            <p className={muted}>Versi baru harus diperiksa kembali oleh semua peminta luaran ini.</p>
          )}
          <Button type="submit">Kirim revisi</Button>
        </form>
      )}
      {boleh && periksa && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            aksi('review', {
              luaran: item.id,
              setuju: e.nativeEvent.submitter.value === 'ya',
              catatan: new FormData(e.currentTarget).get('catatan'),
            });
          }}
        >
          <Textarea
            name="catatan"
            aria-label="Catatan pemeriksaan"
            placeholder="Wajib untuk revisi ulang"
            maxLength={4000}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" value="ya">
              Setujui
            </Button>
            <Button type="submit" variant="outline" value="ulang">
              Minta revisi ulang
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

function Sesi({ s, mode, reload, after }) {
  const [busy, setBusy] = useState(false);
  async function aksi(nama, payload) {
    if (busy) return;
    setBusy(true);
    const file = payload instanceof FormData;
    if (file) payload.set('versi', s.versi);
    const r = await apiRequest(base + s.id + '/' + nama, {
      method: 'POST',
      body: file ? payload : JSON.stringify({ ...payload, versi: s.versi }),
    });
    if (r.ok) {
      triggerMutationEvent(REALTIME_EVENTS.SIDANG_HASIL_UPDATED);
      toast.success('Data sidang disimpan');
      reload();
      if (nama === 'final') after?.();
    } else {
      toast.error(r.error || 'Gagal menyimpan');
      setBusy(false);
      if (r.status === 409) reload();
    }
  }
  return (
    <fieldset disabled={busy} className={box}>
      <h3 className="font-semibold">
        {s.periode} · {s.tanggal} · {s.waktu.slice(0, 5)} WIB · {s.ruangan}
      </h3>
      <p>
        {s.kelompok ? 'Kelompok' : 'Individual'} · {s.anggota.map((m) => m.nama).join(' & ')}
      </p>
      <p>
        {hasil[s.hasil] || 'Menunggu keputusan'} {s.catatan}
      </p>
      {s.formulir.map((f, i) => (
        <p key={f.id} className={muted}>
          {i === 0 ? 'Penguji utama' : 'Pembimbing / Penguji ' + (i + 1)} · {f.nama} ·{' '}
          {i === 0 ? s.bobot : (100 - s.bobot) / (s.formulir.length - 1)}%
          {mode !== 'mahasiswa' && mode !== 'hasil' && (f.selesai ? ' · Sudah menilai' : ' · Belum menilai')}
          {mode === 'rekap' &&
            f.nilai?.map((n) => (
              <span key={n.id} className="block">
                {s.anggota.find((m) => m.id === n.id)?.nama} — {n.angka}
              </span>
            ))}
        </p>
      ))}
      {s.akhir.map((n) => (
        <p className="text-base font-semibold" key={n.id}>
          Nilai akhir {s.anggota.find((m) => m.id === n.id)?.nama} · {n.angka}
        </p>
      ))}
      {mode === 'hasil' && !s.hasil && <p>Nilai belum diterbitkan.</p>}
      {mode === 'hasil' && s.hasil === 'lulus_revisi' && (
        <p>Nilai diterbitkan setelah semua revisi disetujui.</p>
      )}
      {mode === 'nilai' &&
        !s.hasil &&
        (s.terkunci ? (
          'Periode selesai.'
        ) : !s.mulai ? (
          'Penilaian dibuka pada waktu sidang.'
        ) : (
          <Nilai s={s} aksi={aksi} />
        ))}
      {mode !== 'hasil' &&
        s.revisi.map((item) => <Revisi key={item.id} item={item} s={s} mode={mode} aksi={aksi} />)}
    </fieldset>
  );
}

export function PanelSidang({ mode, slot, after }) {
  const path = ['hasil', 'mahasiswa'].includes(mode) ? 'mahasiswa' : mode === 'rekap' ? 'rekap' : 'dosen';
  const { data, error, reload } = useData(path);
  if (error)
    return (
      <p role="alert">
        {error}{' '}
        <Button variant="outline" onClick={reload}>
          Muat ulang
        </Button>
      </p>
    );
  if (!data) return <p>Memuat data sidang…</p>;
  const list = data.filter(
    (s) =>
      (!slot || s.id === slot) &&
      (mode !== 'review' ||
        s.revisi.some((i) => i.peminta.some((p) => p.id === s.formulir.find((f) => f.saya)?.id))) &&
      (mode !== 'mahasiswa' || s.revisi.length),
  );
  if (!list.length)
    return ['hasil', 'mahasiswa'].includes(mode) ? null : (
      <p className={muted}>
        {slot ? 'Sesi belum terhubung ke periode. Hubungi koordinator.' : 'Belum ada sesi yang sesuai.'}
      </p>
    );
  return (
    <div className="space-y-4">
      {list.map((s) => (
        <Sesi key={s.id + ':' + s.versi} s={s} mode={mode} reload={reload} after={after} />
      ))}
    </div>
  );
}
