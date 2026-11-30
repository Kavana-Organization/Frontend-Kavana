// Built using Hyperiux Vault: https://vault.hyperiux.com — Mobile-First Adaptation for Kavana D4TI ULBI
'use client';

import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CheckCircle2, GraduationCap, ShieldCheck } from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

/* Inline stand-in for @gsap/react's useGSAP. Mirrors its default
   `revertOnUpdate: false`: one gsap.context lives for the component's
   lifetime, the callback is re-added when dependencies change, and the
   context is reverted only on unmount. A callback may return its own
   cleanup, which runs before the next re-add and on unmount. */
function useGSAP(callback, options) {
  const deps = options?.dependencies ?? [];
  const scope = options?.scope;
  const ctxRef = useRef(null);
  const cleanupRef = useRef(undefined);

  useLayoutEffect(() => {
    const el =
      scope && typeof scope === 'object' && 'current' in scope
        ? scope.current
        : scope;
    ctxRef.current = gsap.context(() => {}, el ?? undefined);
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = undefined;
      ctxRef.current?.revert();
      ctxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (!ctxRef.current) return;
    cleanupRef.current?.();
    const ret = ctxRef.current.add(callback);
    cleanupRef.current = typeof ret === 'function' ? ret : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(callback) {
  if (typeof window === 'undefined') return () => {};

  const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQueryList.addEventListener('change', callback);

  return () => mediaQueryList.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === 'undefined') return false;

  return window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;
}

function getServerReducedMotionSnapshot() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot
  );
}

export const topJourneyData = [
  {
    id: 'tahap-1',
    stepNumber: 1,
    stage: 'Registrasi',
    role: 'Mahasiswa',
    content: 'Pembuatan dan verifikasi akun akademik mahasiswa D4 Teknik Informatika ULBI.',
  },
  {
    id: 'tahap-3',
    stepNumber: 3,
    stage: 'Proposal',
    role: 'Mahasiswa',
    content: 'Pengajuan judul, draf proposal, dan berkas administrasi proyek atau magang.',
  },
  {
    id: 'tahap-5',
    stepNumber: 5,
    stage: 'Bimbingan 8 sesi',
    role: 'Mahasiswa & Dosen',
    content: 'Pencatatan sesi konsultasi mingguan dan paraf QR dosen hingga minimal 8 sesi ACC.',
  },
  {
    id: 'tahap-7',
    stepNumber: 7,
    stage: 'Sidang',
    role: 'Penguji & Koordinator',
    content: 'Penjadwalan ruang sidang, presentasi, dan evaluasi kelulusan oleh dewan penguji.',
  },
];

export const bottomJourneyData = [
  {
    id: 'tahap-2',
    stepNumber: 2,
    stage: 'Track',
    role: 'Mahasiswa',
    content: 'Penentuan jalur Proyek 1–3 atau Internship 1–2 beserta pembentukan kelompok.',
  },
  {
    id: 'tahap-4',
    stepNumber: 4,
    stage: 'Validasi',
    role: 'Pengelola Prodi',
    content: 'Pemeriksaan kelayakan proposal dan penetapan dosen pembimbing oleh koordinator.',
  },
  {
    id: 'tahap-6',
    stepNumber: 6,
    stage: 'Laporan',
    role: 'Mahasiswa & Dosen',
    content: 'Penyusunan naskah laporan akhir, tautan luaran, dan persetujuan maju sidang.',
  },
  {
    id: 'tahap-8',
    stepNumber: 8,
    stage: 'Revisi',
    role: 'Mahasiswa & Dosen',
    content: 'Penyelesaian perbaikan naskah pascasidang dan pengesahan nilai akhir akademik.',
  },
];

export const allJourneyItems = [...topJourneyData, ...bottomJourneyData].sort(
  (a, b) => a.stepNumber - b.stepNumber
);

export default function Timeline({
  title = 'Alur Akademik',
  periodLabel = 'Tahap 01 — Tahap 08 · Standar Kelayakan D4TI ULBI',
  textColor = 'var(--ttl-ink, hsl(215 32% 12%))',
  mutedTextColor = 'var(--ttl-muted, hsl(215 16% 38%))',
  activeColor = 'var(--ttl-gold, hsl(213 65% 36%))',
  backgroundColor = 'var(--ttl-page, hsl(210 33% 98%))',
  imageUrl = '/landing/mahasiswa.png',
  imageAlt = 'Tampilan antarmuka alur akademik dan kelayakan sidang Kavana D4TI ULBI',
  duration,
  scrollDuration = 1.2,
}) {
  const sectionRef = useRef(null);
  const wholeSliderRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const animationDuration = duration ?? scrollDuration;
  const normalizedDuration = Math.max(0.2, animationDuration);

  const sectionStyle = {
    color: textColor,
    backgroundColor,
  };
  const activeStyle = {
    backgroundColor: activeColor,
  };
  const mutedTextStyle = {
    color: mutedTextColor,
  };

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const items = allJourneyItems;
      const mm = gsap.matchMedia();

      // Desktop (>= 1024px): Horizontal scroll-pinned GSAP ScrollTrigger + SplitText timeline
      mm.add('(min-width: 1024px)', () => {
        const slidePercent = -56;
        const lineWidth = '98%';

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 68px',
            end: '92% bottom',
            scrub: true,
          },
          defaults: {
            ease: 'none',
          },
        });

        tl.fromTo(
          wholeSliderRef.current,
          { xPercent: 0 },
          { xPercent: slidePercent }
        );

        if (reducedMotion) {
          gsap.set('.journey-line', { width: lineWidth });
          items.forEach((item) => {
            gsap.set(`.jl-${item.id}`, { scaleY: 1 });
            gsap.set(`.jd-${item.id}`, { scale: 1 });
            gsap.set(`.title-${item.id}`, { opacity: 1, clearProps: 'transform' });
            gsap.set(`.description-${item.id}`, {
              opacity: 1,
              clearProps: 'transform',
            });
          });
          return () => {};
        }

        gsap.to('.journey-line', {
          width: lineWidth,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 25%',
            end: '92% bottom',
            scrub: true,
          },
        });

        items.forEach((item) => {
          const isTop = item.stepNumber % 2 === 1;
          gsap.set(`.jl-${item.id}`, {
            scaleY: 0,
            transformOrigin: isTop ? 'bottom bottom' : 'top top',
          });
          gsap.set(`.jd-${item.id}`, { scale: 0 });
          gsap.set(`.title-${item.id}`, { opacity: 1 });
          gsap.set(`.description-${item.id}`, { opacity: 1 });
        });

        const titleSplits = {};
        const descriptionSplits = {};

        items.forEach((item) => {
          titleSplits[item.id] = new SplitText(`.title-${item.id}`, {
            type: 'words, lines',
            mask: 'lines',
          });

          descriptionSplits[item.id] = new SplitText(`.description-${item.id}`, {
            type: 'words, lines',
            mask: 'lines',
          });
        });

        const positions = [
          [4, 20],
          [12, 29],
          [21, 38],
          [30, 47],
          [39, 56],
          [48, 65],
          [57, 74],
          [66, 84],
        ];

        items.forEach((item, index) => {
          const [startPos, endPos] = positions[index];
          const lineSelector = `.jl-${item.id}`;
          const dotSelector = `.jd-${item.id}`;
          const titleLines = titleSplits[item.id]?.lines || [];
          const descriptionLines = descriptionSplits[item.id]?.lines || [];

          const itemTl = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: `${startPos}% 30%`,
              end: `${endPos}% 50%`,
              scrub: true,
            },
          });

          itemTl
            .to(lineSelector, {
              scaleY: 1,
              duration: normalizedDuration * 0.4,
            })
            .to(
              dotSelector,
              {
                scale: 1,
                duration: normalizedDuration * 0.4,
              },
              '<'
            )
            .fromTo(
              titleLines,
              { y: 60 },
              {
                y: 0,
                delay: -0.8 * normalizedDuration,
                duration: normalizedDuration,
                stagger: 0.02,
                ease: 'power2.out',
              }
            )
            .fromTo(
              descriptionLines,
              { y: 60 },
              {
                y: 0,
                duration: normalizedDuration,
                stagger: 0.02,
                ease: 'power2.out',
              },
              '<'
            );
        });

        return () => {
          Object.values(titleSplits).forEach((split) => split?.revert?.());
          Object.values(descriptionSplits).forEach((split) => split?.revert?.());
        };
      });

      // Mobile & Tablet (< 1024px): Mobile-first sequential vertical timeline without horizontal clipping or SplitText distortion
      mm.add('(max-width: 1023px)', () => {
        gsap.set(wholeSliderRef.current, { clearProps: 'transform' });
        items.forEach((item) => {
          gsap.set(`.title-${item.id}`, { opacity: 1, clearProps: 'transform' });
          gsap.set(`.description-${item.id}`, { opacity: 1, clearProps: 'transform' });
        });

        if (reducedMotion) return () => {};

        gsap.fromTo(
          '.mobile-journey-line',
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.mobile-timeline-list',
              start: 'top 80%',
              end: 'bottom 60%',
              scrub: 0.4,
            },
          }
        );

        return () => {};
      });

      const handleResize = () => {
        ScrollTrigger.refresh();
      };

      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        mm.revert();
      };
    },
    { dependencies: [normalizedDuration, reducedMotion], scope: sectionRef }
  );

  return (
    <div
      ref={sectionRef}
      data-testid="kavana-horizontal-timeline"
      className="relative w-full border-b border-[var(--ttl-rule)] py-4 lg:h-[215vw] lg:py-0"
      style={sectionStyle}
    >
      {/* Mobile-first normal flow (< 1024px); Sticky horizontal viewport below navbar on Desktop (>= 1024px) */}
      <div className="w-full px-4 sm:px-6 lg:sticky lg:top-[68px] lg:flex lg:h-[calc(100svh-68px)] lg:items-center lg:overflow-hidden lg:px-0">
        <div
          ref={wholeSliderRef}
          className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 lg:mx-0 lg:mr-[2vw] lg:h-[36vw] lg:max-h-[540px] lg:min-h-[430px] lg:w-[235vw] lg:max-w-none lg:flex-row lg:items-center lg:gap-[3.2vw] lg:px-[4vw]"
        >
          {/* Lead Visual Card in Kavana Theme */}
          <div className="flex w-full shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] p-3.5 shadow-sm lg:h-full lg:w-[27vw]">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ttl-gold)]">
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>Peta Alur D4TI ULBI</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-lilac-ink)]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--ttl-good)]" />
                8 Tahap Resmi
              </span>
            </div>

            <div className="relative h-48 w-full overflow-hidden rounded-lg border border-[var(--ttl-rule)] bg-[var(--ttl-page)] sm:h-60 lg:h-auto lg:flex-1">
              <img
                src={imageUrl}
                alt={imageAlt}
                draggable={false}
                className="h-full w-full object-cover object-left-top"
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2.5 text-xs font-medium"
              style={mutedTextStyle}
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ttl-good)]" />
                Syarat Sidang: Min. 8 Sesi ACC
              </span>
              <span className="hidden lg:inline">Gulir untuk menelusuri &rarr;</span>
              <span className="lg:hidden">{periodLabel}</span>
            </div>
          </div>

          {/* Timeline Track: Mobile-first Vertical Rail (< 640px) -> 2-Col Tablet Grid (640-1023px) -> Desktop 2-Row Horizontal Track (>= 1024px) */}
          <div className="relative w-full lg:flex lg:h-full lg:flex-1 lg:items-center">
            {/* Desktop Central Horizontal Line */}
            <div className="pointer-events-none absolute left-0 top-1/2 hidden h-fit w-full -translate-y-1/2 items-center lg:flex">
              <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={activeStyle} />
              <div className="journey-line h-0.5 w-[0%] rounded-full" style={activeStyle} />
              <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={activeStyle} />
            </div>

            {/* Desktop Intro Column */}
            <div className="hidden lg:flex lg:h-full lg:w-[15vw] lg:shrink-0 lg:flex-col lg:justify-between lg:py-3 lg:pr-6">
              <div>
                <span className="mb-2 inline-block rounded-full bg-[var(--ttl-lilac)] px-3 py-1 text-xs font-semibold text-[var(--ttl-gold)]">
                  Kurikulum Resmi
                </span>
                <p className="text-[2vw] font-semibold leading-[1.06] tracking-tight">
                  {title}
                </p>
              </div>
              <p className="text-[1.05vw] font-medium leading-snug" style={mutedTextStyle}>
                {periodLabel}
              </p>
            </div>

            {/* Unified 8-Stage List (Rendered ONCE in sequential order 1..8) */}
            <div className="mobile-timeline-list relative pl-6 sm:grid sm:grid-cols-2 sm:gap-4 sm:pl-0 lg:grid-flow-col lg:grid-cols-4 lg:grid-rows-2 lg:gap-x-[7vw] lg:gap-y-0 lg:h-full lg:w-full">
              {/* Mobile Vertical Progress Rail (< 640px) */}
              <div
                className="pointer-events-none absolute bottom-3 left-2 top-3 w-0.5 bg-[var(--ttl-rule)] sm:hidden"
                aria-hidden="true"
              >
                <div
                  className="mobile-journey-line h-full w-full origin-top"
                  style={activeStyle}
                />
              </div>

              {allJourneyItems.map((item) => {
                const isTop = item.stepNumber % 2 === 1;
                return (
                  <div
                    key={item.id}
                    className={`relative mb-3.5 last:mb-0 rounded-xl border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] p-4 shadow-sm sm:mb-0 lg:h-full lg:w-[23vw] lg:rounded-none lg:border-0 lg:bg-transparent lg:px-5 lg:py-2 lg:shadow-none ${
                      isTop
                        ? 'lg:flex lg:flex-col lg:justify-start'
                        : 'lg:ml-[4.5vw] lg:flex lg:flex-col lg:justify-end'
                    }`}
                  >
                    {/* Mobile Node Dot on Left Rail */}
                    <span
                      className=" absolute -left-[21px] top-5 h-3 w-3 rounded-full border-2 border-[var(--ttl-paper)] sm:hidden"
                      style={activeStyle}
                      aria-hidden="true"
                    />

                    {/* Desktop Vertical Stem & Node Dot */}
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 hidden w-px lg:flex lg:flex-col lg:items-center"
                      aria-hidden="true"
                    >
                      {isTop ? (
                        <>
                          <div
                            className={`jd-${item.id} h-3 w-3 shrink-0 rounded-full`}
                            style={activeStyle}
                          />
                          <div
                            className={`jl-${item.id} h-full w-px origin-bottom`}
                            style={activeStyle}
                          />
                        </>
                      ) : (
                        <>
                          <div
                            className={`jl-${item.id} h-full w-px origin-top`}
                            style={activeStyle}
                          />
                          <div
                            className={`jd-${item.id} h-3 w-3 shrink-0 rounded-full`}
                            style={activeStyle}
                          />
                        </>
                      )}
                    </div>

                    <div className="space-y-2 lg:space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ttl-gold)]">
                          Tahap 0{item.stepNumber}
                        </span>
                        <span className="rounded-full border border-[var(--ttl-rule)] bg-[var(--ttl-page)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-ink)] lg:bg-[var(--ttl-paper)]">
                          {item.role}
                        </span>
                      </div>

                      <h3
                        aria-label={item.stage}
                        className={`title-${item.id} text-lg font-semibold leading-snug tracking-tight lg:text-[1.65vw] lg:leading-tight`}
                      >
                        {item.stage}
                      </h3>

                      <p
                        className={`description-${item.id} text-sm leading-relaxed lg:w-[94%] lg:text-[0.98vw] lg:leading-[1.4]`}
                        style={mutedTextStyle}
                      >
                        {item.content}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
