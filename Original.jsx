// Tunify presentation recovered from the original Base44 player and result views.
import * as x from "react/jsx-runtime";
import {
  Pause as c,
  Play as l,
  Heart as _e,
  ArrowLeft as r,
} from "lucide-react";
const y = x,
  i = (...classes) => classes.filter(Boolean).join(" "),
  p = i,
  _ = (ms) => (ms / 1000).toFixed(1) + " שנ׳";
function ve({ src, ...props }) {
  const small = src?.replace("400x400bb", "100x100bb");
  return (
    <div className="relative">
      <img
        {...props}
        src={small}
        alt=""
        style={{ position: "absolute", inset: 0 }}
      />
      <img
        {...props}
        src={src}
        onError={(e) => {
          e.currentTarget.style.opacity = 0;
        }}
      />
    </div>
  );
}
function w({
  progress: e = 0,
  color: t = `#1DB954`,
  secondsLeft: n = 30,
  warning: r,
}) {
  let a = Math.min(100, Math.max(0, e * 100));
  return (0, x.jsxs)(`div`, {
    className: `w-full`,
    children: [
      (0, x.jsxs)(`div`, {
        className: `mb-2 flex items-center justify-between text-[11px] font-semibold tracking-wide`,
        children: [
          (0, x.jsx)(`span`, { className: `text-white/40`, children: `נותרו` }),
          (0, x.jsxs)(`span`, {
            className: i(
              `tabular-nums`,
              r ? `animate-soft-blink text-[#E91429]` : `text-white/80`,
            ),
            style: { color: r ? void 0 : t },
            children: [n, ` שנ׳`],
          }),
        ],
      }),
      (0, x.jsx)(`div`, {
        className: `h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]`,
        children: (0, x.jsx)(`div`, {
          className: i(`h-full rounded-full`, r && `animate-soft-blink`),
          style: {
            width: `${a}%`,
            backgroundColor: t,
            boxShadow: `0 0 18px ${t}66`,
            transition: `width 120ms linear, background-color 500ms linear`,
          },
        }),
      }),
      (0, x.jsx)(`div`, {
        className: `mt-2 flex justify-between px-0.5`,
        children: [0, 10, 15, 20, 25, 30].map((e) =>
          (0, x.jsx)(
            `span`,
            {
              className: `h-1 w-1 rounded-full`,
              style: {
                backgroundColor:
                  a >= (e / 30) * 100 ? t : `rgba(255,255,255,0.12)`,
              },
            },
            e,
          ),
        ),
      }),
    ],
  });
}
var T = 74,
  E = 2 * Math.PI * T;
function D({ playing: e, onToggle: t, progress: n = 0, color: r = `#1DB954` }) {
  return (0, x.jsxs)(`div`, {
    className: `relative grid h-44 w-44 place-items-center sm:h-52 sm:w-52`,
    children: [
      e &&
        (0, x.jsxs)(x.Fragment, {
          children: [
            (0, x.jsx)(`span`, {
              "aria-hidden": !0,
              className: `absolute inset-4 rounded-full border border-[#1DB954]/40 animate-pulse-ring`,
            }),
            (0, x.jsx)(`span`, {
              "aria-hidden": !0,
              className: `absolute inset-4 rounded-full border border-[#1DB954]/25 animate-pulse-ring`,
              style: { animationDelay: `1.2s` },
            }),
          ],
        }),
      (0, x.jsxs)(`svg`, {
        viewBox: `0 0 160 160`,
        className: `h-full w-full -rotate-90`,
        children: [
          (0, x.jsx)(`circle`, {
            cx: `80`,
            cy: `80`,
            r: T,
            fill: `none`,
            stroke: `rgba(255,255,255,0.07)`,
            strokeWidth: `5`,
          }),
          (0, x.jsx)(`circle`, {
            cx: `80`,
            cy: `80`,
            r: T,
            fill: `none`,
            stroke: r,
            strokeWidth: `5`,
            strokeLinecap: `round`,
            strokeDasharray: E,
            strokeDashoffset: E * (1 - Math.min(1, Math.max(0, n))),
            style: {
              transition: `stroke 400ms linear, stroke-dashoffset 120ms linear`,
            },
          }),
        ],
      }),
      (0, x.jsx)(`button`, {
        type: `button`,
        onClick: t,
        "aria-label": e ? `עצור את הדגימה` : `נגן את הדגימה`,
        className: `absolute grid h-[112px] w-[112px] place-items-center rounded-full bg-gradient-to-br from-[#1ED760] to-[#0f7a37] text-black shadow-[0_20px_50px_-18px_rgba(29,185,84,0.95)] transition-all duration-300 hover:scale-105 hover:shadow-[0_26px_60px_-18px_rgba(29,185,84,1)] active:scale-95 sm:h-[128px] sm:w-[128px]`,
        children: e
          ? (0, x.jsx)(c, {
              className: `h-9 w-9 sm:h-10 sm:w-10`,
              fill: `currentColor`,
              strokeWidth: 0,
            })
          : (0, x.jsx)(l, {
              className: `ms-1 h-9 w-9 sm:h-10 sm:w-10`,
              fill: `currentColor`,
              strokeWidth: 0,
            }),
      }),
    ],
  });
}
var W = [
  { until: 10, color: `#1DB954` },
  { until: 15, color: `#A8D92B` },
  { until: 20, color: `#F5C542` },
  { until: 25, color: `#F58B33` },
  { until: 30, color: `#E91429` },
];
function G(e) {
  return (W.find((t) => e <= t.until) || W[W.length - 1]).color;
}
function K(e) {
  return e >= 25;
}
function De({
  result: e,
  isFavorite: t,
  onToggleFavorite: n,
  onNext: i,
  party,
  last,
}) {
  let { correct: a, kind: o, points: s, entry: c } = e,
    l = a
      ? { label: `זיהית נכון!`, color: `#1DB954`, bg: `rgba(29,185,84,0.14)` }
      : o === `artist`
        ? {
            label: `אותו זמר, שיר אחר`,
            color: `#F58B33`,
            bg: `rgba(245,139,51,0.14)`,
          }
        : o === `skip`
          ? {
              label: `דילגת על השיר`,
              color: `#F5C542`,
              bg: `rgba(245,197,66,0.12)`,
            }
          : {
              label: `נגמר הזמן`,
              color: `#E91429`,
              bg: `rgba(233,20,41,0.14)`,
            };
  return (0, y.jsxs)(`div`, {
    className: `round-reveal mt-6 flex flex-col items-center`,
    children: [
      (0, y.jsx)(`span`, {
        className: `rounded-full px-3.5 py-1.5 text-xs font-black tracking-wide`,
        style: { color: l.color, backgroundColor: l.bg },
        children: l.label,
      }),
      (0, y.jsxs)(`div`, {
        className: `relative mt-5 w-full max-w-xs`,
        children: [
          (0, y.jsx)(`div`, {
            "aria-hidden": !0,
            className: `absolute inset-x-6 top-4 h-full rounded-3xl opacity-40 blur-2xl`,
            style: { backgroundColor: l.color },
          }),
          (0, y.jsx)(ve, {
            src: c.artwork,
            alt: `${c.title} — ${c.artist}`,
            className: `relative aspect-square w-full rounded-3xl object-cover shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)]`,
          }),
        ],
      }),
      (0, y.jsx)(`h2`, {
        className: `mt-5 text-center font-display text-2xl font-black leading-tight text-white`,
        children: c.title,
      }),
      (0, y.jsxs)(`p`, {
        className: `mt-1 text-center text-sm text-white/55`,
        children: [c.artist, c.year ? ` · ${c.year}` : ``],
      }),
      a &&
        e.matchType &&
        e.matchType !== `exact` &&
        (0, y.jsx)(`span`, {
          className: `mt-3 rounded-full bg-[#1DB954]/12 px-3 py-1 text-[11px] font-bold text-[#1ED760]`,
          children: e.matchType,
        }),
      a
        ? (0, y.jsxs)(`div`, {
            className: `mt-5 w-full max-w-sm space-y-2 rounded-2xl border border-white/8 bg-[#141414] p-3.5`,
            children: [
              (0, y.jsx)(b, {
                label: `בונוס מהירות`,
                value: `+${s.speedPoints}`,
              }),
              (0, y.jsx)(b, {
                label: `בונוס זיהוי (עד 5)`,
                value: `+${s.knowledgePoints}`,
              }),
              s.penalty > 0 &&
                (0, y.jsx)(b, {
                  label: `קנס על ניחושים שגויים`,
                  value: `-${s.penalty}`,
                  danger: !0,
                }),
              (0, y.jsx)(`div`, { className: `my-1 h-px bg-white/8` }),
              (0, y.jsx)(b, {
                label: `זמן זיהוי · ${_(s.seconds * 1e3)}`,
                value: `${s.total} נק׳`,
                strong: !0,
              }),
            ],
          })
        : (0, y.jsx)(`div`, {
            className: `mt-5 w-full max-w-sm rounded-2xl border border-white/8 bg-[#141414] p-3.5 text-center text-sm text-white/50`,
            children:
              o === `artist`
                ? `זיהית את הזמר אבל לא את השיר — ${s.total} נקודות בלבד.`
                : o === `skip`
                  ? s.total === 0
                    ? "הניקוד נשאר על אפס."
                    : s.total === -1
                      ? "ירדה נקודה אחת."
                      : `ירדו ${-s.total} נקודות על הדילוג.`
                  : `הזמן נגמר. שינוי בניקוד: ${s.total} נק׳.`,
          }),
      e.rankProgress,
      (0, y.jsxs)(`button`, {
        type: `button`,
        onClick: n,
        "aria-label": "מועדפים",
        disabled: party,
        style: { display: party ? "none" : undefined },
        className: p(
          `mt-5 flex h-11 w-full max-w-sm items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-all duration-300 active:scale-[0.98]`,
          t
            ? `border-[#E91429]/50 bg-[#E91429]/15 text-[#ff5c6c]`
            : `border-white/10 bg-white/[0.04] text-white/55 hover:border-white/25 hover:text-white`,
        ),
        children: [
          (0, y.jsx)(_e, {
            className: `h-4 w-4`,
            fill: t ? `currentColor` : `none`,
          }),
          t ? `שמור במועדפים — להסרה` : `הוספה למועדפים`,
        ],
      }),
      (0, y.jsxs)(`button`, {
        type: `button`,
        onClick: i,
        className: `group mt-3 flex w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[#1DB954] px-6 py-3.5 font-heading text-base font-black text-black transition-all duration-300 hover:bg-[#1ED760] hover:shadow-[0_16px_40px_-16px_rgba(29,185,84,1)] active:scale-[0.985]`,
        children: [
          last ? `לתוצאות` : `לשיר הבא`,
          (0, y.jsx)(r, {
            className: `h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1`,
          }),
        ],
      }),
    ],
  });
}
function b({ label: e, value: t, strong: n, danger: r }) {
  return (0, y.jsxs)(`div`, {
    className: `flex items-center justify-between text-sm`,
    children: [
      (0, y.jsx)(`span`, {
        className: p(`text-white/45`, r && `text-[#ff8a95]`),
        children: e,
      }),
      (0, y.jsx)(`span`, {
        className: p(
          `tabular-nums font-bold`,
          r ? `text-[#ff8a95]` : n ? `text-[#1ED760]` : `text-white`,
        ),
        children: t,
      }),
    ],
  });
}
export { w as Timeline, D as Disc, G as colorFor, K as warning, De as Result };
