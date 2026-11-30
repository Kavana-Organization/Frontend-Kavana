// Built using Hyperiux Vault: https://vault.hyperiux.com — Adapted for Kavana D4TI ULBI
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
  title = '8 Tahap Akademik',
  periodLabel = 'Tahap 01 — 08 · Kurikulum D4TI ULBI',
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
      const slider = wholeSliderRef.current;

      if (!section || !slider) return;

      const isMobile = window.innerWidth < 768;
      const lineWidth = '99%';
      const lineStart = isMobile ? 'top 30%' : 'top 25%';
      const slideEnd = isMobile ? '90% 50%' : '92% bottom';
      const lineEnd = isMobile ? '88% 50%' : '92% bottom';

      const getScrollDistance = () => {
        const totalWidth = slider.scrollWidth;
        const viewportWidth = section.clientWidth || window.innerWidth;
        return -Math.max(0, totalWidth - viewportWidth + 24);
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: slideEnd,
          scrub: true,
          invalidateOnRefresh: true,
        },
        defaults: {
          ease: 'none',
        },
      });

      tl.fromTo(
        slider,
        { x: 0 },
        { x: getScrollDistance }
      );

      if (reducedMotion) {
        gsap.set('.journey-line', { width: lineWidth });
        return;
      }

      gsap.to('.journey-line', {
        width: lineWidth,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: lineStart,
          end: lineEnd,
          scrub: true,
        },
      });
    },
    { dependencies: [reducedMotion], scope: sectionRef }
  );

  useGSAP(
    () => {
      const section = sectionRef.current;

      if (!section) return;

      const items = allJourneyItems;

      if (reducedMotion) {
        items.forEach((item) => {
          gsap.set(`.jl-${item.id}`, { scaleY: 1 });
          gsap.set(`.jd-${item.id}`, { scale: 1 });
          gsap.set(`.title-${item.id}`, { opacity: 1, clearProps: 'transform' });
          gsap.set(`.description-${item.id}`, {
            opacity: 1,
            clearProps: 'transform',
          });
        });
        return;
      }

      items.forEach((item) => {
        gsap.set(`.jl-${item.id}`, {
          scaleY: 0,
          transformOrigin: 'bottom bottom',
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

      const createItemTimeline = (item, startPos, endPos) => {
        const lineSelector = `.jl-${item.id}`;
        const dotSelector = `.jd-${item.id}`;
        const titleLines = titleSplits[item.id]?.lines || [];
        const descriptionLines = descriptionSplits[item.id]?.lines || [];

        const isTop = topJourneyData.some((topItem) => topItem.id === item.id);

        if (!isTop) {
          gsap.set(lineSelector, { transformOrigin: 'top top' });
        }

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: `${startPos}% 30%`,
            end: `${endPos}% 50%`,
            scrub: true,
          },
        });

        timeline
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
            { y: 80 },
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
            { y: 80 },
            {
              y: 0,
              duration: normalizedDuration,
              stagger: 0.02,
              ease: 'power2.out',
            },
            '<'
          );

        return timeline;
      };

      const positions =
        window.innerWidth < 768
          ? [
              [8, 22],
              [14, 28],
              [24, 38],
              [30, 44],
              [42, 56],
              [48, 62],
              [60, 74],
              [66, 80],
            ]
          : [
              [5, 22],
              [12, 29],
              [22, 39],
              [29, 46],
              [40, 57],
              [47, 64],
              [58, 75],
              [65, 82],
            ];

      items.forEach((item, index) => {
        const [startPos, endPos] = positions[index];
        createItemTimeline(item, startPos, endPos);
      });

      const handleResize = () => {
        ScrollTrigger.refresh();
      };

      window.addEventListener('resize', handleResize);

      return () => {
        Object.values(titleSplits).forEach((split) => split?.revert?.());
        Object.values(descriptionSplits).forEach((split) => split?.revert?.());
        window.removeEventListener('resize', handleResize);
      };
    },
    { dependencies: [normalizedDuration, reducedMotion], scope: sectionRef }
  );

  return (
    <div
      ref={sectionRef}
      data-testid="kavana-horizontal-timeline"
      className="relative h-[220vw] max-md:h-[380vh] w-full border-b border-[var(--ttl-rule)]"
      style={sectionStyle}
    >
      {/* Sticky viewport positioned strictly below sticky navbar (68px desktop, 60px mobile) so top badges never clip */}
      <div className="sticky top-[68px] flex h-[calc(100svh-68px)] w-full items-center overflow-hidden max-md:top-[60px] max-md:h-[calc(100svh-60px)]">
        <div
          ref={wholeSliderRef}
          className="flex h-[min(36vw,500px)] min-h-[410px] w-max shrink-0 items-center gap-[4vw] px-[4vw] max-md:h-[min(78svh,520px)] max-md:min-h-[400px] max-md:gap-[6vw] max-md:px-[5vw]"
        >
          {/* Lead Visual Card in Kavana Theme */}
          <div className="flex h-full w-[27vw] min-w-[320px] max-w-[400px] shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] p-3 shadow-sm max-md:h-[68svh] max-md:max-h-[430px] max-md:w-[82vw] max-md:min-w-[270px]">
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ttl-gold)]">
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>Peta Alur D4TI ULBI</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-lilac-ink)]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--ttl-good)]" />
                8 Tahap Resmi
              </span>
            </div>
            <div className="relative flex-1 overflow-hidden rounded-lg border border-[var(--ttl-rule)] bg-[var(--ttl-page)]">
              <img
                src={imageUrl}
                alt={imageAlt}
                draggable={false}
                className="h-full w-full object-cover object-left-top"
              />
            </div>
            <div
              className="flex items-center justify-between gap-2 px-1 pt-2 text-[11px] font-medium"
              style={mutedTextStyle}
            >
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ttl-good)]" />
                Syarat Sidang: Min. 8 Sesi ACC
              </span>
              <span>Scroll untuk menelusuri &rarr;</span>
            </div>
          </div>

          {/* Horizontal Timeline Track (w-max + shrink-0 prevents any flex squishing or card overlap) */}
          <div className="relative flex h-full w-max shrink-0 flex-col justify-between pr-[6vw]">
            {/* Central Horizontal Progress Line */}
            <div className="pointer-events-none absolute left-0 top-1/2 flex h-fit w-full -translate-y-1/2 items-center">
              <div
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={activeStyle}
              />
              <div
                className="journey-line h-0.5 w-[0%] rounded-full"
                style={activeStyle}
              />
              <div
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={activeStyle}
              />
            </div>

            {/* Top Row Milestones (Tahap 1, 3, 5, 7) */}
            <div className="flex h-1/2 w-max shrink-0 items-start justify-start">
              {/* Fixed-width Intro Column (identical base width on top & bottom rows so mobile stagger never drifts) */}
              <div className="h-full w-[18vw] min-w-[210px] shrink-0 pt-2 pr-6 max-md:w-[48vw] max-md:min-w-[165px] max-md:pr-4">
                <span className="mb-2 inline-block rounded-full bg-[var(--ttl-lilac)] px-3 py-1 text-xs font-semibold text-[var(--ttl-gold)]">
                  Kurikulum Resmi
                </span>
                <p className="text-[clamp(22px,2.1vw,34px)] font-semibold leading-[1.08] tracking-tight max-md:text-[22px]">
                  {title}
                </p>
              </div>

              <div className="flex h-full w-max shrink-0 items-start gap-x-[8vw] max-md:gap-x-[12vw]">
                {topJourneyData.map((item) => (
                  <div
                    key={`top-${item.id}`}
                    className="relative flex h-full w-[23vw] min-w-[280px] max-w-[350px] shrink-0 flex-col justify-start pl-6 pr-3 pt-1 max-md:w-[70vw] max-md:min-w-[240px] max-md:max-w-[300px] max-md:pl-5"
                  >
                    <div className="pointer-events-none absolute bottom-0 left-0 top-0 flex h-full w-px flex-col items-center">
                      <div
                        className={`jd-${item.id} relative aspect-square h-3 w-3 shrink-0 rounded-full`}
                        style={activeStyle}
                      />
                      <div
                        className={`jl-${item.id} h-full w-px origin-bottom rounded-full`}
                        style={activeStyle}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ttl-gold)]">
                          Tahap 0{item.stepNumber}
                        </span>
                        <span className="rounded-full border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-ink)]">
                          {item.role}
                        </span>
                      </div>
                      <h3
                        aria-label={item.stage}
                        className={`title-${item.id} text-[clamp(18px,1.75vw,28px)] font-semibold leading-tight tracking-tight max-md:text-[20px]`}
                      >
                        {item.stage}
                      </h3>
                      <p
                        className={`description-${item.id} text-[clamp(13px,1.02vw,15.5px)] leading-[1.42] max-md:text-[13.5px] max-md:leading-[1.4]`}
                        style={mutedTextStyle}
                      >
                        {item.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Row Milestones (Tahap 2, 4, 6, 8) */}
            <div className="flex h-1/2 w-max shrink-0 items-end justify-start">
              {/* Same base width as Top Intro Column so bottom stagger is strictly controlled by ml-[10vw] / max-md:ml-[12vw] */}
              <div className="flex h-full w-[18vw] min-w-[210px] shrink-0 flex-col justify-end pb-2 pr-6 max-md:w-[48vw] max-md:min-w-[165px] max-md:pr-4">
                <p
                  className="text-[clamp(13px,1.1vw,16px)] font-medium leading-snug max-md:text-[13px]"
                  style={mutedTextStyle}
                >
                  {periodLabel}
                </p>
              </div>

              <div className="ml-[10vw] flex h-full w-max shrink-0 items-end gap-x-[8vw] max-md:ml-[12vw] max-md:gap-x-[12vw]">
                {bottomJourneyData.map((item) => (
                  <div
                    key={`bottom-${item.id}`}
                    className="relative flex h-full w-[23vw] min-w-[280px] max-w-[350px] shrink-0 flex-col justify-end pb-1 pl-6 pr-3 max-md:w-[70vw] max-md:min-w-[240px] max-md:max-w-[300px] max-md:pl-5"
                  >
                    <div className="pointer-events-none absolute bottom-0 left-0 top-0 flex h-full w-px flex-col items-center">
                      <div
                        className={`jl-${item.id} h-full w-px origin-top rounded-full`}
                        style={activeStyle}
                      />
                      <div
                        className={`jd-${item.id} relative aspect-square h-3 w-3 shrink-0 rounded-full`}
                        style={activeStyle}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ttl-gold)]">
                          Tahap 0{item.stepNumber}
                        </span>
                        <span className="rounded-full border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-ink)]">
                          {item.role}
                        </span>
                      </div>
                      <h3
                        aria-label={item.stage}
                        className={`title-${item.id} text-[clamp(18px,1.75vw,28px)] font-semibold leading-tight tracking-tight max-md:text-[20px]`}
                      >
                        {item.stage}
                      </h3>
                      <p
                        className={`description-${item.id} text-[clamp(13px,1.02vw,15.5px)] leading-[1.42] max-md:text-[13.5px] max-md:leading-[1.4]`}
                        style={mutedTextStyle}
                      >
                        {item.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
