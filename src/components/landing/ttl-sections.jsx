'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import {
  I,
  Icon,
  Marked,
  series,
  sparkPath,
  useSeen,
  useTween,
} from '@/components/landing/teal-treasury-styles';
import { CAMPUS_CONTACT, LANDING_CONTENT } from '@/lib/constants';

const TOTAL_DOTS = 160;
const MIN_SYARAT_SIDANG = 8;
const MAX_SIMULASI_SESI = 16;

export function TtlPipelineCoverageSection({ reduced }) {
  const [sessions, setSessions] = React.useState(8);
  const calcRef = React.useRef(null);
  const seen = useSeen(calcRef);

  const effective = seen ? sessions : 0;
  const wajibMet = Math.min(effective, MIN_SYARAT_SIDANG);
  const pengayaan = Math.max(0, effective - MIN_SYARAT_SIDANG);
  const pctKelayakan = Math.round((wajibMet / MIN_SYARAT_SIDANG) * 100);
  const litDots = Math.round((effective / MAX_SIMULASI_SESI) * TOTAL_DOTS);
  const shown = useTween([wajibMet, pctKelayakan, pengayaan], reduced, 650);
  const fillPct = ((sessions - 1) / (MAX_SIMULASI_SESI - 1)) * 100;

  return (
    <section id="alur" className="ttl-sec ttl-cov" data-sec="alur">
      <div className="ttl-wrap">
        <div className="ttl-label">Alur Akademik & Standar Kelayakan</div>
        <h2 className="ttl-h2 ttl-cov-title" style={{ marginTop: '10px' }} data-ttl-rise>
          <Marked text="Satu Rangkaian Proses Akademik yang *Terukur*" />
        </h2>
        <p className="ttl-fine" style={{ fontSize: '15px', maxWidth: '720px', marginTop: '12px' }} data-ttl-rise>
          Delapan tahapan akademik terintegrasi dengan pembagian wewenang yang jelas antara Mahasiswa, Dosen Pembimbing, Dosen Penguji, dan Pengelola Program Studi.
        </p>

        {/* 8 Academic Pipeline Stages (Required by tests/ui/landing.spec.js) */}
        <div className="ttl-pipe-grid">
          {LANDING_CONTENT.pipeline.map((item, index) => (
            <div key={item.stage} className="ttl-pipe-card" data-ttl-rise>
              <div>
                <div className="ttl-pipe-top">
                  <span className="ttl-pipe-num">{index + 1}</span>
                  <span className="ttl-pipe-tag">Tahap {index + 1}</span>
                </div>
                <h3 className="ttl-h3" style={{ fontSize: '16px' }}>
                  {item.stage}
                </h3>
                <p className="ttl-fine" style={{ marginTop: '6px' }}>
                  {item.desc}
                </p>
              </div>
              <div className="ttl-pipe-foot">
                <small>Peran Pelaksana</small>
                <span>{item.role}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Session Eligibility Simulator (Adapted from Coverage Calculator) */}
        <div className="ttl-cov-calc" ref={calcRef} data-ttl-rise data-testid="ttl-eligibility-simulator">
          <div className="ttl-cov-ctl">
            <div className="ttl-k">Simulator Pemenuhan Syarat Logbook Bimbingan</div>
            <div className="ttl-cov-dep">{sessions} Sesi Tercatat</div>
            <input
              type="range"
              className="ttl-range ttl-range-lg"
              min={1}
              max={MAX_SIMULASI_SESI}
              value={sessions}
              onChange={(e) => setSessions(Number(e.target.value))}
              aria-label="Simulasi jumlah sesi bimbingan"
              aria-valuetext={`${sessions} sesi bimbingan`}
              style={{ '--ttl-fill': `${fillPct}%` }}
            />
            <div className="ttl-cov-scale">
              <span>1 Sesi (Awal)</span>
              <span>8 Sesi (Syarat Sidang)</span>
              <span>16 Sesi (Intensif)</span>
            </div>
            <dl className="ttl-cov-out">
              <div>
                <dt>Sesi Wajib Terpenuhi</dt>
                <dd>{Math.round(shown[0])} / 8</dd>
              </div>
              <div>
                <dt>Kesiapan Maju Sidang</dt>
                <dd>{Math.round(shown[1])}%</dd>
              </div>
              <div data-over={pengayaan > 0 || undefined}>
                <dt>Sesi Pengayaan</dt>
                <dd>+{Math.round(shown[2])} Sesi</dd>
              </div>
            </dl>
            <p className="ttl-fine">
              {sessions >= MIN_SYARAT_SIDANG
                ? 'Mahasiswa telah memenuhi syarat minimal 8 sesi bimbingan disetujui (ACC) untuk mengunggah laporan sidang dan dijadwalkan oleh koordinator.'
                : `Masih membutuhkan ${MIN_SYARAT_SIDANG - sessions} sesi bimbingan disetujui (ACC) lagi sebelum fitur pendaftaran sidang terbuka.`}
            </p>
          </div>
          <div className="ttl-dots-wrap">
            <div
              className="ttl-dots"
              role="img"
              aria-label={`${litDots} dari ${TOTAL_DOTS} unit progres bimbingan aktif`}
            >
              {Array.from({ length: TOTAL_DOTS }, (_, i) => (
                <i
                  key={i}
                  data-on={i < litDots || undefined}
                  style={{
                    transitionDelay: reduced ? '0ms' : `${Math.min(i, 160) * 1.5}ms`,
                  }}
                />
              ))}
            </div>
            <p className="ttl-fine">
              Setiap grup 10 titik merepresentasikan 1 sesi konsultasi bimbingan resmi beserta log catatan, paraf QR dosen pembimbing, dan riwayat verifikasi berkas.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const DELIVERABLE_ITEMS = [
  'Proyek 1: Aplikasi Implementor siap demo, nilai tambah CRUD, draf buku, dan poster akademik',
  'Proyek 2: Aplikasi Code Coverage (CRUD RDBMS), draf jurnal, laporan metodologi riset, dan poster',
  'Proyek 3: Aplikasi Web Services (Doc API), draf jurnal, buku tutorial, dan poster diseminasi',
  'Internship 1 & 2: Logbook bimbingan magang industri tervalidasi dan laporan akhir sidang',
];

export function TtlTrackStandardsSection({ reduced }) {
  const [addonOpen, setAddonOpen] = React.useState(false);
  const [groupCount, setGroupCount] = React.useState(6);

  // Manual spreadsheet/chat tracking hours vs centralized Kavana tracking hours per semester
  const manualHours = groupCount * 14 + 18;
  const kavanaHours = groupCount * 3 + 4;
  const bars = useTween([manualHours, kavanaHours], reduced, 600);
  const top = Math.max(manualHours, kavanaHours, 1);

  return (
    <section id="luaran" className="ttl-sec ttl-price" data-sec="luaran">
      <span className="ttl-price-glow" aria-hidden="true" />
      <div className="ttl-wrap ttl-split">
        <div className="ttl-label">Standar Kurikulum & Luaran</div>
        <div>
          <h2 className="ttl-price-big" data-ttl-rise>
            <span>8 Sesi</span> syarat utama bimbingan
          </h2>
          <p className="ttl-price-intro" data-ttl-rise>
            Digunakan secara internal oleh Program Studi D4 Teknik Informatika ULBI tanpa biaya berlangganan, mencakup seluruh standar luaran:
          </p>
          <ul className="ttl-price-list">
            {DELIVERABLE_ITEMS.map((item) => (
              <li key={item} data-ttl-rise>
                <svg
                  className="ttl-svg ttl-price-check"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d={I.check} />
                </svg>
                {item}
              </li>
            ))}
            <li data-ttl-rise className="ttl-price-addon">
              <button
                type="button"
                aria-expanded={addonOpen}
                onClick={() => setAddonOpen((a) => !a)}
              >
                <span className="ttl-plus" data-open={addonOpen || undefined}>
                  <Icon d={I.plus} size={16} />
                </span>
                Verifikasi Tanda Tangan QR Digital & Audit Log Terpusat
              </button>
              <div className="ttl-collapse" data-open={addonOpen || undefined}>
                <div>
                  <p>
                    Setiap sesi bimbingan yang disetujui dosen menerbitkan token QR kriptografis yang dapat diverifikasi keasliannya secara publik saat pemeriksaan kelayakan berkas sidang.
                  </p>
                </div>
              </div>
            </li>
          </ul>

          <div className="ttl-compare" data-ttl-rise data-testid="ttl-cohort-stepper">
            <div className="ttl-compare-head">
              <span>Simulasi Beban Administrasi Kelompok / Mahasiswa Bimbingan</span>
              <div className="ttl-step">
                <button
                  type="button"
                  onClick={() => setGroupCount((v) => Math.max(1, v - 1))}
                  aria-label="Kurangi jumlah kelompok"
                >
                  −
                </button>
                <output aria-live="polite">{groupCount}</output>
                <button
                  type="button"
                  onClick={() => setGroupCount((v) => Math.min(40, v + 1))}
                  aria-label="Tambah jumlah kelompok"
                >
                  +
                </button>
              </div>
            </div>
            <div className="ttl-cbar">
              <span>Rekap Manual Terpisah</span>
              <i style={{ width: `${(bars[0] / top) * 100}%` }} />
              <b>{Math.round(bars[0])} berkas/smt</b>
            </div>
            <div className="ttl-cbar ttl-cbar-us">
              <span>Terintegrasi di Kavana</span>
              <i style={{ width: `${(bars[1] / top) * 100}%` }} />
              <b>{Math.round(bars[1])} alur/smt</b>
            </div>
            <p className="ttl-fine">
              Ilustrasi efisiensi konsolidasi proposal, 8 logbook mingguan, naskah laporan, dan berita acara revisi sidang dalam satu repositori prodi.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TtlFaqSection() {
  const [openIndex, setOpenIndex] = React.useState(0);
  const items = LANDING_CONTENT.faqTeaser.items;

  return (
    <section id="faq" className="ttl-sec ttl-faq" data-sec="faq">
      <div className="ttl-wrap ttl-split">
        <div className="ttl-label">FAQ Sistem</div>
        <div>
          <h2 className="ttl-h2 ttl-faq-title" data-ttl-rise>
            <Marked text={LANDING_CONTENT.faqTeaser.title} />
          </h2>
          <p className="ttl-fine" style={{ fontSize: '15px', marginBottom: '28px', maxWidth: '680px' }} data-ttl-rise>
            {LANDING_CONTENT.faqTeaser.description}
          </p>
          <ul className="ttl-faq-list">
            {items.map((it, i) => (
              <li key={it.q} data-ttl-rise>
                <button
                  type="button"
                  aria-expanded={openIndex === i}
                  onClick={() => setOpenIndex((o) => (o === i ? -1 : i))}
                >
                  <span>{it.q}</span>
                  <span className="ttl-plus" data-open={openIndex === i || undefined}>
                    <Icon d={I.plus} size={16} />
                  </span>
                </button>
                <div className="ttl-collapse" data-open={openIndex === i || undefined}>
                  <div>
                    <p>{it.a}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="ttl-faq-more" data-ttl-rise>
            <Link
              href={LANDING_CONTENT.faqTeaser.ctaHref}
              className="ttl-btn ttl-btn-ghost ttl-btn-sm"
            >
              {LANDING_CONTENT.faqTeaser.ctaLabel}
              <Icon d={I.arrow} size={14} />
            </Link>
            <span className="ttl-fine">
              Pertanyaan lebih lanjut:{' '}
              <a href={`mailto:${CAMPUS_CONTACT.email}`} className="ttl-link">
                {CAMPUS_CONTACT.email}
              </a>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TtlCtaSection({ reduced }) {
  const router = useRouter();
  const cardRef = React.useRef(null);

  React.useEffect(() => {
    const card = cardRef.current;
    if (!card || reduced) return;
    const blobs = Array.from(card.querySelectorAll('.ttl-blob'));
    const movers = blobs.map((b, i) => ({
      x: gsap.quickTo(b, 'x', { duration: 1.4 + i * 0.5, ease: 'power3.out' }),
      y: gsap.quickTo(b, 'y', { duration: 1.4 + i * 0.5, ease: 'power3.out' }),
    }));
    const move = (e) => {
      const r = card.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2;
      const dy = e.clientY - r.top - r.height / 2;
      movers.forEach((m, i) => {
        const k = [0.35, -0.25, 0.18][i] ?? 0.2;
        m.x(dx * k);
        m.y(dy * k);
      });
    };
    card.addEventListener('pointermove', move);
    return () => {
      card.removeEventListener('pointermove', move);
      blobs.forEach((b) => gsap.killTweensOf(b));
    };
  }, [reduced]);

  return (
    <section id="mulai" className="ttl-sec ttl-cta-sec" data-sec="mulai">
      <div className="ttl-wrap">
        <div className="ttl-cta" ref={cardRef}>
          <span className="ttl-blob ttl-blob-a" aria-hidden="true" />
          <span className="ttl-blob ttl-blob-b" aria-hidden="true" />
          <span className="ttl-blob ttl-blob-c" aria-hidden="true" />
          <span className="ttl-grain" aria-hidden="true" />
          <div className="ttl-cta-in">
            <h2 className="ttl-h2">
              <Marked text="Siap Memulai Bimbingan Akademik di *Kavana*?" />
            </h2>
            <p>
              Masuk dengan akun sivitas akademika D4 Teknik Informatika ULBI atau daftarkan akun mahasiswa untuk memulai pengajuan track, proposal, dan logbook bimbingan.
            </p>
            <div className="ttl-cta-row">
              <Link href="/register" className="ttl-btn ttl-btn-dark">
                Daftar Akun Mahasiswa
                <Icon d={I.arrow} size={15} />
              </Link>
              <Link href="/login" className="ttl-btn ttl-btn-glass">
                Masuk Sistem
              </Link>
              <button
                type="button"
                className="ttl-btn ttl-btn-ghost"
                onClick={() => router.push('/panduan-pengguna')}
              >
                Baca Panduan Pengguna
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Dial() {
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  return (
    <svg
      className="ttl-svg ttl-dial"
      viewBox="0 0 320 320"
      width="320"
      height="320"
      aria-hidden="true"
    >
      <circle
        cx="160"
        cy="160"
        r="152"
        fill="none"
        stroke="var(--ttl-deep-muted)"
        strokeOpacity="0.35"
      />
      <g className="ttl-dial-ticks">
        {ticks.map((i) => {
          const a = (i / ticks.length) * Math.PI * 2;
          const long = i % 6 === 0;
          const r1 = long ? 128 : 136;
          return (
            <line
              key={i}
              x1={(160 + Math.cos(a) * r1).toFixed(2)}
              y1={(160 + Math.sin(a) * r1).toFixed(2)}
              x2={(160 + Math.cos(a) * 146).toFixed(2)}
              y2={(160 + Math.sin(a) * 146).toFixed(2)}
              stroke="var(--ttl-deep-ink)"
              strokeOpacity={long ? 0.7 : 0.3}
              strokeWidth={long ? 1.6 : 1}
            />
          );
        })}
      </g>
      <g className="ttl-dial-ring">
        <circle
          cx="160"
          cy="160"
          r="112"
          fill="none"
          stroke="var(--ttl-deep-muted)"
          strokeOpacity="0.4"
          strokeDasharray="2 6"
        />
        <circle cx="160" cy="48" r="5" fill="var(--ttl-gold-bright)" />
        <circle cx="272" cy="160" r="3" fill="var(--ttl-deep-ink)" />
      </g>
      <circle
        cx="160"
        cy="160"
        r="88"
        fill="none"
        stroke="var(--ttl-deep-muted)"
        strokeOpacity="0.3"
      />
      <circle cx="160" cy="160" r="66" fill="var(--ttl-lilac)" />
      <circle cx="160" cy="160" r="44" fill="var(--ttl-deep)" fillOpacity="0.12" />
      <g
        transform="translate(136 134)"
        fill="none"
        stroke="var(--ttl-lilac-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M4 44h40M8 44V22l16-12 16 12v22M18 44V32h12v12" />
        <circle cx="24" cy="22" r="3" fill="var(--ttl-gold)" stroke="none" />
      </g>
    </svg>
  );
}

export function TtlOperatingDialSection({ go }) {
  return (
    <section className="ttl-sec ttl-op-sec">
      <div className="ttl-wrap">
        <div className="ttl-op">
          <div className="ttl-op-copy">
            <h2 className="ttl-h2">
              <Marked text="Sinkronisasi Kalender Periode & *Kuota Pembimbing* Prodi" />
            </h2>
            <p>
              Koordinator dan Ketua Program Studi mengelola rentang waktu pendaftaran proposal, batas akhir logbook bimbingan, serta distribusi beban dosen pembimbing dan penguji dalam satu kalender operasional.
            </p>
            <a className="ttl-link-arrow" href="#alur" onClick={go('#alur')}>
              Pelajari tahapan & simulator kelayakan sidang
              <Icon d={I.arrow} size={15} />
            </a>
          </div>
          <div className="ttl-op-art">
            <Dial />
          </div>
        </div>
      </div>
    </section>
  );
}

function ResourceArt({ art, i, uid }) {
  const gradId = `kavana-res-${uid}-${i}`;
  if (art === 'dashboard') {
    return (
      <div className="ttl-art ttl-art-dash" aria-hidden="true">
        <div className="ttl-art-win">
          <i />
          <i />
          <i />
          <span className="ttl-art-side" />
          <b>Proyek 1 · Implementor</b>
          <span className="ttl-art-bars">
            <em style={{ width: '35%' }} />
            <em style={{ width: '50%' }} />
            <em style={{ width: '15%' }} />
          </span>
          <span className="ttl-art-rows" />
        </div>
      </div>
    );
  }
  if (art === 'report') {
    return (
      <div className="ttl-art ttl-art-report" aria-hidden="true">
        <div className="ttl-art-paper">
          <small>Standar · RDBMS</small>
          <b>
            Luaran
            <br />
            Proyek 2
            <br />
            & Jurnal
          </b>
          <svg className="ttl-svg" viewBox="0 0 120 60" width="120" height="60">
            {Array.from({ length: 12 }, (_, k) => (
              <rect
                key={k}
                x={k * 10}
                y={60 - (12 + ((k * 37) % 41))}
                width="6"
                height={12 + ((k * 37) % 41)}
                fill={k === 9 ? 'var(--ttl-gold)' : 'var(--ttl-ink)'}
                opacity={k === 9 ? 1 : 0.18}
              />
            ))}
          </svg>
        </div>
      </div>
    );
  }
  const lines = art === 'multi' ? 3 : 1;
  return (
    <div className="ttl-art ttl-art-chart" aria-hidden="true">
      <svg
        className="ttl-svg"
        viewBox="0 0 240 140"
        width="240"
        height="140"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--ttl-gold)" stopOpacity="0.25" />
            <stop offset="1" stopColor="var(--ttl-gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[28, 56, 84, 112].map((y) => (
          <line key={y} x1="0" x2="240" y1={y} y2={y} stroke="var(--ttl-rule)" />
        ))}
        {Array.from({ length: lines }, (_, k) => {
          const s = series(7 + i * 13 + k * 5, 24, 0.12, 0.03 - k * 0.012);
          const p = sparkPath(s, 240, 140, 18 + k * 8);
          return (
            <g key={k}>
              {k === 0 ? <path d={p.area} fill={`url(#${gradId})`} /> : null}
              <path
                d={p.line}
                fill="none"
                stroke={['var(--ttl-gold)', 'var(--ttl-ink)', 'var(--ttl-chart-c)'][k]}
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const KAVANA_RESOURCES = [
  {
    title: 'Spesifikasi & Artefak Luaran Proyek 1 (Aplikasi Implementor)',
    tag: 'Luaran Proyek 1',
    art: 'dashboard',
    href: '/luaran-proyek-1',
  },
  {
    title: 'Spesifikasi & Artefak Luaran Proyek 2 (CRUD RDBMS & Metodologi Riset)',
    tag: 'Luaran Proyek 2',
    art: 'report',
    href: '/luaran-proyek-2',
  },
  {
    title: 'Spesifikasi & Artefak Luaran Proyek 3 (Web Services & Doc API)',
    tag: 'Luaran Proyek 3',
    art: 'line',
    href: '/luaran-proyek-3',
  },
  {
    title: 'Panduan Lengkap Penggunaan Sistem Bimbingan Online Kavana',
    tag: 'Panduan Pengguna',
    art: 'multi',
    href: '/panduan-pengguna',
  },
];

export function TtlResourcesSection({ uid }) {
  return (
    <section className="ttl-sec ttl-res" data-sec="resources">
      <div className="ttl-wrap">
        <h2 className="ttl-h2 ttl-res-title" data-ttl-rise>
          <Marked text="*Referensi & Standar Luaran* untuk Mendukung Kelancaran Proyek dan Sidang Akademik" />
        </h2>
        <div className="ttl-res-grid">
          {KAVANA_RESOURCES.map((r, i) => (
            <Link key={r.title} className="ttl-res-card" href={r.href}>
              <div className="ttl-res-thumb">
                <ResourceArt art={r.art} i={i} uid={uid} />
              </div>
              <div className="ttl-res-cap">
                <b>{r.title}</b>
                <span>
                  {r.tag}
                  <Icon d={I.arrow} size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
