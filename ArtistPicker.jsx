import React, { useState, useEffect } from "react";
import { Plus, Check, X } from "lucide-react";
import { addArtist, sameArtist, searchArtists } from "./artists.mjs";
export function ArtistPicker({ artists, onChange, onPlay }) {
  const [term, type] = useState(""),
    [results, set] = useState([]),
    [status, say] = useState("");
  useEffect(() => {
    const query = term.trim();
    set([]);
    if (query.length < 2) {
      say("");
      return;
    }
    let active = true;
    say("מחפשים ב־Apple Music…");
    const timer = setTimeout(async () => {
      try {
        const rows = await searchArtists(query);
        if (active) {
          set(rows);
          say(rows.length ? "" : "לא מצאנו התאמה. נסו כתיב אחר או שם באנגלית.");
        }
      } catch {
        if (active) say("החיפוש לא זמין כרגע. נסו שוב בעוד רגע.");
      }
    }, 450);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term]);
  return (
    <section className="artists">
      <h2>
        הזמרים שלי <span>{artists.length}</span>
      </h2>
      <div className="chips">
        {artists.map((a) => (
          <button
            type="button"
            key={a.id || a.name}
            aria-label={"הסרת " + a.name}
            onClick={() => onChange(artists.filter((b) => b !== a))}
          >
            <bdi>{a.name}</bdi>
            <X size={15} />
          </button>
        ))}
      </div>
      <input
        type="search"
        value={term}
        placeholder="חיפוש זמרים ולהקות בעברית או באנגלית"
        aria-label="חיפוש זמרים"
        onChange={(e) => type(e.target.value)}
        maxLength={80}
      />
      <small aria-live="polite">
        {status ||
          (!results.length
            ? "סימון שיר בלב מוסיף גם את האמן. אפשר להסיר אמן בלי למחוק שירים."
            : "")}
      </small>
      <div className="artist-results">
        {results.map((a) => {
          const chosen = artists.some((b) => sameArtist(a, b));
          return (
            <button
              type="button"
              key={a.id}
              aria-pressed={chosen}
              onClick={() =>
                onChange(
                  chosen
                    ? artists.filter((b) => !sameArtist(a, b))
                    : addArtist(artists, a),
                )
              }
            >
              <span>
                <bdi>{a.name}</bdi>
                <small>{a.style}</small>
              </span>
              {chosen ? <Check size={18} /> : <Plus size={18} />}
            </button>
          );
        })}
      </div>
      {!!artists.length && (
        <button className="cta" onClick={onPlay}>
          משחק עם הזמרים שלי
        </button>
      )}
    </section>
  );
}
