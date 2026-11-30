'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  I,
  Icon,
  KavanaMark,
  clamp,
  formatSessionCount,
  percentages,
  series,
  sparkPath,
  useTween,
} from '@/components/landing/teal-treasury-styles';

export const DEFAULT_KAVANA_BUCKETS = [
  {
    id: 'draft',
    name: 'Rencana & Draf Sesi',
    kind: 'Target bimbingan semester berjalan',
    count: 3,
  },
  {
    id: 'review',
    name: 'Menunggu Verifikasi',
    kind: 'Diajukan ke dosen pembimbing',
    count: 2,
  },
  {
    id: 'acc',
    name: 'Disetujui (ACC QR)',
    kind: 'Tercatat pada syarat 8 sesi sidang',
    count: 7,
  },
];

export const DEFAULT_KAVANA_ACTIVITY = [
  {
    id: 'a1',
    date: '20 Nov',
    text: 'Bimbingan Sesi 7 · Evaluasi Arsitektur & Pengujian API',
    bucket: 'Disetujui (ACC QR)',
    sessions: 1,
    status: 'ACC',
  },
  {
    id: 'a2',
    date: '16 Nov',
    text: 'Pengajuan Logbook Minggu 8 · Finalisasi Draf Laporan',
    bucket: 'Menunggu Verifikasi',
    sessions: -1,
    status: 'Menunggu',
  },
  {
    id: 'a3',
    date: '11 Nov',
    text: 'Bimbingan Sesi 6 · Implementasi Basis Data Relasional',
    bucket: 'Disetujui (ACC QR)',
    sessions: 1,
    status: 'ACC',
  },
  {
    id: 'a4',
    date: '05 Nov',
    text: 'Validasi Proposal & Penetapan Pembimbing oleh Koordinator',
    bucket: 'Disetujui (ACC QR)',
    sessions: 1,
    status: 'ACC',
  },
  {
    id: 'a5',
    date: '01 Nov',
    text: 'Revisi Bab 3 Metodologi Riset & Skema Pengujian',
    bucket: 'Menunggu Verifikasi',
    sessions: -1,
    status: 'Menunggu',
  },
];

const RANGES = [
  { label: '1B', seed: 11, vol: 0.025, drift: 0.002, delta: '+2 sesi ACC' },
  { label: '3B', seed: 29, vol: 0.04, drift: 0.004, delta: '+5 sesi ACC' },
  { label: '1S', seed: 53, vol: 0.06, drift: 0.011, delta: '8/8 siap sidang' },
];
const RANGE_SERIES = RANGES.map((r) => series(r.seed, 32, r.vol, r.drift));

function applyBucketMove(buckets, move) {
  const from = buckets.find((b) => b.id === move.from);
  const to = buckets.find((b) => b.id === move.to);
  if (!from || !to) return { ok: false, error: 'Pilih tahap asal dan tujuan.' };
  if (from.id === to.id) return { ok: false, error: 'Pilih dua tahap yang berbeda.' };
  if (!(move.sessions > 0)) return { ok: false, error: 'Masukkan jumlah sesi bimbingan (minimal 1).' };
  if (move.sessions > from.count) {
    return {
      ok: false,
      error: `Jumlah melebihi sesi pada tahap ${from.name} (${from.count} sesi).`,
    };
  }
  return {
    ok: true,
    buckets: buckets.map((b) =>
      b.id === from.id
        ? { ...b, count: b.count - move.sessions }
        : b.id === to.id
          ? { ...b, count: b.count + move.sessions }
          : b
    ),
  };
}

export function TtlHeroDashboard({
  brand = 'Kavana',
  cohort = 'Semester Ganjil 2026/2027 · D4 Teknik Informatika ULBI',
  buckets = DEFAULT_KAVANA_BUCKETS,
  activity = DEFAULT_KAVANA_ACTIVITY,
  colors = [],
  reduced = false,
  onConfirmMove,
}) {
  const [view, setView] = React.useState('overview');
  const [range, setRange] = React.useState(2);
  const [focus, setFocus] = React.useState('');
  const [from, setFrom] = React.useState(buckets[0]?.id ?? 'draft');
  const [to, setTo] = React.useState(buckets[2]?.id ?? 'acc');
  const [sessionInput, setSessionInput] = React.useState('1');
  const [memo, setMemo] = React.useState('');
  const [step, setStep] = React.useState('edit');
  const [err, setErr] = React.useState('');
  const [filter, setFilter] = React.useState('all');
  const [tip, setTip] = React.useState(-1);

  const total = buckets.reduce((a, b) => a + b.count, 0);
  const accBucket = buckets.find((b) => b.id === 'acc') ?? buckets[2] ?? buckets[0];
  const eased = useTween([accBucket?.count ?? 0, ...buckets.map((b) => b.count)], reduced, 750);
  const shares = percentages(buckets.map((b) => b.count));
  const widths = useTween(
    buckets.map((b) => (total ? (b.count / total) * 100 : 0)),
    reduced,
    750
  );
  const spark = useTween(RANGE_SERIES[range], reduced, 650);
  const path = sparkPath(spark, 300, 76);
  const gid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `kavana-spark-${gid}`;

  const parsedSessions = Math.max(0, Math.round(Number(sessionInput) || 0));
  const fromBucket = buckets.find((b) => b.id === from);
  const toBucket = buckets.find((b) => b.id === to);

  const startMove = (id) => {
    if (id) {
      setFrom(id);
      if (id === to) setTo(buckets.find((b) => b.id !== id)?.id ?? '');
    }
    setStep('edit');
    setErr('');
    setView('move');
  };

  const review = (e) => {
    e.preventDefault();
    const res = applyBucketMove(buckets, { from, to, sessions: parsedSessions });
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setErr('');
    setStep('review');
  };

  const confirm = async () => {
    setStep('sending');
    const ok = await onConfirmMove({
      from,
      to,
      sessions: parsedSessions,
      memo: memo.trim() || 'Simulasi persetujuan logbook bimbingan',
    });
    setStep(ok ? 'done' : 'error');
  };

  const reset = () => {
    setSessionInput('1');
    setMemo('');
    setStep('edit');
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const filteredActivity = activity.filter((a) =>
    filter === 'all' ? true : filter === 'acc' ? a.status === 'ACC' : a.status !== 'ACC'
  );

  const navItems = [
    { id: 'overview', label: 'Ringkasan', d: I.grid },
    { id: 'move', label: 'Simulasi Logbook', d: I.swap },
    { id: 'activity', label: 'Riwayat Aktivitas', d: I.list },
  ];

  return (
    <div className="ttl-dash" data-testid="ttl-hero-dashboard">
      <aside className="ttl-side">
        <div className="ttl-side-brand">
          <KavanaMark size={18} />
          <span>{brand} Portal</span>
        </div>
        <div className="ttl-side-label">Ruang Kendali</div>
        {navItems.map((n) => (
          <button
            key={n.id}
            type="button"
            className="ttl-side-item"
            data-on={view === n.id || undefined}
            onClick={() => (n.id === 'move' ? startMove() : setView(n.id))}
          >
            <Icon d={n.d} size={14} />
            {n.label}
          </button>
        ))}
        <div className="ttl-side-label">Tahap Logbook</div>
        {buckets.map((b, i) => (
          <button
            key={b.id}
            type="button"
            className="ttl-side-acc"
            data-on={(view === 'overview' && focus === b.id) || undefined}
            onClick={() => {
              setView('overview');
              setFocus((f) => (f === b.id ? '' : b.id));
            }}
          >
            <i style={{ background: colors[i % colors.length] }} />
            <span>{b.name}</span>
            <small>{formatSessionCount(eased[i + 1] ?? b.count)}</small>
          </button>
        ))}
        <div className="ttl-side-foot">
          <Icon d={I.doc} size={14} /> Kartu Kendali QR
        </div>
      </aside>

      <div className="ttl-main">
        <div className="ttl-crumbs">
          <span>Portal Akademik</span>
          <span aria-hidden="true">/</span>
          <b>{cohort}</b>
          <span className="ttl-live">
            <i /> Aktif · WIB
          </span>
        </div>

        <div className="ttl-tabs-sm" role="tablist" aria-label="Tampilan simulasi dashboard">
          {navItems.map((n) => (
            <button
              key={n.id}
              type="button"
              role="tab"
              aria-selected={view === n.id}
              onClick={() => (n.id === 'move' ? startMove() : setView(n.id))}
            >
              {n.label}
            </button>
          ))}
        </div>

        <div className="ttl-view" key={view}>
          {view === 'overview' ? (
            <>
              <div className="ttl-ov-head">
                <div>
                  <h3 className="ttl-h3">Ringkasan Progres Bimbingan</h3>
                  <div className="ttl-k">Sesi Disetujui (Syarat Minimal 8 Sesi)</div>
                  <div className="ttl-total">
                    {Math.round(eased[0])} / 8 Sesi ACC
                  </div>
                  <div className="ttl-delta">
                    <span>{RANGES[range].delta}</span> pada rentang{' '}
                    {RANGES[range].label === '1S'
                      ? '1 semester'
                      : RANGES[range].label === '3B'
                        ? '3 bulan terakhir'
                        : '1 bulan terakhir'}
                  </div>
                </div>
                <div className="ttl-spark">
                  <div className="ttl-seg" role="tablist" aria-label="Rentang waktu bimbingan">
                    {RANGES.map((r, i) => (
                      <button
                        key={r.label}
                        type="button"
                        role="tab"
                        aria-selected={range === i}
                        onClick={() => setRange(i)}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                  <svg
                    className="ttl-svg ttl-spark-svg"
                    viewBox="0 0 300 76"
                    width="300"
                    height="76"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="var(--ttl-gold)" stopOpacity="0.28" />
                        <stop offset="1" stopColor="var(--ttl-gold)" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d={path.area} fill={`url(#${gradId})`} />
                    <path
                      d={path.line}
                      fill="none"
                      stroke="var(--ttl-gold)"
                      strokeWidth="1.6"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
              </div>

              <div className="ttl-accs">
                {buckets.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    className="ttl-acc"
                    data-on={focus === b.id || undefined}
                    data-dim={(focus && focus !== b.id) || undefined}
                    onClick={() => startMove(b.id)}
                    aria-label={`Simulasikan pemindahan sesi dari ${b.name}`}
                  >
                    <span className="ttl-acc-top">
                      <i style={{ background: colors[i % colors.length] }} />
                      {b.name}
                      <Icon d={I.arrow} size={13} className="ttl-acc-go" />
                    </span>
                    <span className="ttl-acc-bal">
                      {formatSessionCount(eased[i + 1] ?? b.count)}
                    </span>
                    <span className="ttl-acc-kind">{b.kind}</span>
                  </button>
                ))}
              </div>

              <div className="ttl-ov-grid">
                <div className="ttl-recent">
                  <div className="ttl-recent-head">
                    <b>Aktivitas Bimbingan Terbaru</b>
                    <button
                      type="button"
                      className="ttl-link"
                      onClick={() => setView('activity')}
                    >
                      Lihat semua
                    </button>
                  </div>
                  {activity.slice(0, 3).map((a) => (
                    <div key={a.id} className="ttl-recent-row">
                      <span className="ttl-led-date">{a.date}</span>
                      <span className="ttl-recent-text">{a.text}</span>
                      <span
                        className="ttl-led-amt"
                        data-in={a.status === 'ACC' || undefined}
                      >
                        {a.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="ttl-shot-card">
                  <div className="ttl-shot-head">
                    <span>Antarmuka Portal Mahasiswa</span>
                    <span>D4TI ULBI</span>
                  </div>
                  <div className="ttl-shot-frame">
                    <Image
                      src="/landing/mahasiswa.png"
                      alt="Tampilan antarmuka portal mahasiswa Kavana menunjukkan ringkasan bimbingan dan alur akademik"
                      width={1280}
                      height={800}
                      className="w-full h-auto object-cover"
                      priority
                      loading="eager"
                    />
                  </div>
                </div>
              </div>

              <div className="ttl-break">
                <div className="ttl-break-head">
                  <b>Distribusi Status Logbook ({total} Sesi Terdata)</b>
                  <span>Klik kartu di atas untuk mensimulasikan pengajuan & ACC sesi bimbingan</span>
                </div>
                <div className="ttl-bar" onMouseLeave={() => setTip(-1)}>
                  {buckets.map((b, i) => (
                    <span
                      key={b.id}
                      tabIndex={0}
                      onMouseEnter={() => setTip(i)}
                      onFocus={() => setTip(i)}
                      onBlur={() => setTip(-1)}
                      data-dim={(focus && focus !== b.id) || undefined}
                      style={{
                        width: `${widths[i]}%`,
                        background: colors[i % colors.length],
                      }}
                      aria-label={`${b.name} ${shares[i]}%`}
                    />
                  ))}
                  {tip >= 0 && buckets[tip] ? (
                    <em
                      className="ttl-tip"
                      style={{
                        left: `${clamp(
                          widths.slice(0, tip).reduce((x, y) => x + y, 0) + widths[tip] / 2,
                          12,
                          88
                        )}%`,
                      }}
                    >
                      {buckets[tip].name} · {formatSessionCount(buckets[tip].count)}
                    </em>
                  ) : null}
                </div>
                <div className="ttl-legend">
                  {buckets.map((b, i) => (
                    <span key={b.id}>
                      <i style={{ background: colors[i % colors.length] }} />
                      {shares[i]}% {b.name}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : view === 'move' ? (
            <div className="ttl-move">
              <h3 className="ttl-h3">Simulasi Pengajuan & Persetujuan Logbook</h3>
              {step === 'edit' || step === 'error' ? (
                <form className="ttl-form" onSubmit={review} noValidate>
                  <div className="ttl-pick">
                    <div className="ttl-pick-col">
                      <div className="ttl-k">Dari Tahap</div>
                      {buckets.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className="ttl-pill"
                          aria-pressed={from === b.id}
                          onClick={() => (b.id === to ? swap() : setFrom(b.id))}
                        >
                          {b.name}
                          <small>{formatSessionCount(b.count)}</small>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="ttl-swap"
                      onClick={swap}
                      aria-label="Tukar tahap asal dan tujuan"
                    >
                      <Icon d={I.swap} size={15} />
                    </button>
                    <div className="ttl-pick-col">
                      <div className="ttl-k">Ke Tahap</div>
                      {buckets.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className="ttl-pill"
                          aria-pressed={to === b.id}
                          onClick={() => (b.id === from ? swap() : setTo(b.id))}
                        >
                          {b.name}
                          <small>{formatSessionCount(b.count)}</small>
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="ttl-field">
                    <span className="ttl-k">Jumlah Sesi Bimbingan</span>
                    <span className="ttl-amt">
                      <b>Sesi</b>
                      <input
                        inputMode="numeric"
                        placeholder="1"
                        value={sessionInput}
                        onChange={(e) =>
                          setSessionInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))
                        }
                        aria-invalid={!!err || undefined}
                      />
                    </span>
                  </label>

                  <div className="ttl-chips">
                    {[1, 2, 3].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSessionInput(String(v))}
                      >
                        {v} Sesi
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        fromBucket && setSessionInput(String(Math.max(1, fromBucket.count)))
                      }
                    >
                      Semua ({fromBucket?.count ?? 0})
                    </button>
                  </div>

                  <input
                    className="ttl-memo"
                    placeholder="Topik bimbingan (opsional, misal: Bab 4 Pengujian Sistem)"
                    value={memo}
                    maxLength={60}
                    onChange={(e) => setMemo(e.target.value)}
                  />

                  {err || step === 'error' ? (
                    <p className="ttl-err" role="alert">
                      {err || 'Simulasi gagal diproses. Silakan coba lagi.'}
                    </p>
                  ) : null}

                  <button type="submit" className="ttl-btn ttl-btn-dark">
                    Tinjau Pembaruan <Icon d={I.arrow} size={15} />
                  </button>
                </form>
              ) : (
                <div className="ttl-review" aria-live="polite">
                  <div className="ttl-route">
                    <span>{fromBucket?.name}</span>
                    <svg
                      className="ttl-svg ttl-route-line"
                      width="80"
                      height="12"
                      viewBox="0 0 80 12"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 6h74M70 1l6 5-6 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                    </svg>
                    <span>{toBucket?.name}</span>
                  </div>
                  <div className="ttl-review-amt">{formatSessionCount(parsedSessions)}</div>
                  <dl className="ttl-dl">
                    <div>
                      <dt>Verifikasi</dt>
                      <dd>Tanda tangan QR Dosen Pembimbing · WIB</dd>
                    </div>
                    <div>
                      <dt>Sisa pada {fromBucket?.name}</dt>
                      <dd>
                        {fromBucket
                          ? formatSessionCount(
                              fromBucket.count - (step === 'done' ? 0 : parsedSessions)
                            )
                          : ''}
                      </dd>
                    </div>
                    {memo.trim() ? (
                      <div>
                        <dt>Topik</dt>
                        <dd>{memo.trim()}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {step === 'done' ? (
                    <div className="ttl-done">
                      <span className="ttl-done-ic">
                        <Icon d={I.check} size={16} stroke={2.2} />
                      </span>
                      Logbook berhasil diperbarui
                      <button type="button" className="ttl-link" onClick={reset}>
                        Simulasi lagi
                      </button>
                      <button
                        type="button"
                        className="ttl-link"
                        onClick={() => setView('overview')}
                      >
                        Lihat ringkasan
                      </button>
                    </div>
                  ) : (
                    <div className="ttl-row">
                      <button
                        type="button"
                        className="ttl-btn ttl-btn-ghost"
                        onClick={() => setStep('edit')}
                        disabled={step === 'sending'}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="ttl-btn ttl-btn-dark"
                        onClick={confirm}
                        disabled={step === 'sending'}
                        data-busy={step === 'sending' || undefined}
                      >
                        {step === 'sending' ? 'Memproses…' : 'Konfirmasi Simulasi'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="ttl-act">
              <div className="ttl-act-head">
                <h3 className="ttl-h3">Riwayat Aktivitas Akademik</h3>
                <div className="ttl-seg" role="tablist" aria-label="Filter status aktivitas">
                  {['all', 'acc', 'pending'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      role="tab"
                      aria-selected={filter === f}
                      onClick={() => setFilter(f)}
                    >
                      {f === 'all' ? 'Semua' : f === 'acc' ? 'Disetujui (ACC)' : 'Menunggu'}
                    </button>
                  ))}
                </div>
              </div>
              <ul className="ttl-ledger">
                {filteredActivity.map((a) => (
                  <li key={a.id}>
                    <span className="ttl-led-date">{a.date}</span>
                    <span className="ttl-led-text">
                      {a.text}
                      <small>{a.bucket}</small>
                    </span>
                    <span className="ttl-led-status" data-s={a.status}>
                      {a.status}
                    </span>
                    <span
                      className="ttl-led-amt"
                      data-in={a.status === 'ACC' || undefined}
                    >
                      {a.status === 'ACC' ? 'Tervalidasi QR' : 'Dalam Review'}
                    </span>
                  </li>
                ))}
                {!filteredActivity.length ? (
                  <li className="ttl-led-empty">Belum ada aktivitas pada filter ini.</li>
                ) : null}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TtlFlowCard({ title, badge, note, from, to, flash }) {
  return (
    <div className="ttl-flow" key={flash}>
      <div className="ttl-flow-top">
        <span>{title}</span>
        <b>{badge}</b>
        {note ? <em>{note}</em> : null}
      </div>
      <div className="ttl-flow-row">
        <span className="ttl-flow-chip">
          <i />
          {from}
        </span>
        <svg
          className="ttl-svg ttl-flow-arrow"
          width="44"
          height="10"
          viewBox="0 0 44 10"
          aria-hidden="true"
        >
          <path d="M1 5h38" />
          <path d="M35 1l4 4-4 4" />
        </svg>
        <span className="ttl-flow-chip ttl-flow-chip-b">
          <i />
          {to}
        </span>
      </div>
    </div>
  );
}
