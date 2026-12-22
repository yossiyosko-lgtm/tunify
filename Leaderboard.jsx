import { Share } from "./Share";
import React, { useEffect, useState } from "react";
import { Trophy, RefreshCw } from "lucide-react";
const fmt = (n) => n.toLocaleString("en-US");
export function Visibility({ profile, update, sync }) {
  const [text, say] = useState("");
  const mode = profile.boardMode || "alias";
  useEffect(() => {
    let live = true;
    if (!profile.stats.rounds) {
      say("הדירוג מתחיל אחרי הסיבוב האישי הראשון.");
      return;
    }
    say("מעדכנים…");
    sync(profile).then((id) => {
      if (live)
        say(
          !id
            ? "השינוי ממתין לחיבור. ההגדרה הקודמת עדיין עשויה להופיע בטבלה."
            : mode === "private"
              ? "הניקוד מוסתר מהטבלה הציבורית."
              : "בטבלה יופיעו הניקוד והשם " +
                (mode === "name" ? profile.name : "שחקן " + id) +
                ".",
        );
    });
    return () => {
      live = false;
    };
  }, [mode, profile.name, profile.stats.rounds]);
  return (
    <section className="visibility">
      <strong>הניקוד שלי בטבלה הציבורית</strong>
      <div>
        {[
          ["alias", "כינוי אוטומטי"],
          ["name", "השם שלי"],
          ["private", "הסתרה"],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            onClick={() => update({ boardMode: id })}
          >
            {label}
          </button>
        ))}
      </div>
      <small role="status">{text}</small>
    </section>
  );
}
export function Board({ profile, update, sync, rpc }) {
  const [data, set] = useState({ rows: [], loading: true }),
    [version, refresh] = useState(0);
  const joined = profile.stats.rounds > 0 && profile.boardMode !== "private";
  useEffect(() => {
    let live = true;
    async function load() {
      set((old) => ({ ...old, loading: true }));
      const id = await sync(profile);
      try {
        const rows = await rpc("tunify_board", { my_badge: id });
        if (live)
          set({ rows: rows || [], id, failed: !!profile.stats.rounds && !id });
      } catch {
        if (live) set({ rows: [], failed: true });
      }
    }
    function reload() {
      if (!document.hidden) load();
    }
    load();
    const timer = setInterval(reload, 30000);
    window.addEventListener("online", reload);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("online", reload);
    };
  }, [version, profile.boardMode, profile.stats.rounds, profile.totalScore]);
  return (
    <section className="score-board">
      <Trophy size={36} />
      <h1>טבלת מובילים</h1>
      <div className="own-score">
        <span>{profile.name} · הניקוד שלי</span>
        <b>{fmt(profile.totalScore)} נק׳</b>
      </div>
      {!data.loading && <Share board profile={profile} load={() => data} />}
      <p>ניקוד מצטבר במשחק אישי · עד 50 מובילים</p>
      {data.failed ? (
        <p role="alert">לא כל הנתונים הסתנכרנו. הניקוד שלך שמור בדפדפן.</p>
      ) : (
        !data.loading &&
        !data.rows.length && (
          <p>{joined ? "הטבלה מתעדכנת…" : "עדיין אין תוצאות ציבוריות."}</p>
        )
      )}
      {data.rows.map((r) => {
        const mine = data.id != null && r.badge === data.id;
        return (
          <div className={"rank-row" + (mine ? " me" : "")} key={r.place}>
            <span>{r.place}</span>
            <bdi>
              {r.name}
              {mine ? " · אני" : ""}
            </bdi>
            <b>{fmt(r.points)} נק׳</b>
          </div>
        );
      })}
      <button
        className="refresh"
        disabled={data.loading}
        onClick={() => refresh((n) => n + 1)}
      >
        <RefreshCw size={14} />
        {data.loading ? "טוענים…" : "רענון הדירוג"}
      </button>
      <Visibility {...{ profile, update, sync }} />
    </section>
  );
}
