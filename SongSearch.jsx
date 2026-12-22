import React, { useEffect, useMemo, useState, useRef } from "react";
import { Search, X } from "lucide-react";
import { findSongs, searchSongs, normalize } from "./artists.mjs";
export default function SongSearch({ all, wrong, guess, disabled }) {
  const [query, type] = useState(""),
    [data, set] = useState(null),
    [open, show] = useState(false),
    [index, focus] = useState(0);
  const field = useRef(),
    list = useRef();
  const term = query.trim();
  useEffect(() => {
    if (normalize(term).length < 2) return;
    let active = true;
    const timer = setTimeout(
      () =>
        searchSongs(term)
          .then((rows) => active && set({ term, rows }))
          .catch(() => active && set({ term, rows: [], error: true })),
      280,
    );
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [term]);
  const results = useMemo(
    () => findSongs(term, all, data?.term === term ? data.rows : []),
    [term, all, data],
  );
  function select(s) {
    if (!s || disabled || wrong.includes(s.id)) return;
    guess(s);
    type("");
    show(false);
    field.current?.focus();
  }
  function key(e) {
    if (e.key === "Escape") show(false);
    if (!open || !results.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      select(results[index]);
    }
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const next =
        (index + (e.key === "ArrowUp" ? -1 : 1) + results.length) %
        results.length;
      focus(next);
      list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    }
  }
  return (
    <div className="relative w-full">
      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#181818] px-4 py-3 transition-all duration-300 focus-within:border-[#1DB954]/70 focus-within:bg-[#1d1d1d]">
        <Search className="h-4 w-4 shrink-0 text-white/40" />
        <input
          ref={field}
          disabled={disabled}
          aria-label="חיפוש שיר או זמר"
          autoComplete="off"
          spellCheck={false}
          maxLength={90}
          onKeyDown={key}
          onFocus={() => {
            show(true);
            field.current?.scrollIntoView({
              block: "nearest",
              behavior: "instant",
            });
          }}
          onBlur={() => setTimeout(() => show(false), 180)}
          className="w-full bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
          placeholder="חפשו שם שיר או אמן…"
          value={query}
          onChange={(e) => {
            type(e.target.value);
            focus(0);
            show(true);
          }}
        />
        {query && (
          <button
            aria-label="נקה חיפוש"
            onClick={() => {
              type("");
              field.current.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      {open && !disabled && results.length > 0 && (
        <div className="relative z-30 mt-2 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#181818]/98 shadow-[0_30px_80px_-30px_rgba(0,0,0,1)] backdrop-blur-xl">
          <ul
            key={term}
            ref={list}
            className="max-h-72 overflow-y-auto py-1"
            style={{
              maxHeight: "min(18rem,38dvh)",
              scrollbarGutter: "stable",
              overflowAnchor: "none",
            }}
          >
            {results.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={wrong.includes(s.id)}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => focus(i)}
                  onClick={() => select(s)}
                  className={
                    "song-option flex w-full items-center gap-3 px-3 py-2.5 text-start transition-colors " +
                    (i === index ? "bg-white/[0.07]" : "")
                  }
                >
                  <img
                    loading="lazy"
                    src={s.art}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-lg object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {s.title}
                    </span>
                    <span className="block truncate text-xs text-white/45">
                      {s.artist}
                    </span>
                  </span>
                  {wrong.includes(s.id) && (
                    <span className="text-xs text-[#ff5c6c]">ניסית</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {term && !results.length && (
        <p className="mt-2 text-center text-xs text-white/45">
          {normalize(term).length < 2
            ? "הקלידו עוד אות"
            : data?.term !== term
              ? "מחפשים…"
              : data.error
                ? "החיפוש ב־Apple לא זמין כרגע"
                : "לא נמצאו שירים. נסו כתיב אחר."}
        </p>
      )}
    </div>
  );
}
