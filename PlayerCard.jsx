import React, { useState, useEffect } from "react";
import {
  Pencil,
  Check,
  Share2,
  Play,
  Timer,
  Target,
  Flame,
  Activity,
  Disc3,
  Heart,
  History,
  Users,
  ArrowLeft,
  Zap,
} from "lucide-react";
import { rank } from "./stats.mjs";
import "./player.css";
const fmt = (n) => n.toLocaleString("en-US");
const sec = (n) => (n == null ? "—" : (n / 1000).toFixed(1) + " שנ׳");
const faces = [
  "🎧",
  "🎤",
  "🎸",
  "🎹",
  "🥁",
  "🎷",
  "🦊",
  "🐼",
  "🐸",
  "🐱",
  "🦄",
  "🐙",
  "👑",
  "⚡",
  "🌙",
  "🎯",
  "🪩",
  "🔥",
];
export function PlayerCard({ profile: p, update, connected }) {
  const [edit, toggle] = useState(false),
    [name, type] = useState(p.name),
    [notice, say] = useState("");
  const s = p.stats,
    r = rank(p.totalScore),
    accuracy = s.rounds ? Math.round((100 * s.hits) / s.rounds) + "%" : "—";
  const items = [
    [Target, "אחוזי הצלחה", accuracy],
    [Timer, "ממוצע זיהוי", sec(s.hits ? s.totalMs / s.hits : null)],
    [Zap, "שיא מהירות", sec(s.fastest)],
    [Flame, "רצף שיא", s.best],
    [Activity, "רצף נוכחי", p.streak],
    [Disc3, "סיבובים", fmt(s.rounds)],
  ];
  async function share() {
    const text = [
      (p.name || "שחקן") + " · " + r.label + " ב־Tunify",
      fmt(p.totalScore) + " נק׳",
      s.rounds ? "דיוק " + accuracy : "",
      s.hits ? "שיא מהירות " + sec(s.fastest) : "",
      "מצליחים לעקוף אותי?",
    ]
      .filter(Boolean)
      .join(" · ");
    const url = "https://created-byai.github.io/tunify/";
    try {
      if (navigator.share)
        await navigator.share({ title: "Tunify", text, url });
      else {
        await navigator.clipboard.writeText(text + " " + url);
        say("ההישג הועתק לשיתוף");
      }
    } catch (e) {
      if (e.name !== "AbortError") say(text + " " + url);
    }
  }
  return (
    <section className="player">
      <div className="sleeve">
        <div className="record" aria-hidden="true" />
        <div className="identity">
          <button
            aria-label="בחר אווטאר"
            className="face"
            onClick={() => toggle(!edit)}
          >
            {p.avatar || "🎧"}
          </button>
          <div>
            <button
              className="rename"
              aria-label="עריכת הפרופיל"
              onClick={() => toggle(!edit)}
            >
              <bdi>{p.name || "הפרופיל שלי"}</bdi>
              <Pencil size={15} />
            </button>
            <strong>
              {r.emoji} {r.label}
            </strong>
          </div>
        </div>
        {edit && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) {
                update({ name: name.trim() });
                toggle(false);
              }
            }}
          >
            <input
              aria-label="שם השחקן"
              placeholder="איך קוראים לך?"
              value={name}
              required
              maxLength={24}
              onChange={(e) => type(e.target.value)}
            />
            <div className="faces">
              {faces.map((a) => (
                <button
                  type="button"
                  key={a}
                  aria-pressed={a === (p.avatar || "🎧")}
                  onClick={() => update({ avatar: a })}
                >
                  {a}
                </button>
              ))}
            </div>
            <button type="submit" className="save-name">
              <Check size={16} /> שמירת השם
            </button>
          </form>
        )}
        <div className="points">
          <b>{fmt(p.totalScore)}</b> ניקוד כולל
        </div>
        <div className="level-line">
          <span>
            {r.next
              ? "הדרגה הבאה · " + r.next.label
              : "הגעת לדרגה הגבוהה ביותר"}
          </span>
          <span>
            {r.next ? fmt(r.next.min - p.totalScore) + " נק׳ נותרו" : "👑"}
          </span>
        </div>
        <progress max="1" value={r.progress} aria-label="התקדמות בדרגה" />
      </div>
      <div className="metrics">
        {items.map(([Icon, title, value]) => (
          <div key={title}>
            <Icon size={18} />
            <b>{value}</b>
            <span>{title}</span>
          </div>
        ))}
      </div>
      <div className="library">
        <a href="./history/">
          <History size={17} />
          היסטוריה · {fmt(s.hits)} זוהו
        </a>
        <a href="./favorites/">
          <Heart size={17} />
          מועדפים · {p.favorites.length}
        </a>
      </div>
      <div className="actions">
        <a href="./">
          <Play size={16} fill="currentColor" />
          משחק חדש
        </a>
        <button onClick={share}>
          <Share2 size={16} />
          שתף את ההישג שלי
        </button>
      </div>
      {notice && <small role="status">{notice}</small>}
      <small>
        {connected ? "פרופיל Google" : "הפרופיל שמור במכשיר הזה"} ·{" "}
        <bdi>{p.deviceId.slice(0, 8)}</bdi>
      </small>
    </section>
  );
}
export function Community({ load }) {
  const [data, set] = useState(null);
  useEffect(() => {
    load()
      .then(set)
      .catch(() => set(false));
  }, []);
  return (
    <section className="community">
      <h2>
        <Users size={19} />
        כל השחקנים
      </h2>
      {!data ? (
        <small>
          {data === false
            ? "לא הצלחנו לטעון את הנתונים כרגע"
            : "טוענים נתונים…"}
        </small>
      ) : (
        <>
          <small>
            {fmt(data.total)} תוצאות בקהילה · התוצאה האחרונה לכל שחקן ושיר
          </small>
          {data.leaders.map((l, i) => (
            <div key={i}>
              {i + 1}. {l.name}
              <b>{fmt(l.points)} נק׳</b>
            </div>
          ))}
          {!data.leaders.length && (
            <small>עדיין לא פורסמו תוצאות בטבלת המובילים.</small>
          )}
          <article>
            {[
              ["השירים המוכרים", data.songs],
              ["האמנים המובילים", data.artists],
            ].map(([title, rows]) => (
              <section key={title}>
                <h3>{title}</h3>
                {rows.length ? (
                  rows.map((r, i) => (
                    <div key={i}>
                      <bdi>{r.title || r.artist}</bdi>
                      <b>{fmt(r.n)}</b>
                    </div>
                  ))
                ) : (
                  <small>עדיין אין זיהויים</small>
                )}
              </section>
            ))}
          </article>
          <a href="./social/">
            לטבלת המובילים <ArrowLeft size={15} />
          </a>
        </>
      )}
    </section>
  );
}
