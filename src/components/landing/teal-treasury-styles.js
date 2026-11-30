'use client';

import * as React from 'react';

export const KAVANA_TTL_PALETTE = {
  page: 'hsl(210 33% 98%)',
  paper: 'hsl(0 0% 100%)',
  ink: 'hsl(215 32% 12%)',
  muted: 'hsl(215 16% 38%)',
  rule: 'hsl(214 24% 88%)',
  deep: 'hsl(215 38% 14%)',
  deepInk: 'hsl(210 40% 98%)',
  deepMuted: 'hsl(214 22% 75%)',
  gold: 'hsl(213 65% 36%)',
  goldBright: 'hsl(204 82% 72%)',
  lilac: 'hsl(212 36% 93%)',
  lilacInk: 'hsl(215 35% 16%)',
  accent: 'hsl(213 45% 22%)',
  accentInk: 'hsl(0 0% 100%)',
  good: 'hsl(158 52% 30%)',
  chart: [
    'hsl(213 48% 24%)',
    'hsl(201 65% 38%)',
    'hsl(158 52% 32%)',
  ],
  glow: [
    'hsl(212 45% 92%)',
    'hsl(202 55% 90%)',
    'hsl(215 40% 95%)',
  ],
};

export function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

export function easeOutCubic(t) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function formatSessionCount(n) {
  const val = Math.max(0, Math.round(Number(n) || 0));
  return `${val} Sesi`;
}

export function formatStat(s, v) {
  const d = s.decimals ?? 0;
  const formatted = Number(v || 0).toLocaleString('id-ID', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
  return `${s.prefix ?? ''}${formatted}${s.suffix ?? ''}`;
}

export function percentages(values) {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (!total) return values.map(() => 0);
  const raw = values.map((v) => (Math.max(0, v) / total) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => [r - Math.floor(r), i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) {
    out[order[k][1]]++;
  }
  return out;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function series(seed, n, vol, drift) {
  const r = mulberry(seed);
  const out = [1];
  for (let i = 1; i < n; i++) {
    out.push(out[i - 1] * (1 + drift + (r() - 0.5) * vol));
  }
  const last = out[n - 1];
  return out.map((v) => v / last);
}

export function sparkPath(values, w, h, pad = 4) {
  if (!Array.isArray(values) || values.length < 2) return { line: '', area: '' };
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * w,
    pad + (1 - (v - lo) / span) * (h - pad * 2),
  ]);
  const line = pts
    .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join('');
  return { line, area: `${line}L${w} ${h}L0 ${h}Z` };
}

export function markedWords(text) {
  const out = [];
  let trail = false;
  String(text || '')
    .split('*')
    .forEach((part, i) => {
      const lead = /^\S/.test(part);
      part.split('\n').forEach((line, j) => {
        if (j > 0 && out.length) out[out.length - 1].br = true;
        line.split(/[ \t]+/).forEach((w, k) => {
          if (!w) return;
          if (i > 0 && j === 0 && k === 0 && lead && trail && out.length) {
            out[out.length - 1].glue = true;
          }
          out.push({ word: w, mark: i % 2 === 1, br: false, glue: false, tail: '' });
        });
      });
      if (part) trail = /\S$/.test(part);
    });
  for (let k = 0; k < out.length - 1; k++) {
    const m =
      out[k].glue && !out[k].tail ? out[k + 1].word.match(/^[\u2014\u2013]+/) : null;
    if (!m) continue;
    out[k].tail = m[0];
    out[k + 1].word = out[k + 1].word.slice(m[0].length);
    if (!out[k + 1].word) {
      out[k].glue = out[k + 1].glue;
      out[k].br = out[k + 1].br;
      out.splice(k + 1, 1);
    }
  }
  return out;
}

export const useIso =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

export function useReduced() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function useTween(target, reduced, ms = 760) {
  const [v, setV] = React.useState(target);
  const cur = React.useRef(target);
  const key = target.join(',');
  React.useEffect(() => {
    const from = cur.current;
    if (reduced || from.length !== target.length) {
      cur.current = target;
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const k = easeOutCubic((now - t0) / ms);
      const next = target.map((t, i) => from[i] + (t - from[i]) * k);
      cur.current = next;
      setV(next);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced]);
  return v;
}

export function useSeen(ref, margin = '0px 0px -12% 0px') {
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => es.some((e) => e.isIntersecting) && setSeen(true),
      { rootMargin: margin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, margin]);
  return seen;
}

export function Icon({ d, size = 16, stroke = 1.6, className = '' }) {
  return (
    <svg
      className={`ttl-svg ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export const I = {
  check: 'M5 12.5l4.2 4.2L19 7',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  network:
    'M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 100 6 3 3 0 000-6zM5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8',
  vault:
    'M4 5h16v14H4zM8 19v2M16 19v2M12 9a3 3 0 100 6 3 3 0 000-6zM12 9v1M12 14v1M9 12h1M14 12h1',
  wire: 'M4 8h13l-3-3M20 16H7l3 3',
  shield:
    'M12 3l7 3v6c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6z M9 12l2 2 4-4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  swap: 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  building: 'M4 21h16M6 21V10l6-5 6 5v11M10 21v-5h4v5',
};

export function KavanaMark({ size = 22 }) {
  return (
    <svg className="ttl-svg" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="var(--ttl-accent)" />
      <path d="M9 9h3.5v5.6L17.8 9h4.1l-5.8 6.4 6.1 7.6h-4.2l-4.5-5.7-1 1.1V23H9z" fill="var(--ttl-page)" />
      <circle cx="22.2" cy="9.8" r="1.8" fill="var(--ttl-gold-bright)" />
    </svg>
  );
}

export function Marked({ text, wordClass = '' }) {
  const words = markedWords(text);
  return (
    <>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <span className={`${wordClass}${w.mark ? ' ttl-gold' : ''}`.trim()}>{w.word}</span>
          {w.tail ? <span className={wordClass}>{w.tail}</span> : null}
          {w.br ? <br /> : w.glue || i === words.length - 1 ? null : ' '}
        </React.Fragment>
      ))}
    </>
  );
}

export const TTL_CSS = `
.ttl-root{--ttl-sans:var(--font-sans),"Public Sans","Inter Tight","Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;position:relative;min-height:var(--ttl-h);background:var(--ttl-page);color:var(--ttl-ink);font-family:var(--ttl-sans);font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased;overflow-x:clip;isolation:isolate}
.ttl-root *,.ttl-root *::before,.ttl-root *::after{box-sizing:border-box}
.ttl-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.ttl-root :where(input){font:inherit;color:inherit}
.ttl-root :where(a){color:inherit;text-decoration:none}
.ttl-root :where(h1,h2,h3,p,ul,dl,dd){margin:0;padding:0}
.ttl-root :where(ul){list-style:none}
.ttl-root :where(button,a,input,[tabindex]):focus-visible{outline:2px solid var(--ttl-gold);outline-offset:2px;border-radius:6px}
.ttl-svg{display:block;max-width:none;flex:none}
.ttl-sentinel{position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none}
.ttl-wrap{width:100%;max-width:1200px;margin:0 auto;padding:0 24px;position:relative}
.ttl-gold{color:var(--ttl-gold)}
.ttl-price .ttl-gold,.ttl-op .ttl-gold{color:var(--ttl-gold-bright)}
.ttl-h1{font-size:clamp(34px,5.2vw,72px);line-height:1.05;letter-spacing:-.035em;font-weight:500;text-align:center;max-width:980px}
.ttl-h2{font-size:clamp(28px,4vw,48px);line-height:1.08;letter-spacing:-.03em;font-weight:500}
.ttl-h3{font-size:18px;line-height:1.25;letter-spacing:-.01em;font-weight:600}
.ttl-k{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--ttl-muted);font-weight:600}
.ttl-fine{font-size:12px;line-height:1.5;color:var(--ttl-muted)}
.ttl-mask{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em}
.ttl-hero-word{display:inline-block;will-change:transform}

.ttl-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 22px;border-radius:999px;font-size:14px;font-weight:600;white-space:nowrap;transition:transform .25s cubic-bezier(.2,.8,.2,1),background-color .25s,box-shadow .25s,opacity .2s}
.ttl-btn:hover{transform:translateY(-1px)}
.ttl-btn:active{transform:translateY(0) scale(.98)}
.ttl-btn:disabled{opacity:.6;cursor:default;transform:none}
.ttl-btn-sm{height:38px;padding:0 16px;font-size:13px}
.ttl-btn-dark{background:var(--ttl-accent);color:var(--ttl-accent-ink)}
.ttl-btn-dark:hover{box-shadow:0 10px 24px -12px var(--ttl-accent)}
.ttl-btn-lilac{background:var(--ttl-lilac);color:var(--ttl-lilac-ink);border:1px solid var(--ttl-rule)}
.ttl-btn-ghost{border:1px solid var(--ttl-rule);background:var(--ttl-paper);color:var(--ttl-ink)}
.ttl-btn-glass{background:color-mix(in srgb,var(--ttl-paper) 75%,transparent);color:var(--ttl-ink);border:1px solid var(--ttl-rule);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.ttl-btn[data-busy]{opacity:.8}
.ttl-link{font-size:13px;text-decoration:underline;text-underline-offset:3px;color:var(--ttl-ink);font-weight:500}
.ttl-link:hover{color:var(--ttl-gold)}

/* nav */
.ttl-nav{position:sticky;top:0;z-index:40;background:color-mix(in srgb,var(--ttl-page) 94%,var(--ttl-paper));border-bottom:1px solid color-mix(in srgb,var(--ttl-rule) 65%,transparent);transition:background-color .35s,box-shadow .35s,border-color .35s}
.ttl-nav[data-scrolled]{background:color-mix(in srgb,var(--ttl-page) 96%,var(--ttl-paper));border-bottom-color:var(--ttl-rule);box-shadow:0 4px 20px -12px rgba(16,41,45,.12)}
.ttl-nav-in{max-width:1200px;margin:0 auto;padding:0 24px;height:68px;display:flex;align-items:center;gap:24px;position:relative}
.ttl-brand{display:inline-flex;align-items:center;gap:10px;font-weight:700;font-size:16px;letter-spacing:-.02em;min-width:0}
.ttl-brand > span:last-child{min-width:0}
.ttl-brand-sub{display:block;font-size:11px;font-weight:500;color:var(--ttl-muted);letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl-nav-links{display:flex;align-items:center;gap:6px;flex:1}
.ttl-nav-link{display:inline-flex;align-items:center;gap:4px;padding:8px 12px;border-radius:8px;font-size:14px;font-weight:500;color:var(--ttl-ink);white-space:nowrap;transition:background-color .2s}
.ttl-nav-link:hover,.ttl-nav-link[aria-expanded="true"]{background:color-mix(in srgb,var(--ttl-ink) 6%,transparent)}
.ttl-caret{transition:transform .3s}
.ttl-nav-link[aria-expanded="true"] .ttl-caret{transform:rotate(180deg)}
.ttl-nav-end{display:flex;align-items:center;gap:8px;margin-left:auto;flex-shrink:0}
.ttl-prod{position:relative}
.ttl-prod-panel{position:absolute;top:calc(100% + 8px);left:-12px;width:360px;padding:8px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule);box-shadow:0 30px 60px -30px rgba(16,41,45,.35);opacity:0;visibility:hidden;transform:translateY(-6px) scale(.98);transform-origin:20% 0;transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1),visibility .25s}
.ttl-prod-panel::before{content:"";position:absolute;left:0;right:0;top:-12px;height:12px}
.ttl-prod-panel[data-open]{opacity:1;visibility:visible;transform:none}
.ttl-prod-item{display:flex;gap:12px;padding:12px;border-radius:10px;transition:background-color .2s}
.ttl-prod-item:hover{background:var(--ttl-page)}
.ttl-prod-item b{display:block;font-weight:600;font-size:14px}
.ttl-prod-item small{display:block;font-size:12.5px;color:var(--ttl-muted);line-height:1.4}
.ttl-prod-ic{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:var(--ttl-page);color:var(--ttl-gold);flex:none}
.ttl-burger{display:none;width:42px;height:42px;place-items:center;border-radius:10px;border:1px solid var(--ttl-rule);background:var(--ttl-paper);flex-shrink:0}
.ttl-sheet{display:none}
.ttl-sheet-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--ttl-rule)}
.ttl-progress{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--ttl-gold);transform:scaleX(0);transform-origin:0 50%;opacity:.9}

/* hero */
.ttl-hero{position:relative;padding:56px 0 0}
.ttl-hero-glow{position:absolute;left:50%;top:220px;width:min(1100px,120vw);height:640px;transform:translateX(-50%);background:radial-gradient(closest-side,color-mix(in srgb,var(--ttl-lilac) 70%,transparent),transparent 72%);opacity:.65;pointer-events:none;z-index:-1}
.ttl-hero-grid{position:absolute;inset:0 0 auto 0;height:560px;background-image:linear-gradient(var(--ttl-rule) 1px,transparent 1px),linear-gradient(90deg,var(--ttl-rule) 1px,transparent 1px);background-size:64px 64px;background-position:center -1px;-webkit-mask-image:radial-gradient(ellipse 60% 70% at 50% 0%,rgb(0 0 0) 30%,transparent 75%);mask-image:radial-gradient(ellipse 60% 70% at 50% 0%,rgb(0 0 0) 30%,transparent 75%);opacity:.55;pointer-events:none;z-index:-1}
.ttl-hero-head{display:flex;flex-direction:column;align-items:center;text-align:center}
.ttl-hero-badge{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;border:1px solid var(--ttl-rule);background:var(--ttl-paper);font-size:12px;font-weight:600;color:var(--ttl-ink);margin-bottom:20px}
.ttl-hero-badge i{width:7px;height:7px;border-radius:50%;background:var(--ttl-good)}
.ttl-hero-text{max-width:680px;margin-top:20px;font-size:17px;color:var(--ttl-muted)}
.ttl-hero-ctas{display:flex;gap:12px;margin-top:26px;flex-wrap:wrap;justify-content:center}
.ttl-hero-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 22px;margin-top:20px;font-size:12.5px;font-weight:500;color:var(--ttl-muted)}
.ttl-hero-pills span{display:inline-flex;align-items:center;gap:6px}
.ttl-hero-pills svg{color:var(--ttl-good)}
.ttl-device-wrap{position:relative;max-width:1100px;margin:48px auto 0;padding:0 24px;perspective:1800px}
.ttl-device{transform-origin:50% 100%;will-change:transform}
.ttl-device-bezel{border-radius:16px;padding:10px;background:linear-gradient(160deg,hsl(215 28% 16%),hsl(216 32% 9%));box-shadow:0 1px 0 rgba(255,255,255,.08) inset,0 50px 100px -40px hsl(215 30% 12% / .5),0 20px 40px -30px hsl(215 30% 12% / .35)}
.ttl-floats{position:absolute;inset:0;z-index:3;pointer-events:none}
.ttl-float{position:absolute;right:-16px;top:-32px}
.ttl-float-2{right:auto;top:auto;left:-32px;bottom:24px}
.ttl-float-2 .ttl-flow{width:300px}
.ttl-float-in{will-change:transform}
.ttl-flow{pointer-events:auto;width:328px;padding:12px;border-radius:12px;background:var(--ttl-deep);color:var(--ttl-deep-ink);box-shadow:0 24px 50px -24px rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.08);animation:ttl-flash .9s cubic-bezier(.2,.8,.2,1)}
.ttl-flow-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:12px;color:var(--ttl-deep-muted);margin-bottom:10px}
.ttl-flow-top b{color:var(--ttl-deep-ink);font-weight:600;font-variant-numeric:tabular-nums}
.ttl-flow-top em{font-style:normal;color:var(--ttl-gold-bright);font-weight:600}
.ttl-flow-row{display:flex;align-items:center;gap:8px}
.ttl-flow-chip{display:inline-flex;align-items:center;gap:6px;flex:0 1 auto;min-width:0;padding:7px 9px;border-radius:8px;background:rgba(255,255,255,.08);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl-flow-chip i{width:14px;height:14px;border-radius:4px;background:var(--ttl-gold-bright);flex:none}
.ttl-flow-chip-b i{background:var(--ttl-lilac)}
.ttl-flow-arrow{color:var(--ttl-deep-muted)}
.ttl-flow-arrow path{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.ttl-flow-arrow path:first-child{stroke-dasharray:3 4;animation:ttl-dash 1s linear infinite}
@keyframes ttl-dash{to{stroke-dashoffset:-14}}
@keyframes ttl-flash{from{box-shadow:0 0 0 2px var(--ttl-gold-bright),0 24px 50px -24px rgba(0,0,0,.55)}}

/* dashboard */
.ttl-dash{display:grid;grid-template-columns:216px 1fr;min-height:620px;border-radius:12px;overflow:hidden;background:var(--ttl-paper);color:var(--ttl-ink);font-size:13px}
.ttl-side{background:color-mix(in srgb,var(--ttl-page) 70%,var(--ttl-paper));border-right:1px solid var(--ttl-rule);padding:16px 10px;display:flex;flex-direction:column;gap:2px;overflow:hidden}
.ttl-side-brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:12.5px;padding:2px 8px 14px}
.ttl-side-label{font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--ttl-muted);padding:12px 8px 6px;font-weight:600}
.ttl-side-item,.ttl-side-acc{display:flex;align-items:center;gap:9px;width:100%;padding:7px 8px;border-radius:7px;text-align:left;color:var(--ttl-muted);transition:background-color .2s,color .2s}
.ttl-side-item:hover,.ttl-side-acc:hover{background:color-mix(in srgb,var(--ttl-ink) 5%,transparent);color:var(--ttl-ink)}
.ttl-side-item[data-on],.ttl-side-acc[data-on]{background:var(--ttl-paper);color:var(--ttl-ink);font-weight:600;box-shadow:0 1px 2px rgba(16,41,45,.08),0 0 0 1px var(--ttl-rule)}
.ttl-side-acc i{width:8px;height:8px;border-radius:3px;flex:none}
.ttl-side-acc span{flex:1}
.ttl-side-acc small{font-variant-numeric:tabular-nums;font-size:11.5px}
.ttl-side-foot{margin-top:auto;display:flex;align-items:center;gap:9px;padding:7px 8px;color:var(--ttl-muted);font-size:12px}
.ttl-main{position:relative;padding:18px 24px;overflow:hidden;display:flex;flex-direction:column;min-width:0}
.ttl-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:12px;color:var(--ttl-muted);padding-bottom:14px;border-bottom:1px solid var(--ttl-rule)}
.ttl-crumbs b{color:var(--ttl-ink);font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.ttl-live{margin-left:auto;display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:color-mix(in srgb,var(--ttl-good) 12%,transparent);color:var(--ttl-good);font-size:11px;font-weight:600;white-space:nowrap;flex-shrink:0}
.ttl-live i{width:6px;height:6px;border-radius:50%;background:currentColor;animation:ttl-pulse 1.8s ease-in-out infinite}
@keyframes ttl-pulse{50%{opacity:.25}}
.ttl-tabs-sm{display:none}
.ttl-view{padding-top:16px;flex:1;min-height:0;display:flex;flex-direction:column;animation:ttl-in .55s cubic-bezier(.2,.8,.2,1)}
@keyframes ttl-in{from{opacity:0;transform:translateY(10px)}}
.ttl-ov-head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start}
.ttl-ov-head .ttl-k{margin-top:10px}
.ttl-total{font-size:clamp(24px,3vw,34px);letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1.15;margin-top:2px;font-weight:600}
.ttl-delta{font-size:12px;color:var(--ttl-muted);margin-top:4px}
.ttl-delta span{color:var(--ttl-good);font-weight:600}
.ttl-spark{display:flex;flex-direction:column;align-items:flex-end;gap:10px;flex:1;max-width:300px}
.ttl-spark-svg{width:100%;height:76px}
.ttl-seg{display:inline-flex;padding:3px;border-radius:9px;background:var(--ttl-page);border:1px solid var(--ttl-rule)}
.ttl-seg button{padding:4px 10px;border-radius:6px;font-size:11.5px;color:var(--ttl-muted);transition:background-color .25s,color .25s,box-shadow .25s}
.ttl-seg button[aria-selected="true"]{background:var(--ttl-paper);color:var(--ttl-ink);font-weight:600;box-shadow:0 1px 2px rgba(16,41,45,.12)}
.ttl-accs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px}
.ttl-acc{display:flex;flex-direction:column;gap:3px;text-align:left;padding:11px;border-radius:10px;border:1px solid var(--ttl-rule);background:var(--ttl-paper);transition:border-color .25s,transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s,opacity .3s}
.ttl-acc:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--ttl-ink) 25%,transparent);box-shadow:0 14px 26px -18px rgba(16,41,45,.4)}
.ttl-acc[data-on]{border-color:var(--ttl-gold);box-shadow:0 0 0 3px color-mix(in srgb,var(--ttl-gold) 18%,transparent)}
.ttl-acc[data-dim]{opacity:.5}
.ttl-acc-top{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--ttl-muted);font-weight:500}
.ttl-acc-top i{width:8px;height:8px;border-radius:3px}
.ttl-acc-go{margin-left:auto;opacity:0;transform:translateX(-4px);transition:opacity .25s,transform .25s}
.ttl-acc:hover .ttl-acc-go{opacity:1;transform:none}
.ttl-acc-bal{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.ttl-acc-kind{font-size:11px;color:var(--ttl-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl-ov-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:14px;margin-top:14px;align-items:stretch}
.ttl-recent{display:flex;flex-direction:column}
.ttl-recent-head{display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;font-size:12.5px}
.ttl-recent-head b{font-weight:600}
.ttl-recent-row{display:grid;grid-template-columns:58px 1fr auto;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--ttl-rule);font-size:12px}
.ttl-recent-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl-shot-card{border-radius:10px;border:1px solid var(--ttl-rule);background:var(--ttl-page);padding:8px;display:flex;flex-direction:column;gap:6px}
.ttl-shot-head{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--ttl-muted);font-weight:600}
.ttl-shot-frame{border-radius:7px;overflow:hidden;border:1px solid var(--ttl-rule);background:var(--ttl-paper);max-height:132px}
.ttl-break{margin-top:auto;padding-top:14px}
.ttl-break-head{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}
.ttl-break-head b{font-weight:600;font-size:12.5px}
.ttl-break-head span{font-size:11.5px;color:var(--ttl-muted)}
.ttl-bar{position:relative;display:flex;gap:3px;height:11px}
.ttl-bar span{display:block;height:100%;border-radius:3px;min-width:3px;transition:opacity .3s,transform .3s;outline-offset:2px}
.ttl-bar span:hover,.ttl-bar span:focus-visible{transform:scaleY(1.35)}
.ttl-bar span[data-dim]{opacity:.3}
.ttl-bar-lg{height:16px}
.ttl-tip{position:absolute;bottom:calc(100% + 8px);transform:translateX(-50%);padding:5px 9px;border-radius:7px;background:var(--ttl-ink);color:var(--ttl-paper);font-size:11px;font-style:normal;white-space:nowrap;pointer-events:none}
.ttl-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;font-size:11.5px;color:var(--ttl-muted)}
.ttl-legend span{display:inline-flex;align-items:center;gap:6px}
.ttl-legend i{width:8px;height:8px;border-radius:3px}

.ttl-move .ttl-h3,.ttl-act .ttl-h3{margin-bottom:14px}
.ttl-form{display:flex;flex-direction:column;gap:12px;max-width:520px}
.ttl-pick{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center}
.ttl-pick-col{display:flex;flex-direction:column;gap:6px}
.ttl-pill{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:8px;border:1px solid var(--ttl-rule);font-size:12.5px;transition:border-color .2s,background-color .2s,box-shadow .2s}
.ttl-pill small{color:var(--ttl-muted);font-variant-numeric:tabular-nums}
.ttl-pill[aria-pressed="true"]{border-color:var(--ttl-ink);background:color-mix(in srgb,var(--ttl-gold) 8%,var(--ttl-paper));box-shadow:0 0 0 1px var(--ttl-ink) inset}
.ttl-swap{display:grid;place-items:center;width:32px;height:32px;margin-top:18px;border-radius:50%;border:1px solid var(--ttl-rule);transition:transform .4s cubic-bezier(.2,.8,.2,1)}
.ttl-swap:hover{transform:rotate(180deg)}
.ttl-field{display:flex;flex-direction:column;gap:6px}
.ttl-amt{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--ttl-rule);padding:2px 0 6px;transition:border-color .2s}
.ttl-amt:focus-within{border-color:var(--ttl-ink)}
.ttl-amt b{font-weight:500;font-size:18px;color:var(--ttl-muted)}
.ttl-amt input{border:0;outline:0;background:none;font-size:24px;letter-spacing:-.02em;width:100%;font-variant-numeric:tabular-nums;padding:0}
.ttl-chips{display:flex;gap:6px;flex-wrap:wrap}
.ttl-chips button{padding:5px 10px;border-radius:999px;background:var(--ttl-page);font-size:12px;border:1px solid var(--ttl-rule);transition:background-color .2s}
.ttl-chips button:hover{background:var(--ttl-paper)}
.ttl-memo{border:1px solid var(--ttl-rule);border-radius:8px;padding:8px 10px;font-size:12.5px;background:var(--ttl-paper);outline:0}
.ttl-memo:focus{border-color:var(--ttl-ink)}
.ttl-form .ttl-btn{align-self:flex-start;height:40px}
.ttl-err{font-size:12.5px;color:rgb(179 65 46)}
.ttl-review{display:flex;flex-direction:column;gap:14px;max-width:460px}
.ttl-route{display:flex;align-items:center;gap:12px;font-size:13px}
.ttl-route span{padding:6px 10px;border-radius:8px;background:var(--ttl-page);border:1px solid var(--ttl-rule)}
.ttl-route-line{color:var(--ttl-gold)}
.ttl-route-line path{stroke-dasharray:4 4;animation:ttl-dash .8s linear infinite}
.ttl-review-amt{font-size:30px;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.ttl-dl{display:flex;flex-direction:column;border-top:1px solid var(--ttl-rule)}
.ttl-dl div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--ttl-rule);font-size:12.5px}
.ttl-dl dt{color:var(--ttl-muted)}
.ttl-dl dd{font-variant-numeric:tabular-nums;font-weight:500}
.ttl-row{display:flex;gap:8px}
.ttl-row .ttl-btn{height:40px}
.ttl-done{display:flex;align-items:center;flex-wrap:wrap;gap:10px;font-weight:600}
.ttl-done-ic{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--ttl-good);color:rgb(255 255 255)}
.ttl-act{display:flex;flex-direction:column;min-height:0;flex:1}
.ttl-act-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.ttl-ledger{overflow:auto;flex:1;min-height:0;border-top:1px solid var(--ttl-rule);scrollbar-width:thin}
.ttl-ledger li{display:grid;grid-template-columns:72px 1fr auto 90px;align-items:center;gap:12px;padding:10px 2px;border-bottom:1px solid var(--ttl-rule)}
.ttl-led-date{color:var(--ttl-muted);font-size:12px}
.ttl-led-text{display:flex;flex-direction:column;min-width:0}
.ttl-led-text small{color:var(--ttl-muted);font-size:11px}
.ttl-led-status{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--ttl-page);color:var(--ttl-muted)}
.ttl-led-status[data-s="ACC"]{background:color-mix(in srgb,var(--ttl-good) 12%,transparent);color:var(--ttl-good)}
.ttl-led-status[data-s="Menunggu"]{background:color-mix(in srgb,var(--ttl-gold) 14%,transparent);color:var(--ttl-gold)}
.ttl-led-amt{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.ttl-led-amt[data-in]{color:var(--ttl-good)}
.ttl-led-empty{display:block!important;color:var(--ttl-muted);padding:20px 2px}

/* sections */
.ttl-sec{position:relative;padding:104px 0}
.ttl-split{display:grid;grid-template-columns:210px 1fr;gap:40px}
.ttl-label{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;color:var(--ttl-gold);height:max-content;padding-top:8px}
.ttl-label::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:ttl-ping 2.4s ease-out infinite}
@keyframes ttl-ping{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ttl-gold) 50%,transparent)}80%,100%{box-shadow:0 0 0 8px transparent}}
.ttl-benefits{border-bottom:1px solid var(--ttl-rule)}
.ttl-benefits-text{font-size:clamp(21px,2.5vw,30px);line-height:1.34;letter-spacing:-.02em;max-width:840px}
.ttl-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:64px;max-width:840px}
.ttl-stat{position:relative;display:flex;flex-direction:column;gap:6px;padding-top:18px}
.ttl-stat-rule{position:absolute;top:0;left:0;right:0;height:1px;background:var(--ttl-ink);opacity:.25;transform-origin:0 50%}
.ttl-stat b{font-size:clamp(36px,4.5vw,54px);font-weight:500;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.ttl-stat span:last-child{font-size:12.5px;color:var(--ttl-muted)}

/* features & role tabs */
.ttl-feats{background:color-mix(in srgb,var(--ttl-page) 60%,var(--ttl-rule))}
.ttl-feat-label{margin-bottom:24px}
.ttl-feat-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:64px}
.ttl-stage-col{position:relative}
.ttl-stage{position:sticky;top:calc(50vh - 250px);height:500px;border-radius:12px;overflow:hidden;background:var(--ttl-paper);box-shadow:0 1px 0 var(--ttl-rule),0 40px 80px -50px rgba(16,41,45,.35);transition:background-color .7s}
.ttl-stage[data-scene="1"]{background:var(--ttl-deep)}
.ttl-stage-layer{position:absolute;inset:0;opacity:0;visibility:hidden;transform:translateY(24px) scale(.97);transition:opacity .6s,transform .8s cubic-bezier(.2,.8,.2,1),visibility .6s}
.ttl-stage-layer[data-on]{opacity:1;visibility:visible;transform:none}
.ttl-stage-count{position:absolute;left:18px;bottom:14px;font-size:11.5px;letter-spacing:.06em;color:var(--ttl-muted);font-variant-numeric:tabular-nums;transition:color .6s}
.ttl-stage[data-scene="1"] .ttl-stage-count{color:var(--ttl-deep-muted)}
.ttl-stage-count b{color:var(--ttl-gold);font-weight:600}
.ttl-stage[data-scene="1"] .ttl-stage-count b{color:var(--ttl-gold-bright)}
.ttl-feat-copy{display:flex;flex-direction:column}
.ttl-feat{min-height:64vh;display:flex;flex-direction:column;justify-content:center;gap:12px;opacity:.4;transition:opacity .5s}
.ttl-feat[data-on]{opacity:1}
.ttl-feat-n{font-size:12px;font-weight:600;color:var(--ttl-gold);letter-spacing:.08em}
.ttl-feat-title{font-size:clamp(22px,2.4vw,28px);letter-spacing:-.02em;font-weight:500}
.ttl-feat p{color:var(--ttl-muted);max-width:440px}
.ttl-feat-inline{display:none}
.ttl-scene{position:absolute;inset:0;display:grid;place-items:center;padding:24px}

.ttl-setup-card{position:relative;width:min(400px,100%);padding:16px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule);box-shadow:0 24px 50px -30px rgba(16,41,45,.35)}
.ttl-setup-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
.ttl-setup-head span{display:flex;flex-direction:column}
.ttl-setup-head b{font-weight:600;font-size:14px}
.ttl-setup-head small{font-size:11.5px;color:var(--ttl-muted)}
.ttl-setup-list{display:flex;flex-direction:column;gap:6px}
.ttl-setup-list button{display:flex;align-items:center;gap:10px;width:100%;padding:10px;border-radius:10px;border:1px solid var(--ttl-rule);font-size:13px;text-align:left;transition:border-color .35s,background-color .35s}
.ttl-setup-list button[data-on]{border-color:color-mix(in srgb,var(--ttl-good) 35%,transparent);background:color-mix(in srgb,var(--ttl-good) 5%,var(--ttl-paper))}
.ttl-setup-ic{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--ttl-page);color:var(--ttl-gold);flex:none}
.ttl-tick{margin-left:auto;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--ttl-rule);color:transparent;transition:background-color .3s,border-color .3s,color .3s,transform .45s cubic-bezier(.3,1.6,.5,1)}
.ttl-setup-list button[data-on] .ttl-tick{background:var(--ttl-good);border-color:var(--ttl-good);color:rgb(255 255 255);transform:scale(1.08)}
.ttl-setup-list button[data-last]{border-style:dashed}
.ttl-setup-foot{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:11.5px;color:var(--ttl-muted);font-variant-numeric:tabular-nums}
.ttl-meter{flex:1;height:4px;border-radius:2px;background:var(--ttl-page);overflow:hidden}
.ttl-meter i{display:block;height:100%;background:var(--ttl-good);border-radius:2px;transition:width .5s cubic-bezier(.2,.8,.2,1)}
.ttl-cursor{position:absolute;right:-24px;top:42%;transition:transform 1.1s cubic-bezier(.6,0,.2,1);pointer-events:none}
.ttl-cursor[data-at]{transform:translate(-76px,80px)}

.ttl-scene-phone{overflow:hidden;color:var(--ttl-deep-ink)}
.ttl-bokeh{position:absolute;inset:-20%;background:radial-gradient(circle at 18% 30%,color-mix(in srgb,var(--ttl-gold-bright) 45%,transparent) 0,transparent 18%),radial-gradient(circle at 82% 22%,color-mix(in srgb,var(--ttl-lilac) 35%,transparent) 0,transparent 14%),radial-gradient(circle at 70% 80%,color-mix(in srgb,var(--ttl-gold-bright) 25%,transparent) 0,transparent 20%);filter:blur(18px)}
.ttl-phone{position:relative;width:212px;height:412px;padding:9px;border-radius:32px;background:linear-gradient(150deg,hsl(215 25% 22%),hsl(216 32% 8%) 60%);box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 40px 70px -20px rgba(0,0,0,.65);transform:perspective(1100px) rotateY(-12deg) rotateX(5deg) rotateZ(3deg);transition:transform 1s cubic-bezier(.2,.8,.2,1)}
.ttl-stage-layer[data-on] .ttl-phone,.ttl-feat[data-on] .ttl-phone{transform:perspective(1100px) rotateY(-6deg) rotateX(3deg) rotateZ(1.5deg)}
.ttl-phone-screen{position:relative;height:100%;border-radius:24px;overflow:hidden;background:linear-gradient(180deg,color-mix(in srgb,var(--ttl-deep) 80%,rgb(0 0 0)),var(--ttl-deep));padding:16px 14px;display:flex;flex-direction:column;gap:8px}
.ttl-phone-status{display:flex;justify-content:space-between;align-items:center;font-size:10px;opacity:.8;margin-bottom:6px}
.ttl-phone-status i{width:46px;height:14px;border-radius:999px;background:rgb(0 0 0);position:absolute;left:50%;top:10px;transform:translateX(-50%)}
.ttl-phone-k{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ttl-deep-muted);margin-top:8px}
.ttl-phone-bal{font-size:26px;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.ttl-phone-chart{width:100%;height:46px}
.ttl-phone-card{display:flex;flex-direction:column;padding:10px;border-radius:10px;background:rgba(255,255,255,.08);font-size:10.5px;color:var(--ttl-deep-muted)}
.ttl-phone-card b{font-size:14px;color:var(--ttl-deep-ink);font-weight:600;font-variant-numeric:tabular-nums}
.ttl-phone-btn{margin-top:auto;padding:10px;border-radius:10px;background:var(--ttl-gold-bright);color:var(--ttl-ink);font-size:12px;font-weight:600;transition:transform .2s,filter .2s}
.ttl-phone-btn:hover{filter:brightness(1.06)}
.ttl-phone-btn:active{transform:scale(.97)}
.ttl-phone-sheet{position:absolute;left:6px;right:6px;bottom:6px;padding:10px 14px 14px;border-radius:18px;background:var(--ttl-paper);color:var(--ttl-ink);display:flex;flex-direction:column;gap:8px;transform:translateY(110%);transition:transform .55s cubic-bezier(.2,.9,.2,1);box-shadow:0 -10px 30px rgba(0,0,0,.3)}
.ttl-phone-sheet[data-open]{transform:none}
.ttl-phone-grip{width:34px;height:4px;border-radius:2px;background:var(--ttl-rule);margin:0 auto 2px}
.ttl-phone-sheet b{font-size:12.5px;font-weight:600}
.ttl-phone-amt{font-size:20px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ttl-phone-sheet button{padding:9px;border-radius:10px;background:var(--ttl-accent);color:var(--ttl-accent-ink);font-size:12px;font-weight:600}
.ttl-phone-sent{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:4px 0}
.ttl-phone-sent small{font-size:11px;color:var(--ttl-muted)}
.ttl-phone-sent button{align-self:stretch;margin-top:4px}
.ttl-chipfloat{position:absolute;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-size:11.5px;color:var(--ttl-deep-ink);animation:ttl-bob 5s ease-in-out infinite;z-index:2}
.ttl-chipfloat svg{color:var(--ttl-gold-bright)}
.ttl-chipfloat-a{left:6%;top:12%}
.ttl-chipfloat-b{right:6%;bottom:16%;animation-delay:-2.5s}
@keyframes ttl-bob{50%{transform:translateY(-8px)}}

.ttl-range{-webkit-appearance:none;appearance:none;width:100%;height:4px;border-radius:2px;background:linear-gradient(90deg,var(--ttl-gold) var(--ttl-fill,50%),var(--ttl-rule) var(--ttl-fill,50%));outline-offset:6px;cursor:pointer}
.ttl-range::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--ttl-paper);border:2px solid var(--ttl-gold);box-shadow:0 2px 6px rgba(0,0,0,.2);transition:transform .2s}
.ttl-range::-webkit-slider-thumb:hover{transform:scale(1.15)}
.ttl-range::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:var(--ttl-paper);border:2px solid var(--ttl-gold)}
.ttl-range-lg{height:6px;border-radius:3px}

.ttl-rep-card{position:relative;width:min(420px,100%);padding:18px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule);box-shadow:0 30px 60px -36px rgba(16,41,45,.4);z-index:1}
.ttl-rep-back{position:absolute;width:min(420px,80%);height:260px;transform:translate(38px,-28px) rotate(2.5deg);opacity:.6;z-index:0;box-shadow:none}
.ttl-rep-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.ttl-rep-head b{font-weight:600}
.ttl-rep-total{font-size:26px;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums;margin:2px 0 14px}
.ttl-rep-row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.ttl-rep-row div{display:flex;flex-direction:column;gap:2px;padding:8px;border-radius:8px;border:1px solid var(--ttl-rule);font-size:11px;color:var(--ttl-muted)}
.ttl-rep-row span{display:inline-flex;align-items:center;gap:5px}
.ttl-rep-row i{width:7px;height:7px;border-radius:2px}
.ttl-rep-row b{color:var(--ttl-ink);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}

/* pipeline & simulator (#alur) */
.ttl-cov{border-top:1px solid var(--ttl-rule)}
.ttl-cov-title{max-width:780px}
.ttl-pipe-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:40px}
.ttl-pipe-card{display:flex;flex-direction:column;justify-content:space-between;padding:18px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule);transition:transform .25s,box-shadow .25s}
.ttl-pipe-card:hover{transform:translateY(-2px);box-shadow:0 16px 32px -24px rgba(16,41,45,.35)}
.ttl-pipe-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.ttl-pipe-num{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--ttl-page);border:1px solid var(--ttl-rule);font-size:12px;font-weight:700;color:var(--ttl-ink)}
.ttl-pipe-tag{font-size:11px;font-weight:600;color:var(--ttl-gold);padding:2px 8px;border-radius:999px;background:var(--ttl-page);border:1px solid var(--ttl-rule)}
.ttl-pipe-foot{margin-top:14px;padding-top:10px;border-top:1px solid var(--ttl-rule);display:flex;flex-direction:column;gap:2px}
.ttl-pipe-foot small{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--ttl-muted);font-weight:600}
.ttl-pipe-foot span{font-size:12px;font-weight:600;color:var(--ttl-ink)}

.ttl-cov-calc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:40px;margin-top:36px;padding:28px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule)}
.ttl-cov-ctl{display:flex;flex-direction:column;gap:12px}
.ttl-cov-dep{font-size:clamp(32px,4.2vw,46px);font-weight:600;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.ttl-cov-scale{display:flex;justify-content:space-between;font-size:11.5px;color:var(--ttl-muted)}
.ttl-cov-out{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.ttl-cov-out div{padding:12px;border-radius:10px;background:var(--ttl-page)}
.ttl-cov-out dt{font-size:11px;color:var(--ttl-muted);font-weight:500}
.ttl-cov-out dd{font-size:18px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-top:2px}
.ttl-cov-out div[data-over] dd{color:var(--ttl-good)}
.ttl-dots-wrap{display:flex;flex-direction:column;justify-content:center;gap:14px}
.ttl-dots{display:grid;grid-template-columns:repeat(20,1fr);gap:5px;align-content:center}
.ttl-dots i{display:block;aspect-ratio:1;border-radius:50%;background:var(--ttl-page);border:1px solid var(--ttl-rule);transition:background-color .25s,border-color .25s,transform .25s}
.ttl-dots i[data-on]{background:var(--ttl-accent);border-color:var(--ttl-accent);transform:scale(.9)}

/* role tabs block inside #peran */
.ttl-roles-card{margin-top:56px;padding:28px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule)}
.ttl-role-panel{display:grid;grid-template-columns:1.1fr .9fr;gap:32px;align-items:center;margin-top:20px}
.ttl-role-shot{border-radius:12px;padding:8px;background:var(--ttl-page);border:1px solid var(--ttl-rule)}
.ttl-role-shot-in{border-radius:8px;overflow:hidden;border:1px solid var(--ttl-rule);background:var(--ttl-paper)}
.ttl-role-caps{display:flex;flex-direction:column;gap:10px;margin-top:14px}
.ttl-role-caps li{display:flex;align-items:flex-start;gap:10px;font-size:14px;line-height:1.5;color:var(--ttl-ink)}
.ttl-role-check{margin-top:3px;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--ttl-accent);color:var(--ttl-accent-ink);flex:none}

/* deep-teal track standards block (#luaran) */
.ttl-price{background:var(--ttl-deep);color:var(--ttl-deep-ink);overflow:hidden}
.ttl-price .ttl-label{color:var(--ttl-gold-bright)}
.ttl-price-glow{position:absolute;right:-20%;top:-30%;width:900px;height:900px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--ttl-gold-bright) 20%,transparent),transparent);pointer-events:none}
.ttl-price-big{font-size:clamp(38px,5.2vw,68px);font-weight:500;letter-spacing:-.04em;line-height:1.05;color:var(--ttl-deep-muted)}
.ttl-price-big span{color:var(--ttl-deep-ink)}
.ttl-price-intro{margin-top:40px;font-size:13.5px;color:var(--ttl-deep-muted)}
.ttl-price-list{margin-top:16px;border-top:1px solid rgba(255,255,255,.14);max-width:820px}
.ttl-price-list > li{display:flex;align-items:center;gap:14px;padding:16px 0;border-bottom:1px solid rgba(255,255,255,.14);font-size:14.5px}
.ttl-price-check{color:var(--ttl-gold-bright);fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ttl-price-check path{stroke-dasharray:26}
.ttl-price-addon{flex-direction:column;align-items:stretch!important;gap:0!important}
.ttl-price-addon button{display:flex;align-items:center;gap:14px;text-align:left;font-weight:500}
.ttl-price-addon p{padding:10px 0 2px 32px;color:var(--ttl-deep-muted);font-size:13.5px;max-width:640px}
.ttl-plus{display:grid;place-items:center;flex:none;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.ttl-plus[data-open]{transform:rotate(135deg)}
.ttl-price .ttl-plus{color:var(--ttl-gold-bright)}
.ttl-collapse{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s cubic-bezier(.2,.8,.2,1)}
.ttl-collapse[data-open]{grid-template-rows:1fr}
.ttl-collapse > div{overflow:hidden;min-height:0}
.ttl-compare{margin-top:36px;max-width:820px;padding:22px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}
.ttl-compare-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;font-size:13px;color:var(--ttl-deep-muted)}
.ttl-step{display:inline-flex;align-items:center;border:1px solid rgba(255,255,255,.22);border-radius:999px}
.ttl-step button{width:34px;height:32px;font-size:16px;color:var(--ttl-deep-ink)}
.ttl-step output{min-width:32px;text-align:center;color:var(--ttl-deep-ink);font-variant-numeric:tabular-nums;font-weight:600}
.ttl-cbar{display:grid;grid-template-columns:160px 1fr 120px;align-items:center;gap:14px;padding:6px 0;font-size:12.5px;color:var(--ttl-deep-muted)}
.ttl-cbar i{display:block;height:10px;border-radius:5px;background:rgba(255,255,255,.22)}
.ttl-cbar b{text-align:right;font-weight:500;color:var(--ttl-deep-ink);font-variant-numeric:tabular-nums}
.ttl-cbar-us i{background:var(--ttl-gold-bright)}
.ttl-price .ttl-fine{color:var(--ttl-deep-muted);margin-top:10px}
.ttl-price-note{margin-top:24px!important}

/* faq */
.ttl-faq-title{margin-bottom:36px}
.ttl-faq-list{border-top:1px solid var(--ttl-rule);max-width:860px}
.ttl-faq-list li{border-bottom:1px solid var(--ttl-rule)}
.ttl-faq-list button{display:flex;justify-content:space-between;align-items:center;gap:20px;width:100%;padding:18px 0;text-align:left;font-size:15px;font-weight:500;transition:color .2s}
.ttl-faq-list button:hover{color:var(--ttl-gold)}
.ttl-faq-list p{padding:0 48px 20px 0;color:var(--ttl-muted);max-width:720px}
.ttl-faq-more{margin-top:24px;display:flex;flex-wrap:wrap;align-items:center;gap:16px}

/* cta */
.ttl-cta-sec{padding-top:40px;padding-bottom:40px}
.ttl-cta{position:relative;overflow:hidden;border-radius:12px;min-height:340px;display:flex;align-items:center;background:linear-gradient(120deg,var(--ttl-glow-a),var(--ttl-glow-b) 55%,var(--ttl-glow-c));transform-origin:50% 100%;border:1px solid var(--ttl-rule)}
.ttl-blob{position:absolute;border-radius:50%;filter:blur(50px);pointer-events:none;will-change:transform}
.ttl-blob-a{width:520px;height:520px;left:-120px;top:-180px;background:var(--ttl-glow-a)}
.ttl-blob-b{width:460px;height:460px;right:-80px;bottom:-200px;background:var(--ttl-glow-b)}
.ttl-blob-c{width:300px;height:300px;right:28%;top:-90px;background:rgba(255,255,255,.55)}
.ttl-grain{position:absolute;inset:0;opacity:.35;mix-blend-mode:soft-light;background-image:repeating-radial-gradient(circle at 17% 32%,rgba(0,0,0,.18) 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 73% 61%,rgba(255,255,255,.3) 0 1px,transparent 1px 4px);pointer-events:none}
.ttl-cta-in{position:relative;padding:44px;max-width:660px;display:flex;flex-direction:column;gap:16px}
.ttl-cta-in > p{color:var(--ttl-ink);opacity:.85;max-width:480px}
.ttl-cta-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}

/* operating dial card */
.ttl-op-sec{padding-top:32px;padding-bottom:96px}
.ttl-op{position:relative;display:grid;grid-template-columns:1fr 320px;align-items:center;gap:40px;min-height:320px;padding:44px;border-radius:12px;background:var(--ttl-deep);color:var(--ttl-deep-ink);overflow:hidden}
.ttl-op .ttl-h2{font-size:clamp(26px,3.2vw,36px)}
.ttl-op-copy{display:flex;flex-direction:column;gap:16px;max-width:520px}
.ttl-op-copy p{color:var(--ttl-deep-muted)}
.ttl-link-arrow{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--ttl-deep-ink);text-decoration:underline;text-underline-offset:4px}
.ttl-link-arrow svg{transition:transform .3s}
.ttl-link-arrow:hover svg{transform:translateX(4px)}
.ttl-op-art{display:grid;place-items:center}
.ttl-dial{width:280px;height:280px}

/* resources */
.ttl-res{padding-top:32px;padding-bottom:96px}
.ttl-res-title{font-size:clamp(24px,2.8vw,34px);max-width:760px;margin-bottom:36px}
.ttl-res-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.ttl-res-card{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:var(--ttl-deep);color:var(--ttl-deep-ink);transition:translate .45s cubic-bezier(.2,.8,.2,1),box-shadow .45s}
.ttl-res-card:hover{translate:0 -5px;box-shadow:0 30px 50px -30px rgba(16,41,45,.6)}
.ttl-res-thumb{height:164px;overflow:hidden;background:var(--ttl-paper);position:relative;border:1px solid var(--ttl-rule);border-bottom:0}
.ttl-art{position:absolute;inset:0;transition:transform .8s cubic-bezier(.2,.8,.2,1)}
.ttl-res-card:hover .ttl-art{transform:scale(1.05)}
.ttl-art-dash{background:linear-gradient(160deg,var(--ttl-page),var(--ttl-paper));padding:18px 0 0 18px}
.ttl-art-win{position:relative;height:100%;border-radius:8px 0 0 0;background:var(--ttl-paper);border:1px solid var(--ttl-rule);box-shadow:0 10px 30px -20px rgba(0,0,0,.3);padding:10px 10px 10px 56px}
.ttl-art-win > i{position:absolute;top:8px;width:6px;height:6px;border-radius:50%;background:var(--ttl-rule)}
.ttl-art-win > i:nth-child(1){left:8px}
.ttl-art-win > i:nth-child(2){left:17px}
.ttl-art-win > i:nth-child(3){left:26px}
.ttl-art-side{position:absolute;left:0;top:20px;bottom:0;width:46px;border-right:1px solid var(--ttl-rule);background:repeating-linear-gradient(180deg,transparent 0 10px,var(--ttl-page) 10px 16px)}
.ttl-art-win b{display:block;font-size:14px;font-weight:600;letter-spacing:-.02em;margin:14px 0 10px;color:var(--ttl-ink)}
.ttl-art-bars{display:flex;gap:2px;height:7px}
.ttl-art-bars em:nth-child(1){background:var(--ttl-accent)}
.ttl-art-bars em:nth-child(2){background:var(--ttl-gold)}
.ttl-art-bars em:nth-child(3){background:var(--ttl-chart-c)}
.ttl-art-bars em{display:block;border-radius:2px}
.ttl-art-rows{display:block;height:60px;margin-top:12px;background:repeating-linear-gradient(180deg,var(--ttl-rule) 0 1px,transparent 1px 14px)}
.ttl-art-report{background:var(--ttl-page);display:grid;place-items:center}
.ttl-art-paper{width:150px;height:200px;margin-top:36px;padding:14px;background:var(--ttl-paper);box-shadow:0 10px 30px -14px rgba(0,0,0,.35);transform:rotate(-4deg);display:flex;flex-direction:column;gap:8px;color:var(--ttl-ink)}
.ttl-art-paper small{font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:var(--ttl-gold);font-weight:700}
.ttl-art-paper b{font-size:12px;font-weight:600;line-height:1.15;letter-spacing:-.02em;text-transform:uppercase}
.ttl-art-paper svg{width:120px;height:56px;margin-top:auto}
.ttl-art-chart{background:var(--ttl-paper);padding:16px}
.ttl-art-chart svg{width:100%;height:100%}
.ttl-res-cap{display:flex;flex-direction:column;justify-content:space-between;gap:24px;padding:16px;flex:1}
.ttl-res-cap b{font-weight:500;font-size:14px;line-height:1.35}
.ttl-res-cap span{display:flex;justify-content:space-between;align-items:center;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ttl-deep-muted);font-weight:600}
.ttl-res-cap span svg{transition:transform .3s}
.ttl-res-card:hover .ttl-res-cap span svg{transform:translateX(4px);color:var(--ttl-gold-bright)}

/* footer */
.ttl-foot{position:relative;padding:72px 0 0;border-top:1px solid var(--ttl-rule);overflow:hidden}
.ttl-foot-grid{display:grid;grid-template-columns:1.4fr repeat(3,1fr);gap:28px;align-items:start}
.ttl-foot-col{display:flex;flex-direction:column;gap:8px;font-size:13px}
.ttl-foot-col b{font-weight:600;margin-bottom:6px;color:var(--ttl-ink)}
.ttl-foot-col a{color:var(--ttl-muted);transition:color .2s;width:max-content}
.ttl-foot-col a:hover{color:var(--ttl-ink);text-decoration:underline}
.ttl-foot-bar{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:52px;padding:18px 0;border-top:1px solid var(--ttl-rule);border-bottom:1px solid var(--ttl-rule);font-size:12px;color:var(--ttl-muted)}
.ttl-foot-legal-links{display:flex;flex-wrap:wrap;gap:16px}
.ttl-foot-legal-links a:hover{color:var(--ttl-ink)}
.ttl-legal{font-size:11.5px;line-height:1.6;color:var(--ttl-muted);margin-top:16px;max-width:980px}
.ttl-bigmark{display:flex;justify-content:center;margin-top:32px;font-size:clamp(68px,17vw,250px);line-height:.8;letter-spacing:-.05em;font-weight:600;color:transparent;-webkit-text-stroke:1px color-mix(in srgb,var(--ttl-ink) 24%,transparent);overflow:hidden;padding-top:.06em;user-select:none}
.ttl-bigmark span{display:inline-block;background:linear-gradient(180deg,color-mix(in srgb,var(--ttl-gold) 32%,transparent),transparent 85%);-webkit-background-clip:text;background-clip:text}

/* responsive breakpoints */
@media (max-width:1080px){
.ttl-float{right:-8px}
.ttl-float-2{left:-8px}
.ttl-pipe-grid{grid-template-columns:repeat(2,1fr)}
.ttl-foot-grid{grid-template-columns:repeat(2,1fr)}
}
@media (max-width:900px){
.ttl-nav-in{height:60px;gap:12px}
.ttl-nav-links{display:none}
.ttl-burger{display:grid}
.ttl-hide-sm{display:none}
.ttl-nav-login{height:36px;padding:0 13px;border-radius:999px;font-size:12.5px;font-weight:600;border:1px solid var(--ttl-rule);background:var(--ttl-paper)}
.ttl-sheet{display:flex;flex-direction:column;position:absolute;left:12px;right:12px;top:calc(100% + 6px);padding:12px;border-radius:12px;background:var(--ttl-paper);border:1px solid var(--ttl-rule);box-shadow:0 30px 60px -30px rgba(16,41,45,.4);opacity:0;visibility:hidden;transform:translateY(-8px);transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1),visibility .25s;z-index:50}
.ttl-sheet[data-open]{opacity:1;visibility:visible;transform:none}
.ttl-sheet > a{display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:8px;font-size:14px;font-weight:500}
.ttl-sheet > a:hover{background:var(--ttl-page)}
.ttl-split{grid-template-columns:1fr;gap:18px}
.ttl-sec{padding:64px 0}
.ttl-floats{position:relative;inset:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:14px;gap:10px}
.ttl-float,.ttl-float-2{position:relative;inset:auto}
.ttl-float .ttl-flow,.ttl-float-2 .ttl-flow{width:100%}
.ttl-feat-grid{grid-template-columns:1fr;gap:0}
.ttl-stage-col{display:none}
.ttl-feat{min-height:0;opacity:1;padding:16px 0 28px}
.ttl-feat-inline{display:block;position:relative;height:auto;min-height:360px;border-radius:12px;overflow:hidden;background:var(--ttl-paper);margin-bottom:14px;border:1px solid var(--ttl-rule)}
.ttl-feat-inline .ttl-scene{position:relative;inset:auto;min-height:360px;padding:18px}
.ttl-feat[data-feat="1"] .ttl-feat-inline{background:var(--ttl-deep)}
.ttl-role-panel{grid-template-columns:1fr;gap:22px}
.ttl-cov-calc{grid-template-columns:1fr;gap:24px;padding:20px}
.ttl-op{grid-template-columns:1fr;padding:28px;gap:24px}
.ttl-op-art{order:-1}
.ttl-res-grid{grid-template-columns:repeat(2,1fr)}
}
@media (max-width:720px){
.ttl-wrap{padding:0 16px}
.ttl-nav-in{padding:0 14px;gap:8px}
.ttl-brand{gap:8px;font-size:15px}
.ttl-brand-sub{font-size:10.5px}
.ttl-hero{padding:32px 0 0}
.ttl-hero-badge{padding:5px 12px;font-size:11.5px;text-align:center;max-width:100%}
.ttl-h1{font-size:clamp(28px,6.8vw,42px);line-height:1.1}
.ttl-hero-text{font-size:15px;margin-top:14px}
.ttl-hero-ctas{width:100%;max-width:420px;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}
.ttl-hero-ctas .ttl-btn{width:100%;padding:0 14px}
.ttl-hero-pills{gap:8px 14px;margin-top:18px;font-size:12px}
.ttl-dash{grid-template-columns:1fr;height:auto;min-height:480px}
.ttl-side{display:none}
.ttl-main{padding:14px}
.ttl-tabs-sm{display:flex;gap:4px;margin-top:12px;padding:3px;border-radius:9px;background:var(--ttl-page);border:1px solid var(--ttl-rule)}
.ttl-tabs-sm button{flex:1;min-height:36px;padding:6px 4px;border-radius:6px;font-size:11.5px;color:var(--ttl-muted);white-space:nowrap}
.ttl-tabs-sm button[aria-selected="true"]{background:var(--ttl-paper);color:var(--ttl-ink);font-weight:600;box-shadow:0 1px 2px rgba(16,41,45,.12)}
.ttl-ov-head{flex-direction:column;gap:12px}
.ttl-ov-grid{grid-template-columns:1fr}
.ttl-spark{max-width:none;width:100%;align-items:stretch}
.ttl-spark .ttl-seg{align-self:flex-start}
.ttl-accs{grid-template-columns:1fr}
.ttl-acc{flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px 12px}
.ttl-acc-top{flex:1}
.ttl-acc-kind{width:100%}
.ttl-pick{grid-template-columns:1fr}
.ttl-swap{margin:0 auto;transform:rotate(90deg)}
.ttl-route{flex-wrap:wrap;gap:8px}
.ttl-act-head{flex-direction:column;align-items:stretch;gap:10px}
.ttl-act-head .ttl-seg{align-self:flex-start}
.ttl-ledger li{grid-template-columns:52px 1fr auto;gap:8px;font-size:12px}
.ttl-led-status{display:none}
.ttl-stats{grid-template-columns:repeat(3,1fr);gap:14px;margin-top:36px}
.ttl-stat{padding-top:14px}
.ttl-stat b{font-size:clamp(26px,6.5vw,38px)}
.ttl-stat span:last-child{font-size:11.5px;line-height:1.35}
.ttl-pipe-grid{grid-template-columns:1fr}
.ttl-cov-out{grid-template-columns:repeat(3,1fr);gap:8px}
.ttl-cov-out div{padding:10px}
.ttl-cov-out dd{font-size:15px}
.ttl-dots{grid-template-columns:repeat(16,1fr);gap:3px}
.ttl-setup-head,.ttl-rep-head,.ttl-compare-head{flex-wrap:wrap;gap:10px}
.ttl-rep-row{grid-template-columns:1fr;gap:6px}
.ttl-rep-row div{flex-direction:row;justify-content:space-between;align-items:center}
.ttl-roles-card{padding:16px;margin-top:32px}
.ttl-cta-in{padding:24px 20px}
.ttl-cta-row{flex-direction:column;align-items:stretch}
.ttl-cta-row .ttl-btn{width:100%}
.ttl-op{padding:22px 18px}
.ttl-dial{width:200px;height:200px}
.ttl-res-grid{grid-template-columns:1fr}
.ttl-cbar{grid-template-columns:1fr;gap:6px}
.ttl-cbar b{text-align:left}
.ttl-foot{padding:48px 0 0}
.ttl-foot-grid{grid-template-columns:1fr 1fr;gap:24px 16px}
.ttl-foot-col:first-child{grid-column:1 / -1}
.ttl-foot-bar{flex-direction:column;align-items:flex-start;margin-top:36px}
.ttl-floats{grid-template-columns:1fr}
.ttl-device-wrap{padding:0 12px;margin-top:28px}
.ttl-device-bezel{padding:6px;border-radius:14px}
}
@media (max-width:420px){
.ttl-stats{grid-template-columns:1fr;gap:18px}
.ttl-cov-out{grid-template-columns:1fr}
.ttl-foot-grid{grid-template-columns:1fr}
}

@media (prefers-reduced-motion:reduce){
.ttl-root *,.ttl-root *::before,.ttl-root *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;transition-delay:0ms!important}
}
`;
