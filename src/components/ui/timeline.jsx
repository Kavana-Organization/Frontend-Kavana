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

const allJourneyItems = [...topJourneyData, ...bottomJourneyData].sort(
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

      const isMobile = window.innerWidth < 600;
      const slidePercent = isMobile ? -60 : -64;
      const lineWidth = isMobile ? '72%' : '98%';
      const lineStart = isMobile ? 'top 30%' : 'top 25%';
      const slideEnd = isMobile ? '84% 50%' : '92% bottom';
      const lineEnd = isMobile ? '82% 50%' : '92% bottom';

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: slideEnd,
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
            { y: 100 },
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
            { y: 100 },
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
        window.innerWidth < 600
          ? [
              [18, 28],
              [26, 36],
              [34, 44],
              [42, 52],
              [50, 60],
              [58, 68],
              [66, 76],
              [74, 84],
            ]
          : [
              [5, 22],
              [14, 31],
              [23, 40],
              [32, 49],
              [41, 58],
              [50, 67],
              [59, 76],
              [68, 85],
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
      className="h-[210vw] max-[600px]:h-[420vh] w-full relative border-b border-[var(--ttl-rule)]"
      style={sectionStyle}
    >
      <div className="h-screen w-full sticky top-0 pt-[7%] overflow-hidden max-[600px]:top-[4%]">
        <div
          ref={wholeSliderRef}
          className="mr-[2vw] flex h-[34vw] w-[265vw] items-center gap-[4vw] px-[4vw] max-[600px]:h-[82vh] max-[600px]:w-[860vw] max-[600px]:px-[6vw]"
        >
          {/* Lead Visual Card in Kavana Theme */}
          <div className="h-full w-[28vw] shrink-0 overflow-hidden rounded-xl border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] p-3 shadow-sm flex flex-col justify-between max-[600px]:h-[62vw] max-[600px]:w-[82vw]">
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ttl-gold)]">
                <GraduationCap className="h-4 w-4" />
                <span>Peta Alur D4TI ULBI</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-lilac-ink)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--ttl-good)]" />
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
            <div className="flex items-center justify-between pt-2 px-1 text-[11px] font-medium" style={mutedTextStyle}>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ttl-good)]" />
                Syarat Sidang: Min. 8 Sesi ACC
              </span>
              <span>Scroll untuk menelusuri &rarr;</span>
            </div>
          </div>

          {/* Horizontal Timeline Track */}
          <div className="relative h-full w-full">
            <div className="w-full absolute left-0 top-[49%] -translate-y-1/2 flex items-center h-fit">
              <div
                className="h-[.8vw] max-[600px]:h-[2vw] max-[600px]:w-[2vw] w-[.8vw] rounded-full"
                style={activeStyle}
              />
              <div
                className="h-0.5 w-[0%] rounded-full journey-line"
                style={activeStyle}
              />
              <div
                className="h-[.8vw] max-[600px]:h-[2vw] max-[600px]:w-[2vw] w-[.8vw] rounded-full"
                style={activeStyle}
              />
            </div>

            {/* Top Row Milestones (Tahap 1, 3, 5, 7) */}
            <div className="flex h-1/2 w-full items-center justify-start gap-[.5vw]">
              <div className="h-full w-[18%] pt-[1.5vw] max-[600px]:h-fit max-[600px]:pt-[4vw]">
                <span className="inline-block rounded-full bg-[var(--ttl-lilac)] px-3 py-1 text-xs font-semibold text-[var(--ttl-gold)] mb-2">
                  Kurikulum Resmi
                </span>
                <p className="w-[85%] text-[2.4vw] font-semibold tracking-tight leading-[1.02] max-[600px]:text-[7.2vw]">
                  {title}
                </p>
              </div>

              <div className="w-full flex h-full gap-x-[13vw] max-[600px]:gap-x-[36vw]">
                {topJourneyData.map((item) => (
                  <div
                    key={`top-${item.id}`}
                    className="relative h-full w-[28vw] px-[2.4vw] max-[600px]:flex max-[600px]:w-[72vw] max-[600px]:flex-col max-[600px]:px-[6vw]"
                  >
                    <div className="w-full absolute left-0 bottom-0 top-0 h-full pointer-events-none">
                      <div
                        className={`size-[.9vw] max-[600px]:size-[2.4vw] -translate-x-1/2 relative aspect-square rounded-full jd-${item.id}`}
                        style={activeStyle}
                      />
                      <div
                        className={`h-[92%] w-px origin-bottom rounded-full jl-${item.id}`}
                        style={activeStyle}
                      />
                    </div>

                    <div className="mt-[-0.5vw] space-y-[0.7vw] max-[600px]:mt-[-1vw]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ttl-gold)]">
                          Tahap 0{item.stepNumber}
                        </span>
                        <span className="rounded-full border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-ink)]">
                          {item.role}
                        </span>
                      </div>
                      <h3
                        aria-label={item.stage}
                        className={`title-${item.id} text-[2.1vw] font-semibold tracking-tight leading-tight max-[600px]:text-[5.8vw]`}
                      >
                        {item.stage}
                      </h3>
                      <p
                        className={`description-${item.id} w-[92%] text-[1.15vw] leading-[1.35] max-[600px]:w-[92%] max-[600px]:text-[4.2vw]`}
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
            <div className="h-1/2 flex items-center justify-start w-full">
              <div className="w-[26%] pt-[2vw] max-[600px]:pt-[4vw] max-[600px]:w-[28%] h-full">
                <p
                  className="text-[1.25vw] font-medium leading-snug max-[600px]:text-[3.8vw]"
                  style={mutedTextStyle}
                >
                  {periodLabel}
                </p>
              </div>

              <div className="w-full flex h-full gap-x-[13vw] ml-[6vw] max-[600px]:gap-x-[36vw] max-[600px]:ml-[6vw]">
                {bottomJourneyData.map((item) => (
                  <div
                    key={`bottom-${item.id}`}
                    className="relative h-full w-[28vw] px-[2.4vw] max-[600px]:w-[72vw] max-[600px]:px-[6vw]"
                  >
                    <div className="w-full absolute left-0 bottom-[-1%] h-full pointer-events-none">
                      <div
                        className={`h-[92%] origin-top w-px rounded-full max-[600px]:h-full jl-${item.id}`}
                        style={activeStyle}
                      />
                      <div
                        className={`size-[.9vw] max-[600px]:size-[2.4vw] -translate-x-1/2 relative w-auto aspect-square rounded-full jd-${item.id}`}
                        style={activeStyle}
                      />
                    </div>

                    <div className="flex h-full w-full flex-col justify-end space-y-[0.7vw] pb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[var(--ttl-lilac)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ttl-gold)]">
                          Tahap 0{item.stepNumber}
                        </span>
                        <span className="rounded-full border border-[var(--ttl-rule)] bg-[var(--ttl-paper)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttl-ink)]">
                          {item.role}
                        </span>
                      </div>
                      <h3
                        aria-label={item.stage}
                        className={`title-${item.id} text-[2.1vw] font-semibold tracking-tight leading-tight max-[600px]:text-[5.8vw]`}
                      >
                        {item.stage}
                      </h3>
                      <p
                        className={`description-${item.id} w-[92%] text-[1.15vw] leading-[1.35] max-[600px]:w-[92%] max-[600px]:text-[4.2vw]`}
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
