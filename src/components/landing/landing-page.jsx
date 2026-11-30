'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  I,
  Icon,
  KAVANA_TTL_PALETTE,
  Marked,
  TTL_CSS,
  formatStat,
  markedWords,
  useIso,
  useReduced,
  useSeen,
  useTween,
} from '@/components/landing/teal-treasury-styles';
import {
  DEFAULT_KAVANA_ACTIVITY,
  DEFAULT_KAVANA_BUCKETS,
  TtlFlowCard,
  TtlHeroDashboard,
} from '@/components/landing/ttl-hero-dashboard';
import { TtlRoleStageSection } from '@/components/landing/ttl-feature-scenes';
import {
  TtlCtaSection,
  TtlFaqSection,
  TtlOperatingDialSection,
  TtlPipelineCoverageSection,
  TtlResourcesSection,
  TtlTrackStandardsSection,
} from '@/components/landing/ttl-sections';
import { CAMPUS_CONTACT, LANDING_CONTENT } from '@/lib/constants';

const NAV_FOLD_ITEMS = [
  {
    label: 'Alur 8 Tahap & Simulator Sidang',
    text: 'Rangkaian tahapan dari registrasi hingga revisi pascasidang beserta simulator 8 sesi.',
    href: '#alur',
  },
  {
    label: 'Peran Sivitas & Sticky Stage',
    text: 'Ruang kerja khusus Mahasiswa, Dosen Pembimbing, Koordinator, dan Kaprodi.',
    href: '#peran',
  },
  {
    label: 'Standar Luaran Proyek 1–3',
    text: 'Artefak wajib kurikulum D4 Teknik Informatika ULBI dan verifikasi QR digital.',
    href: '#luaran',
  },
];

const KAVANA_STATS = [
  { value: 8, suffix: ' Sesi', label: 'Syarat minimal bimbingan resmi sebelum pendaftaran sidang' },
  { value: 8, suffix: ' Tahap', label: 'Rangkaian alur akademik terukur dari registrasi hingga revisi' },
  { value: 5, suffix: ' Jalur', label: 'Pilihan Track Proyek 1–3 & Internship 1–2 D4TI ULBI' },
];

function StatTile({ s, reduced }) {
  const ref = React.useRef(null);
  const seen = useSeen(ref);
  const [v] = useTween([seen ? s.value : 0], reduced, 1400);
  return (
    <div className="ttl-stat" ref={ref}>
      <span className="ttl-stat-rule" aria-hidden="true" />
      <b aria-label={formatStat(s, s.value)}>
        {formatStat(s, s.decimals ? v : Math.round(v))}
      </b>
      <span>{s.label}</span>
    </div>
  );
}

function TtlNav({ scrolled, go }) {
  const [open, setOpen] = React.useState(false);
  const [sheet, setSheet] = React.useState(false);
  const boxRef = React.useRef(null);

  React.useEffect(() => {
    if (!open && !sheet) return;
    const away = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
        setSheet(false);
      }
    };
    const esc = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setSheet(false);
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open, sheet]);

  const close = (href) => (e) => {
    setOpen(false);
    setSheet(false);
    go(href)(e);
  };

  return (
    <header className="ttl-nav" data-scrolled={scrolled || undefined}>
      <div className="ttl-nav-in" ref={boxRef}>
        <Link href="/" className="ttl-brand" onClick={close('#top')}>
          <span className="sr-only">Kavana — kembali ke beranda: </span>
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              border: '1px solid var(--ttl-rule)',
              background: 'var(--ttl-paper)',
              flex: 'none',
            }}
          >
            <Image
              src="/D4TI.png"
              alt="Logo D4 Teknik Informatika ULBI"
              width={26}
              height={26}
              className="h-6 w-6 object-contain"
              priority
            />
          </span>
          <span>
            <span>{LANDING_CONTENT.brand.name}</span>
            <span className="ttl-brand-sub">{LANDING_CONTENT.brand.subtitle}</span>
          </span>
        </Link>

        <nav className="ttl-nav-links" aria-label="Navigasi utama">
          <div
            className="ttl-prod"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
          >
            <button
              type="button"
              className="ttl-nav-link"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              Eksplorasi <Icon d={I.down} size={13} className="ttl-caret" />
            </button>
            <div className="ttl-prod-panel" data-open={open || undefined}>
              {NAV_FOLD_ITEMS.map((p, i) => (
                <a
                  key={p.label}
                  href={p.href}
                  className="ttl-prod-item"
                  onClick={close(p.href)}
                  tabIndex={open ? 0 : -1}
                >
                  <span className="ttl-prod-ic">
                    <Icon d={[I.grid, I.vault, I.shield][i % 3]} size={17} />
                  </span>
                  <span>
                    <b>{p.label}</b>
                    <small>{p.text}</small>
                  </span>
                </a>
              ))}
            </div>
          </div>

          {LANDING_CONTENT.nav.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="ttl-nav-link"
              onClick={close(item.href)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="ttl-nav-end">
          <Link
            href={LANDING_CONTENT.hero.secondaryCta.href}
            className="ttl-nav-link ttl-nav-login"
          >
            {LANDING_CONTENT.hero.secondaryCta.label}
          </Link>
          <Link
            href={LANDING_CONTENT.hero.primaryCta.href}
            className="ttl-btn ttl-btn-dark ttl-btn-sm ttl-hide-sm"
          >
            {LANDING_CONTENT.hero.primaryCta.label}
          </Link>
          <button
            type="button"
            className="ttl-burger"
            aria-label={sheet ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={sheet}
            onClick={() => setSheet((s) => !s)}
          >
            <Icon d={sheet ? I.close : I.menu} size={18} />
          </button>
        </div>

        <div className="ttl-sheet" data-open={sheet || undefined}>
          {LANDING_CONTENT.nav.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={close(l.href)}
              tabIndex={sheet ? 0 : -1}
            >
              {l.label}
              <Icon d={I.arrow} size={15} />
            </a>
          ))}
          <div className="ttl-sheet-actions">
            <Link
              href="/login"
              className="ttl-btn ttl-btn-ghost ttl-btn-sm"
              tabIndex={sheet ? 0 : -1}
              onClick={() => setSheet(false)}
            >
              Masuk Sistem
            </Link>
            <Link
              href="/register"
              className="ttl-btn ttl-btn-dark ttl-btn-sm"
              tabIndex={sheet ? 0 : -1}
              onClick={() => setSheet(false)}
            >
              Daftar Akun
              <Icon d={I.arrow} size={14} />
            </Link>
          </div>
        </div>
      </div>
      <span className="ttl-progress" aria-hidden="true" />
    </header>
  );
}

export default function LandingPage() {
  const pal = KAVANA_TTL_PALETTE;
  const reduced = useReduced();
  const rootRef = React.useRef(null);
  const sentinelRef = React.useRef(null);
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');

  const [buckets, setBuckets] = React.useState(DEFAULT_KAVANA_BUCKETS);
  const [activity, setActivity] = React.useState(DEFAULT_KAVANA_ACTIVITY);
  const [lastFlow, setLastFlow] = React.useState({
    badge: '1 Sesi ACC',
    from: 'Menunggu Verifikasi',
    to: 'Disetujui (ACC QR)',
    n: 0,
  });
  const [scrolled, setScrolled] = React.useState(false);
  const [featIndex, setFeatIndex] = React.useState(0);
  const bucketsRef = React.useRef(buckets);
  bucketsRef.current = buckets;

  const colors = [...pal.chart];

  const go = React.useCallback(
    (href) => (e) => {
      if (!href || !href.startsWith('#')) return;
      const root = rootRef.current;
      if (!root) return;
      const id = href.slice(1);
      const el =
        id === 'top' || id === ''
          ? root
          : root.querySelector(`#${id}, [data-sec="${id}"]`);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    },
    [reduced]
  );

  const confirmMove = React.useCallback(async (move) => {
    await new Promise((r) => setTimeout(r, 450));
    const current = bucketsRef.current;
    const fromBucket = current.find((b) => b.id === move.from);
    const toBucket = current.find((b) => b.id === move.to);
    if (!fromBucket || !toBucket || move.sessions > fromBucket.count) return false;

    const nextBuckets = current.map((b) =>
      b.id === fromBucket.id
        ? { ...b, count: b.count - move.sessions }
        : b.id === toBucket.id
          ? { ...b, count: b.count + move.sessions }
          : b
    );
    setBuckets(nextBuckets);
    setActivity((list) => [
      {
        id: `sim-${Date.now()}`,
        date: 'Hari ini',
        text: `${move.memo} (${move.sessions} sesi → ${toBucket.name})`,
        bucket: toBucket.name,
        sessions: move.sessions,
        status: toBucket.id === 'acc' ? 'ACC' : 'Menunggu',
      },
      ...list,
    ]);
    setLastFlow((l) => ({
      badge: `${move.sessions} Sesi`,
      from: fromBucket.name,
      to: toBucket.name,
      n: l.n + 1,
    }));
    return true;
  }, []);

  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const blocks = Array.from(root.querySelectorAll('[data-feat]'));
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) setFeatIndex(Number(e.target.dataset.feat || 0));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    blocks.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);

  useIso(() => {
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);
    const q = gsap.utils.selector(root);
    const one = (s) => q(s)[0];
    const mm = gsap.matchMedia();

    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        wide: '(min-width: 900px)',
      },
      (ctx) => {
        const { motion, wide } = ctx.conditions;
        if (!motion) return;

        gsap.fromTo(
          q('.ttl-progress'),
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: root,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.3,
            },
          }
        );

        const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
        intro
          .from(q('.ttl-hero-word'), {
            yPercent: 110,
            rotate: 2,
            duration: 0.95,
            stagger: 0.04,
          })
          .from(
            q('.ttl-hero-fade'),
            { y: 14, autoAlpha: 0, duration: 0.75, stagger: 0.07 },
            '-=0.65'
          );

        const device = one('.ttl-device');
        if (device && wide) {
          gsap.fromTo(
            device,
            { rotateX: 18, scale: 0.93, y: -8 },
            {
              rotateX: 0,
              scale: 1,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: one('.ttl-device-wrap'),
                start: 'top 95%',
                end: 'top 20%',
                scrub: 0.6,
              },
            }
          );
        }

        if (wide) {
          q('.ttl-float-in').forEach((el, i) =>
            gsap.to(el, {
              y: -60 - i * 50,
              rotate: i ? 2 : -2,
              ease: 'none',
              scrollTrigger: {
                trigger: one('.ttl-hero'),
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            })
          );
        }

        const words = q('.ttl-bword');
        if (words.length) {
          gsap.fromTo(
            words,
            { opacity: 0.22 },
            {
              opacity: 1,
              stagger: 0.05,
              ease: 'none',
              scrollTrigger: {
                trigger: one('.ttl-benefits-text'),
                start: 'top 84%',
                end: 'bottom 48%',
                scrub: true,
              },
            }
          );
        }

        gsap.fromTo(
          q('.ttl-stat-rule'),
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.1,
            ease: 'power3.inOut',
            stagger: 0.12,
            scrollTrigger: { trigger: one('.ttl-stats'), start: 'top 85%', once: true },
          }
        );

        q('.ttl-stage, .ttl-feat-inline').forEach((el) =>
          gsap.fromTo(
            el,
            { clipPath: 'inset(6% 5% 6% 5% round 24px)', scale: 0.97 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 12px)',
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                end: 'top 42%',
                scrub: 0.6,
              },
            }
          )
        );

        gsap.fromTo(
          q('.ttl-price-check path'),
          { strokeDashoffset: 26 },
          {
            strokeDashoffset: 0,
            duration: 0.7,
            ease: 'power2.out',
            stagger: 0.14,
            scrollTrigger: {
              trigger: one('.ttl-price-list'),
              start: 'top 82%',
              once: true,
            },
          }
        );

        const op = one('.ttl-op');
        if (op) {
          gsap.to(q('.ttl-dial-ticks'), {
            rotation: 140,
            svgOrigin: '160 160',
            ease: 'none',
            scrollTrigger: {
              trigger: op,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          });
          gsap.to(q('.ttl-dial-ring'), {
            rotation: -220,
            svgOrigin: '160 160',
            ease: 'none',
            scrollTrigger: {
              trigger: op,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          });
        }

        const big = one('.ttl-bigmark');
        if (big) {
          gsap.from(q('.ttl-bigmark span'), {
            yPercent: 100,
            ease: 'none',
            stagger: 0.04,
            scrollTrigger: {
              trigger: big,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 0.6,
            },
          });
        }
      }
    );

    let t = 0;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            clearTimeout(t);
            t = window.setTimeout(() => ScrollTrigger.refresh(), 160);
          })
        : null;
    ro?.observe(root);

    return () => {
      ro?.disconnect();
      clearTimeout(t);
      mm.revert();
    };
  }, []);

  const heroMarkedTitle =
    '*Proposal, bimbingan,* sidang, dan revisi D4 Teknik Informatika dalam satu alur.';

  const rootStyle = {
    '--ttl-h': '100svh',
    '--ttl-page': pal.page,
    '--ttl-paper': pal.paper,
    '--ttl-ink': pal.ink,
    '--ttl-muted': pal.muted,
    '--ttl-rule': pal.rule,
    '--ttl-deep': pal.deep,
    '--ttl-deep-ink': pal.deepInk,
    '--ttl-deep-muted': pal.deepMuted,
    '--ttl-gold': pal.gold,
    '--ttl-gold-bright': pal.goldBright,
    '--ttl-lilac': pal.lilac,
    '--ttl-lilac-ink': pal.lilacInk,
    '--ttl-accent': pal.accent,
    '--ttl-accent-ink': pal.accentInk,
    '--ttl-good': pal.good,
    '--ttl-chart-c': pal.chart[2],
    '--ttl-glow-a': pal.glow[0],
    '--ttl-glow-b': pal.glow[1],
    '--ttl-glow-c': pal.glow[2],
  };

  return (
    <div id="top" ref={rootRef} className="ttl-root" style={rootStyle} data-sec="top">
      <style>{TTL_CSS}</style>
      <span ref={sentinelRef} className="ttl-sentinel" aria-hidden="true" />
      <TtlNav scrolled={scrolled} go={go} />

      <main>
        {/* 1. Hero Section + 3D Interactive Bezel Dashboard */}
        <section className="ttl-hero" data-sec="dashboard">
          <span className="ttl-hero-glow" aria-hidden="true" />
          <span className="ttl-hero-grid" aria-hidden="true" />
          <div className="ttl-wrap ttl-hero-head">
            <div className="ttl-hero-badge">
              <i />
              <span>{LANDING_CONTENT.hero.badge}</span>
            </div>

            <h1 className="ttl-h1">
              {markedWords(heroMarkedTitle).map((w, i, all) => (
                <React.Fragment key={i}>
                  <span className="ttl-mask">
                    <span className="ttl-hero-word">
                      <span className={w.mark ? 'ttl-gold' : undefined}>{w.word}</span>
                      {w.tail}
                    </span>
                  </span>
                  {w.br ? <br /> : w.glue || i === all.length - 1 ? null : ' '}
                </React.Fragment>
              ))}
            </h1>

            <p className="ttl-hero-text ttl-hero-fade">
              {LANDING_CONTENT.hero.description}
            </p>

            <div className="ttl-hero-ctas ttl-hero-fade">
              <Link
                className="ttl-btn ttl-btn-dark"
                href={LANDING_CONTENT.hero.primaryCta.href}
              >
                {LANDING_CONTENT.hero.primaryCta.label}
                <Icon d={I.arrow} size={15} />
              </Link>
              <Link
                className="ttl-btn ttl-btn-lilac"
                href={LANDING_CONTENT.hero.secondaryCta.href}
              >
                {LANDING_CONTENT.hero.secondaryCta.label}
              </Link>
            </div>

            <div className="ttl-hero-pills ttl-hero-fade">
              <span>
                <Icon d={I.check} size={14} stroke={2.4} /> Kurikulum resmi D4TI ULBI
              </span>
              <span>
                <Icon d={I.check} size={14} stroke={2.4} /> Logbook bimbingan tervalidasi QR
              </span>
              <span>
                <Icon d={I.check} size={14} stroke={2.4} /> Alur sidang & revisi terdokumentasi
              </span>
            </div>
          </div>

          <div className="ttl-device-wrap">
            <div className="ttl-device">
              <div className="ttl-device-bezel">
                <TtlHeroDashboard
                  brand={LANDING_CONTENT.brand.name}
                  buckets={buckets}
                  activity={activity}
                  colors={colors}
                  reduced={reduced}
                  onConfirmMove={confirmMove}
                />
              </div>
            </div>

            <div className="ttl-floats" aria-live="polite">
              <div className="ttl-float">
                <div className="ttl-float-in">
                  <TtlFlowCard
                    title="Verifikasi Logbook"
                    badge={lastFlow.badge}
                    note="paraf QR aktif"
                    from={lastFlow.from}
                    to={lastFlow.to}
                    flash={lastFlow.n}
                  />
                </div>
              </div>
              <div className="ttl-float ttl-float-2">
                <div className="ttl-float-in">
                  <TtlFlowCard
                    title="Penjadwalan Sidang"
                    badge="8/8 Sesi"
                    note="memenuhi syarat"
                    from="Koordinator"
                    to="Dewan Penguji"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Word-by-Word Ink-In Benefits & Curriculum Stats */}
        <section className="ttl-sec ttl-benefits" data-sec="benefits">
          <div className="ttl-wrap ttl-split">
            <div className="ttl-label">Tata Kelola Akademik</div>
            <div>
              <p className="ttl-benefits-text">
                <Marked
                  text="Administrasi bimbingan proyek dan magang tidak perlu tercecer di berbagai dokumen manual. Dengan *Kavana D4TI ULBI,* pengajuan proposal, pencatatan 8 sesi logbook, persetujuan laporan, hingga revisi pascasidang berjalan dalam satu sistem terpadu."
                  wordClass="ttl-bword"
                />
              </p>
              <div className="ttl-stats">
                {KAVANA_STATS.map((s) => (
                  <StatTile key={s.label} s={s} reduced={reduced} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Alur 8 Tahap + Interactive Eligibility Simulator (#alur) */}
        <TtlPipelineCoverageSection reduced={reduced} />

        {/* 4. Sticky 3-Scene Feature Stage & Peran Pengguna Tabs (#peran) */}
        <TtlRoleStageSection
          featIndex={featIndex}
          buckets={buckets}
          colors={colors}
          reduced={reduced}
        />

        {/* 5. Deep-Teal Block: Standar Luaran & Cohort Comparison (#luaran) */}
        <TtlTrackStandardsSection reduced={reduced} />

        {/* 6. FAQ Sistem (#faq) */}
        <TtlFaqSection />

        {/* 7. Pointer-Lit CTA Card (#mulai) */}
        <TtlCtaSection reduced={reduced} />

        {/* 8. Rotating 72-Tick SVG Dial Card */}
        <TtlOperatingDialSection go={go} />

        {/* 9. Drawn-SVG Resources & Project Outputs (#resources) */}
        <TtlResourcesSection uid={uid} />
      </main>

      {/* 10. Footer with CAMPUS_CONTACT, Public Resource Links, & Giant Rising Wordmark */}
      <footer id="kontak" className="ttl-foot">
        <div className="ttl-wrap">
          <div className="ttl-foot-grid">
            <div className="ttl-foot-col">
              <div className="ttl-brand" style={{ marginBottom: '8px' }}>
                <span
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    border: '1px solid var(--ttl-rule)',
                    background: 'var(--ttl-paper)',
                  }}
                >
                  <Image
                    src="/D4TI.png"
                    alt="Logo D4TI"
                    width={24}
                    height={24}
                    className="h-6 w-6 object-contain"
                  />
                </span>
                <span>
                  <span>Kavana</span>
                  <span className="ttl-brand-sub">Sistem Bimbingan Online</span>
                </span>
              </div>
              <b>Program Studi D4 Teknik Informatika ULBI</b>
              <p className="ttl-fine">{CAMPUS_CONTACT.address}</p>
              <p className="ttl-fine" style={{ marginTop: '6px' }}>
                Email:{' '}
                <a href={`mailto:${CAMPUS_CONTACT.email}`}>{CAMPUS_CONTACT.email}</a>
              </p>
              <p className="ttl-fine">Telp / WA: {CAMPUS_CONTACT.phone}</p>
              <p className="ttl-fine">Jam Layanan: {CAMPUS_CONTACT.officeHours}</p>
            </div>

            <div className="ttl-foot-col">
              <b>Navigasi</b>
              {LANDING_CONTENT.nav.map((item) => (
                <a key={item.label} href={item.href} onClick={go(item.href)}>
                  {item.label}
                </a>
              ))}
            </div>

            <div className="ttl-foot-col">
              <b>Akses Portal</b>
              {LANDING_CONTENT.footer.platformLinks.map((item) => (
                <Link key={item.label} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="ttl-foot-col">
              <b>Informasi & Luaran</b>
              {LANDING_CONTENT.footer.resourceLinks.map((item) => (
                <Link key={item.label} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="ttl-foot-bar">
            <div className="ttl-foot-legal-links">
              <span>Universitas Logistik dan Bisnis Internasional (ULBI)</span>
              <span>D4 Teknik Informatika</span>
            </div>
            <span>{LANDING_CONTENT.footer.copyright}</span>
          </div>

          <p className="ttl-legal">
            Platform resmi pengelolaan bimbingan Proyek 1, Proyek 2, Proyek 3, serta Internship 1 & 2 di lingkungan Program Studi D4 Teknik Informatika Universitas Logistik dan Bisnis Internasional (ULBI).
          </p>
        </div>

        <div className="ttl-bigmark" data-testid="ttl-footer-wordmark" aria-hidden="true">
          {'KAVANA'.split('').map((ch, i) => (
            <span key={i}>{ch}</span>
          ))}
        </div>
      </footer>
    </div>
  );
}
