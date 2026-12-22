import * as O from "react/jsx-runtime";
import * as D from "react";
import {
  ArrowLeft as r,
  Music as s,
  Trophy as c,
  Target as p,
  Timer as m,
  Zap as h,
  Sparkles as g,
  Users as _,
  Flame as v,
} from "lucide-react";
const i = ({ to, ...props }) => <a href={"#" + to} {...props} />;
const f = (...parts) => parts.filter(Boolean).join(" ");
const E = (score) =>
  score >= 6000
    ? { emoji: "🎼", label: "אוזן מוזיקלית" }
    : score >= 800
      ? { emoji: "🎵", label: "חובב מוזיקה" }
      : { emoji: "🎧", label: "מאזין מתחיל" };
const C = [
    { id: `all`, label: `הכל`, hint: `כל העשורים` },
    { id: "50s", label: "שנות ה-50", hint: "1950–1959" },
    { id: "60s", label: "שנות ה-60", hint: "1960–1969" },
    { id: `70s`, label: `שנות ה-70`, hint: `1970–1979` },
    { id: `80s`, label: `שנות ה-80`, hint: `1980–1989` },
    { id: `90s`, label: `שנות ה-90`, hint: `1990–1999` },
    { id: `00s`, label: `שנות ה-2000`, hint: `2000–2009` },
    { id: `10s`, label: `שנות ה-2010`, hint: `2010–2019` },
    { id: `20s`, label: `שנות ה-2020`, hint: `להיטים עכשוויים` },
  ],
  y = [
    { id: `mixed`, label: `מיקס אקראי`, emoji: `🎲` },
    { id: "mine", label: "הזמרים שלי", emoji: "💚" },
    { id: "eurovision", label: "שירי אירוויזיון", emoji: "🎙️" },
    { id: `pop`, label: `פופ`, emoji: `✨` },
    { id: `rock`, label: `רוק`, emoji: `🎸` },
    { id: `hiphop`, label: `היפ-הופ / ראפ`, emoji: `🎤` },
    { id: `israeli`, label: `ישראלי`, emoji: `🇮🇱` },
    { id: `mizrahi`, label: `מזרחי / ים-תיכוני`, emoji: `🪘` },
    { id: `datit`, label: `דתי / חסידי`, emoji: `✡️` },
    { id: `israeli_rock`, label: `רוק ישראלי`, emoji: `🎹` },
    { id: `electronic`, label: `אלקטרוני / דאנס`, emoji: `🎛️` },
    { id: "other", label: "סגנונות נוספים", emoji: "🎧" },
    { id: `rnb`, label: `R&B`, emoji: `💜` },
  ],
  x = [
    {
      id: `easy`,
      label: `קל`,
      subtitle: `חימום והנאה`,
      description: `יותר שירים שרוב השחקנים מכירים ומזהים.`,
      icon: `sparkles`,
    },
    {
      id: `medium`,
      label: `בינוני`,
      subtitle: `אתגר מאוזן`,
      description: `שילוב של קלאסיקות עם שירים קצת פחות חרושים מאותם סגנונות.`,
      icon: `target`,
    },
    {
      id: `hard`,
      label: `קשה`,
      subtitle: `מומחים בלבד`,
      description: `יותר שירים שמעט שחקנים מכירים.`,
      icon: `flame`,
    },
  ],
  S = (e) => C.find((t) => t.id === e)?.label ?? `הכל`,
  b = (e) => y.find((t) => t.id === e)?.label ?? `מיקס אקראי`,
  w = (e) => x.find((t) => t.id === e)?.label ?? `בינוני`;
function k({ title: e, hint: t, options: n, value: r, onChange: i }) {
  return (0, O.jsxs)(`section`, {
    children: [
      (0, O.jsxs)(`div`, {
        className: `mb-3 flex items-baseline justify-between gap-3`,
        children: [
          (0, O.jsx)(`h2`, {
            className: `font-heading text-sm font-bold tracking-wide text-white/85`,
            children: e,
          }),
          t &&
            (0, O.jsx)(`span`, {
              className: `text-[11px] font-medium text-white/35`,
              children: t,
            }),
        ],
      }),
      (0, O.jsx)(`div`, {
        className: `flex flex-wrap gap-2`,
        children: n.map((e) => {
          let t = r === e.id;
          return (0, O.jsxs)(
            `button`,
            {
              type: `button`,
              onClick: () => i(e.id),
              "aria-pressed": t,
              className: f(
                `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300 active:scale-95`,
                t
                  ? `border-transparent bg-[#1DB954] text-black shadow-[0_10px_28px_-12px_rgba(29,185,84,0.95)]`
                  : `border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25 hover:bg-white/[0.08] hover:text-white`,
              ),
              children: [
                e.emoji &&
                  (0, O.jsx)(`span`, {
                    className: `text-[15px] leading-none`,
                    children: e.emoji,
                  }),
                e.label,
              ],
            },
            e.id,
          );
        }),
      }),
    ],
  });
}
var A = { sparkles: g, target: p, flame: v };
function j({ value: e, onChange: t }) {
  return (0, O.jsxs)(`section`, {
    children: [
      (0, O.jsxs)(`div`, {
        className: `mb-3 flex items-baseline justify-between gap-3`,
        children: [
          (0, O.jsx)(`h2`, {
            className: `font-heading text-sm font-bold tracking-wide text-white/85`,
            children: `רמת קושי`,
          }),
          (0, O.jsx)(`span`, {
            className: `text-[11px] font-medium text-white/35`,
            children: `לפי היכרות השחקנים עם השירים`,
          }),
        ],
      }),
      (0, O.jsx)(`div`, {
        className: `grid gap-3 sm:grid-cols-3`,
        children: x.map((n) => {
          let r = A[n.icon],
            i = e === n.id;
          return (0, O.jsxs)(
            `button`,
            {
              type: `button`,
              onClick: () => t(n.id),
              "aria-pressed": i,
              className: f(
                `group relative overflow-hidden rounded-3xl border p-4 text-start transition-all duration-300 active:scale-[0.98]`,
                i
                  ? `border-[#1DB954]/70 bg-gradient-to-br from-[#1DB954]/18 via-[#123] to-[#181818] shadow-[0_20px_50px_-30px_rgba(29,185,84,0.9)]`
                  : `border-white/8 bg-[#141414] hover:border-white/20 hover:bg-[#181818]`,
              ),
              children: [
                (0, O.jsxs)(`div`, {
                  className: `flex items-center justify-between`,
                  children: [
                    (0, O.jsx)(`span`, {
                      className: f(
                        `grid h-9 w-9 place-items-center rounded-full transition-colors`,
                        i
                          ? `bg-[#1DB954] text-black`
                          : `bg-white/[0.06] text-white/60 group-hover:text-white`,
                      ),
                      children: (0, O.jsx)(r, {
                        className: `h-4 w-4`,
                        strokeWidth: 2.2,
                      }),
                    }),
                    (0, O.jsx)(`span`, {
                      className: f(
                        `text-[11px] font-bold uppercase tracking-wider`,
                        i ? `text-[#1ED760]` : `text-white/30`,
                      ),
                      children: n.subtitle,
                    }),
                  ],
                }),
                (0, O.jsx)(`p`, {
                  className: `mt-3 font-heading text-base font-bold text-white`,
                  children: n.label,
                }),
                (0, O.jsx)(`p`, {
                  className: `mt-1 text-[13px] leading-relaxed text-white/50`,
                  children: n.description,
                }),
              ],
            },
            n.id,
          );
        }),
      }),
    ],
  });
}
function M({ profile: v, settings, start, change }) {
  let [e, t] = (0, D.useState)(settings),
    n = true;
  let x = (e) => (n) => (t((t) => ({ ...t, [e]: n })), change(e, n)),
    A = () => {
      start(e);
    },
    M = v ? E(v.totalScore) : null;
  return (0, O.jsxs)(`div`, {
    className: `relative overflow-hidden`,
    children: [
      (0, O.jsx)(`div`, {
        "aria-hidden": !0,
        className: `pointer-events-none absolute -top-52 start-1/2 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-[#1DB954]/16 blur-[130px]`,
      }),
      (0, O.jsx)(`div`, {
        "aria-hidden": !0,
        className: `pointer-events-none absolute -bottom-40 end-0 h-[380px] w-[380px] rounded-full bg-[#1ED760]/8 blur-[120px]`,
      }),
      (0, O.jsxs)(`div`, {
        className: `relative mx-auto w-full max-w-5xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14`,
        children: [
          (0, O.jsxs)(`section`, {
            className: `animate-rise text-center`,
            children: [
              (0, O.jsxs)(`span`, {
                className: `inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-[11px] font-semibold tracking-wide text-white/60`,
                children: [
                  (0, O.jsx)(s, { className: `h-3.5 w-3.5 text-[#1ED760]` }),
                  `30 שניות. שיר אחד. מי מזהה ראשון?`,
                ],
              }),
              (0, O.jsxs)(`h1`, {
                className: `mx-auto mt-5 max-w-2xl font-display text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-6xl`,
                children: [
                  `כמה טוב `,
                  (0, O.jsx)(`span`, {
                    className: `text-gradient`,
                    children: `אתה מכיר`,
                  }),
                  ` מוזיקה?`,
                ],
              }),
              (0, O.jsx)(`p`, {
                className: `mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/55 sm:text-lg`,
                children: `המשחק המושלם לערב עם חברים: בחרו תקופה וסגנון, השמיעו דגימה אמיתית של 30 שניות ותפסו את השיר לפני שהזמן נגמר. השירים לא חוזרים עד שמסיימים את המאגר שנבחר.`,
              }),
              M &&
                (0, O.jsxs)(`div`, {
                  className: `mx-auto mt-5 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-white/10 bg-[#141414] px-4 py-2 text-xs text-white/55`,
                  children: [
                    (0, O.jsxs)(`span`, {
                      className: `flex items-center gap-1.5 font-semibold text-white/85`,
                      children: [
                        (0, O.jsx)(`span`, { children: M.emoji }),
                        M.label,
                      ],
                    }),
                    (0, O.jsxs)(`span`, {
                      className: `flex items-center gap-1.5`,
                      children: [
                        (0, O.jsx)(h, {
                          className: `h-3.5 w-3.5 text-[#1ED760]`,
                        }),
                        v.totalScore.toLocaleString(`en-US`),
                        ` נק׳`,
                      ],
                    }),
                    v.fastestMs != null &&
                      (0, O.jsxs)(`span`, {
                        className: `flex items-center gap-1.5`,
                        children: [
                          (0, O.jsx)(m, {
                            className: `h-3.5 w-3.5 text-[#1ED760]`,
                          }),
                          `שיא `,
                          (v.fastestMs / 1e3).toFixed(1),
                          ` שנ׳`,
                        ],
                      }),
                  ],
                }),
            ],
          }),
          (0, O.jsxs)(`div`, {
            className: `mt-9 space-y-7 rounded-[2rem] border border-white/6 bg-[#101010]/80 p-5 shadow-[0_40px_120px_-60px_rgba(0,0,0,1)] sm:p-7`,
            children: [
              (0, O.jsx)(k, {
                title: `תקופת זמן`,
                hint: C.find((t) => t.id === e.decade)?.hint,
                options: C,
                value: e.decade,
                onChange: x(`decade`),
              }),
              (0, O.jsx)(k, {
                title: `סגנון מוזיקלי`,
                hint: `אפשר להחליף בכל רגע`,
                options: y,
                value: e.genre,
                onChange: x(`genre`),
              }),
              (0, O.jsx)(j, { value: e.difficulty, onChange: x(`difficulty`) }),
            ],
          }),
          (0, O.jsxs)(`div`, {
            className: `sticky bottom-4 z-20 mt-6`,
            children: [
              (0, O.jsx)(`div`, {
                className: `glass rounded-full border border-white/10 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)]`,
                children: (0, O.jsxs)(`button`, {
                  type: `button`,
                  onClick: A,
                  disabled: !n,
                  className: `group flex w-full items-center justify-center gap-2 rounded-full bg-[#1DB954] px-6 py-3.5 font-heading text-base font-black text-black transition-all duration-300 hover:bg-[#1ED760] hover:shadow-[0_16px_40px_-16px_rgba(29,185,84,1)] active:scale-[0.985] disabled:opacity-60`,
                  children: [
                    (0, O.jsx)(g, { className: `h-5 w-5`, strokeWidth: 2.4 }),
                    `מתחילים לשחק`,
                    (0, O.jsx)(r, {
                      className: `h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1`,
                    }),
                  ],
                }),
              }),
              (0, O.jsxs)(`p`, {
                className: `mt-2 text-center text-[11px] text-white/35`,
                children: [
                  S(e.decade),
                  ` · `,
                  b(e.genre),
                  ` · רמת`,
                  ` `,
                  w(e.difficulty),
                ],
              }),
            ],
          }),
          (0, O.jsxs)(i, {
            to: `/party`,
            className: `mt-4 flex items-center gap-3 rounded-3xl border border-white/10 bg-[#141414] p-4 transition-all hover:border-[#1DB954]/50 hover:bg-[#161616]`,
            children: [
              (0, O.jsx)(`span`, {
                className: `grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1DB954]/12 text-[#1ED760]`,
                children: (0, O.jsx)(_, { className: `h-5 w-5` }),
              }),
              (0, O.jsxs)(`span`, {
                className: `min-w-0 flex-1`,
                children: [
                  (0, O.jsx)(`span`, {
                    className: `block font-heading text-sm font-black text-white`,
                    children: `ערב עם חברים`,
                  }),
                  (0, O.jsx)(`span`, {
                    className: `block text-xs text-white/45`,
                    children: `תורות, ניקוד לכל שחקן וטבלת מנצחים בסוף`,
                  }),
                ],
              }),
              (0, O.jsx)(r, { className: `h-4 w-4 shrink-0 text-white/40` }),
            ],
          }),
          (0, O.jsxs)(i, {
            to: `/social`,
            className: `mt-2.5 flex items-center gap-3 rounded-3xl border border-white/10 bg-[#141414] p-4 transition-all hover:border-[#1DB954]/50 hover:bg-[#161616]`,
            children: [
              (0, O.jsx)(`span`, {
                className: `grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1DB954]/12 text-[#1ED760]`,
                children: (0, O.jsx)(c, { className: `h-5 w-5` }),
              }),
              (0, O.jsxs)(`span`, {
                className: `min-w-0 flex-1`,
                children: [
                  (0, O.jsx)(`span`, {
                    className: `block font-heading text-sm font-black text-white`,
                    children: `חברתי`,
                  }),
                  (0, O.jsx)(`span`, {
                    className: `block text-xs text-white/45`,
                    children: `טבלת המובילים של השחקנים`,
                  }),
                ],
              }),
              (0, O.jsx)(r, { className: `h-4 w-4 shrink-0 text-white/40` }),
            ],
          }),
        ],
      }),
    ],
  });
}
export { M as component };
export { b as category, S as period, w as level };
