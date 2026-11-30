'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  I,
  Icon,
  formatSessionCount,
  percentages,
  useTween,
} from '@/components/landing/teal-treasury-styles';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LANDING_CONTENT } from '@/lib/constants';

const SETUP_ITEMS = [
  'Pilih Track Proyek 1–3 atau Internship 1–2',
  'Pembentukan kelompok & unggah berkas proposal',
  'Validasi proposal & penetapan dosen pembimbing',
  'Aktivasi kartu kendali logbook 8 sesi bimbingan',
];

export function ScenePersiapanTrack({ active, reduced }) {
  const [done, setDone] = React.useState(reduced ? SETUP_ITEMS.length : 0);
  const [run, setRun] = React.useState(0);
  const [off, setOff] = React.useState([]);

  React.useEffect(() => {
    if (!active) return;
    if (reduced) {
      setDone(SETUP_ITEMS.length);
      return;
    }
    setDone(0);
    setOff([]);
    const ts = SETUP_ITEMS.map((_, i) => setTimeout(() => setDone(i + 1), 420 + i * 480));
    return () => ts.forEach(clearTimeout);
  }, [active, run, reduced]);

  const ready = SETUP_ITEMS.filter((_, i) => i < done && !off.includes(i)).length;

  return (
    <div className="ttl-scene ttl-scene-setup">
      <div className="ttl-setup-card">
        <div className="ttl-setup-head">
          <span>
            <b>Persiapan Akademik</b>
            <small>Mahasiswa D4 Teknik Informatika ULBI</small>
          </span>
          <button
            type="button"
            className="ttl-btn ttl-btn-dark ttl-btn-sm"
            onClick={() => setRun((r) => r + 1)}
          >
            Ulangi Tahap <Icon d={I.plus} size={14} />
          </button>
        </div>
        <ul className="ttl-setup-list">
          {SETUP_ITEMS.map((t, i) => {
            const on = i < done && !off.includes(i);
            return (
              <li key={t}>
                <button
                  type="button"
                  data-on={on || undefined}
                  data-last={i === SETUP_ITEMS.length - 1 || undefined}
                  onClick={() =>
                    i < done
                      ? setOff((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))
                      : setDone(i + 1)
                  }
                >
                  <span className="ttl-setup-ic">
                    {i === 0 ? (
                      <Icon d={I.vault} size={15} />
                    ) : i === 1 ? (
                      <Icon d={I.doc} size={15} />
                    ) : i === 2 ? (
                      <Icon d={I.shield} size={15} />
                    ) : (
                      <Icon d={I.network} size={15} />
                    )}
                  </span>
                  {t}
                  <span className="ttl-tick">
                    <Icon d={I.check} size={13} stroke={2.4} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="ttl-setup-foot">
          <span>
            {ready} dari {SETUP_ITEMS.length} tahapan siap
          </span>
          <span className="ttl-meter">
            <i style={{ width: `${(ready / SETUP_ITEMS.length) * 100}%` }} />
          </span>
          <span>{ready === SETUP_ITEMS.length ? 'Tervalidasi' : '…'}</span>
        </div>
        <svg
          className="ttl-svg ttl-cursor"
          data-at={done >= SETUP_ITEMS.length - 1 ? 'last' : undefined}
          width="22"
          height="22"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M5 3l14 7.5-6.2 1.6L10 18.5z"
            fill="var(--ttl-ink)"
            stroke="var(--ttl-paper)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

export function SceneMobileApproval({ active, accCount = 7 }) {
  const [sheet, setSheet] = React.useState(false);
  const [sesiKe, setSesiKe] = React.useState(8);
  const [state, setState] = React.useState('idle');

  React.useEffect(() => {
    if (!active) setSheet(false);
  }, [active]);

  const send = () => {
    setState('sending');
    setTimeout(() => setState('sent'), 750);
  };

  return (
    <div className="ttl-scene ttl-scene-phone">
      <span className="ttl-bokeh" aria-hidden="true" />
      <div className="ttl-chipfloat ttl-chipfloat-a" aria-hidden="true">
        <Icon d={I.check} size={12} stroke={2.4} /> Paraf QR Dosen · Valid
      </div>
      <div className="ttl-chipfloat ttl-chipfloat-b" aria-hidden="true">
        Syarat Sidang · Min. 8 Sesi
      </div>
      <div className="ttl-phone">
        <div className="ttl-phone-screen">
          <div className="ttl-phone-status">
            <span>09:30 WIB</span>
            <i />
          </div>
          <div className="ttl-phone-k">Logbook Tervalidasi</div>
          <div className="ttl-phone-bal">{accCount} / 8 Sesi</div>
          <svg
            className="ttl-svg ttl-phone-chart"
            viewBox="0 0 180 46"
            width="180"
            height="46"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 38 C20 34 28 28 44 29 S70 16 88 20 118 8 136 11 164 4 180 6"
              fill="none"
              stroke="var(--ttl-gold-bright)"
              strokeWidth="1.8"
            />
          </svg>
          <div className="ttl-phone-card">
            <span>Status Kelayakan Sidang</span>
            <b>{accCount >= 8 ? 'Memenuhi Syarat' : '1 Sesi Menuju Sidang'}</b>
          </div>
          <button
            type="button"
            className="ttl-phone-btn"
            onClick={() => setSheet(true)}
          >
            {state === 'sent' ? 'Logbook Terkirim ✓' : 'Ajukan Sesi Bimbingan'}
          </button>
          <div className="ttl-phone-sheet" data-open={sheet || undefined}>
            <div className="ttl-phone-grip" />
            {state === 'sent' ? (
              <div className="ttl-phone-sent">
                <span className="ttl-done-ic">
                  <Icon d={I.check} size={16} stroke={2.4} />
                </span>
                <b>Bimbingan ke-{sesiKe} diajukan</b>
                <small>Menunggu ACC & QR Dosen Pembimbing</small>
                <button type="button" onClick={() => setSheet(false)}>
                  Selesai
                </button>
              </div>
            ) : (
              <>
                <b>Target Sesi Bimbingan</b>
                <div className="ttl-phone-amt">Minggu ke-{sesiKe}</div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={sesiKe}
                  onChange={(e) => setSesiKe(+e.target.value)}
                  aria-label="Pilih minggu bimbingan"
                  className="ttl-range"
                  style={{ '--ttl-fill': `${((sesiKe - 1) / 7) * 100}%` }}
                  tabIndex={sheet ? 0 : -1}
                />
                <button
                  type="button"
                  onClick={send}
                  disabled={state === 'sending'}
                  tabIndex={sheet ? 0 : -1}
                >
                  {state === 'sending' ? 'Mengirim…' : 'Kirim ke Pembimbing'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const TRACK_GROUPS = [
  { name: 'Proyek 1–3', share: 0.58 },
  { name: 'Internship 1–2', share: 0.42 },
];

export function SceneMonitoringProdi({ active, buckets, colors, reduced }) {
  const [by, setBy] = React.useState('tahap');
  const total = buckets.reduce((a, b) => a + b.count, 0);
  const parts =
    by === 'tahap'
      ? buckets.map((b) => ({ name: b.name, v: b.count }))
      : [
          { name: TRACK_GROUPS[0].name, v: Math.round(total * 0.58) },
          { name: TRACK_GROUPS[1].name, v: total - Math.round(total * 0.58) },
          { name: 'Siap Sidang', v: buckets.find((b) => b.id === 'acc')?.count ?? 7 },
        ];
  const target = parts.map((p) => (active && total ? (p.v / total) * 100 : 0));
  while (target.length < 3) target.push(0);
  const w = useTween(target.slice(0, 3), reduced, 900);
  const t = useTween([active ? total : 0], reduced, 1100);
  const pct = percentages(parts.map((p) => p.v));

  return (
    <div className="ttl-scene ttl-scene-report">
      <div className="ttl-rep-card ttl-rep-back" aria-hidden="true" />
      <div className="ttl-rep-card">
        <div className="ttl-rep-head">
          <b>Rekap Monitoring Prodi</b>
          <div className="ttl-seg" role="tablist" aria-label="Kelompokkan rekap prodi">
            <button
              type="button"
              role="tab"
              aria-selected={by === 'tahap'}
              onClick={() => setBy('tahap')}
            >
              Per Tahap
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={by === 'jalur'}
              onClick={() => setBy('jalur')}
            >
              Per Jalur
            </button>
          </div>
        </div>
        <div className="ttl-k">Total Sesi & Berkas Terpantau</div>
        <div className="ttl-rep-total">{formatSessionCount(t[0])}</div>
        <div className="ttl-rep-row">
          {parts.slice(0, 3).map((p, i) => (
            <div key={p.name}>
              <span>
                <i style={{ background: colors[i % colors.length] }} />
                {p.name}
              </span>
              <b>{formatSessionCount(p.v)}</b>
            </div>
          ))}
        </div>
        <div className="ttl-break-head">
          <b>Komposisi Akademik Kohort</b>
          <span>{by === 'tahap' ? 'Berdasarkan status verifikasi' : 'Berdasarkan jalur kurikulum'}</span>
        </div>
        <div className="ttl-bar ttl-bar-lg">
          {parts.slice(0, 3).map((p, i) => (
            <span
              key={p.name}
              style={{ width: `${w[i]}%`, background: colors[i % colors.length] }}
            />
          ))}
        </div>
        <div className="ttl-legend">
          {parts.slice(0, 3).map((p, i) => (
            <span key={p.name}>
              <i style={{ background: colors[i % colors.length] }} />
              {pct[i]}% {p.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TtlFeatureScene({ index, active, reduced, buckets, colors }) {
  const k = index % 3;
  const accCount = buckets.find((b) => b.id === 'acc')?.count ?? 7;
  if (k === 0) return <ScenePersiapanTrack active={active} reduced={reduced} />;
  if (k === 1) return <SceneMobileApproval active={active} accCount={accCount} />;
  return (
    <SceneMonitoringProdi
      active={active}
      buckets={buckets}
      colors={colors}
      reduced={reduced}
    />
  );
}

const FEATURE_BLOCKS = [
  {
    title: 'Registrasi, Pemilihan Track, & Proposal Terarah',
    text: 'Mahasiswa memilih jalur Proyek 1–3 atau Internship 1–2, membentuk kelompok, dan mengunggah proposal dalam satu alur. Setiap tahapan langsung terhubung dengan validasi koordinator dan kuota pembimbing.',
  },
  {
    title: 'Verifikasi Logbook & Paraf QR Dosen Pembimbing',
    text: 'Dosen pembimbing meninjau antrean catatan konsultasi mingguan, memberi arahan revisi, dan menerbitkan tanda tangan digital berbasis QR untuk setiap sesi yang disetujui (ACC) hingga syarat minimal 8 sesi terpenuhi.',
  },
  {
    title: 'Monitoring Kohort, Jadwal Sidang, & Revisi Terpadu',
    text: 'Koordinator, Kaprodi, dan Dosen Penguji memantau distribusi tahapan angkatan, menjadwalkan sidang tanpa bentrok ruangan, menetapkan hasil evaluasi sidang, serta mengawal revisi pascasidang secara transparan.',
  },
];

export function TtlRoleStageSection({ featIndex, buckets, colors, reduced }) {
  return (
    <section id="peran" className="ttl-sec ttl-feats" data-sec="peran">
      <div className="ttl-wrap">
        <div className="ttl-label ttl-feat-label">Peran Pengguna & Orkestrasi Alur</div>
        <h2 className="ttl-h2" data-ttl-rise>
          Satu Platform untuk Seluruh Sivitas Akademika
        </h2>
        <p className="ttl-fine" style={{ fontSize: '15px', maxWidth: '680px', marginTop: '12px' }} data-ttl-rise>
          Setiap peran memiliki antarmuka khusus dengan fungsionalitas operasional yang disesuaikan dengan tanggung jawab akademik di D4 Teknik Informatika ULBI.
        </p>

        {/* Sticky 3-Scene Stage from Teal Treasury */}
        <div className="ttl-feat-grid" style={{ marginTop: '40px' }}>
          <div className="ttl-stage-col">
            <div className="ttl-stage" data-scene={featIndex % 3}>
              {FEATURE_BLOCKS.map((_, i) => (
                <div
                  key={i}
                  className="ttl-stage-layer"
                  data-on={featIndex === i || undefined}
                  aria-hidden={featIndex !== i}
                >
                  <TtlFeatureScene
                    index={i}
                    active={featIndex === i}
                    reduced={reduced}
                    buckets={buckets}
                    colors={colors}
                  />
                </div>
              ))}
              <div className="ttl-stage-count" aria-hidden="true">
                <b>{String(featIndex + 1).padStart(2, '0')}</b> /{' '}
                {String(FEATURE_BLOCKS.length).padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="ttl-feat-copy">
            {FEATURE_BLOCKS.map((f, i) => (
              <article
                key={f.title}
                className="ttl-feat"
                data-feat={i}
                data-on={featIndex === i || undefined}
              >
                <div className="ttl-feat-inline">
                  <TtlFeatureScene
                    index={i}
                    active={featIndex === i}
                    reduced={reduced}
                    buckets={buckets}
                    colors={colors}
                  />
                </div>
                <span className="ttl-feat-n">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="ttl-h3 ttl-feat-title">{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>

        {/* Interactive Role Tabs with Real Product Screenshots (Contract for tests/ui/landing.spec.js) */}
        <div className="ttl-roles-card" data-ttl-rise>
          <div className="ttl-k" style={{ marginBottom: '12px' }}>
            Pratinjau Antarmuka Berdasarkan Peran
          </div>
          <Tabs defaultValue="mahasiswa" className="w-full">
            <TabsList className="grid h-auto w-full grid-cols-3 border border-[var(--ttl-rule)] bg-[var(--ttl-page)] p-1 sm:inline-flex sm:w-auto">
              {LANDING_CONTENT.roleTabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="px-2 py-2 text-xs font-semibold sm:px-4 sm:text-sm data-[state=active]:bg-[var(--ttl-accent)] data-[state=active]:text-[var(--ttl-accent-ink)]"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {LANDING_CONTENT.roleTabs.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="outline-none">
                <div className="ttl-role-panel">
                  <div className="ttl-role-shot">
                    <div className="ttl-role-shot-in">
                      <Image
                        src={tab.screenshot}
                        alt={tab.screenshotAlt}
                        width={1280}
                        height={800}
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="ttl-pipe-tag">Peran {tab.label}</span>
                    <h3 className="ttl-h3" style={{ fontSize: '20px', marginTop: '10px' }}>
                      {tab.title}
                    </h3>
                    <div className="ttl-k" style={{ marginTop: '16px' }}>
                      Kemampuan Utama
                    </div>
                    <ul className="ttl-role-caps">
                      {tab.capabilities.map((cap) => (
                        <li key={cap}>
                          <span className="ttl-role-check">
                            <Icon d={I.check} size={11} stroke={2.4} />
                          </span>
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                    <div style={{ marginTop: '20px' }}>
                      <Link href="/login" className="ttl-btn ttl-btn-dark ttl-btn-sm w-full sm:w-auto">
                        Masuk ke Portal {tab.label}
                        <Icon d={I.arrow} size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </section>
  );
}
