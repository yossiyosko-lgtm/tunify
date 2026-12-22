import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Disc3, Zap, Heart, Play, ArrowLeft } from "lucide-react";
import { component as Home } from "./Home";
import { draw, score, shuffle } from "./engine.mjs";

import "./ui.css";
const env = import.meta.env;
const db = !!env.VITE_SUPABASE_URL;
let client;
const connect = async () =>
  (client ??= (await import("@supabase/supabase-js")).createClient(
    env.VITE_SUPABASE_URL,
    env.VITE_SUPABASE_ANON_KEY,
  ));
const read = (k, d) => JSON.parse(localStorage.getItem(k) ?? "null") ?? d;
function save(k, v) {
  localStorage.setItem(k, JSON.stringify(v));
  return v;
}
const go = (p) => (location.hash = "/" + p);
const route = () => location.hash.slice(2) || "";
let settings = read("settings", {
  genre: "mixed",
  decade: "all",
  difficulty: "medium",
});
let profile = read("player", {
  name: "",
  totalScore: 0,
  history: [],
  favorites: [],
  streak: 0,
});
async function loadSongs() {
  if (window.DecompressionStream) {
    try {
      const r = await fetch("./catalog.bin");
      return await new Response(
        r.body.pipeThrough(new DecompressionStream("gzip")),
      ).json();
    } catch {}
  }
  return (await fetch("./songs.json")).json();
}
const catalog = loadSongs().catch(() => null);
const audio = new Audio();
let players = [];
const label = (s) => s.title + " · " + s.artist;
function App() {
  const [page, set] = useState(route()),
    [, refresh] = useState(0);
  const update = (data) => {
    profile = save("player", { ...profile, ...data });
    refresh((x) => x + 1);
  };
  useEffect(() => {
    window.onhashchange = () => {
      audio.pause();
      set(route());
      window.scrollTo(0, 0);
    };
  }, []);
  const start = () => {
    players = [];
    go(profile.name ? "play" : "name");
  };
  return (
    <>
      <header>
        <div>
          <a href="#/">
            <i>
              <Disc3 size={21} />
            </i>
            tunify
          </a>
          <nav>
            <a href="#/">משחק חדש</a>
            <a href="#/party">ערב עם חברים</a>
            <a href="#/social">חברתי</a>
          </nav>
          <a href="#/profile">
            <Zap color="#1ed760" size={16} />
            {profile.totalScore} · {profile.name || "הפרופיל שלי"}
          </a>
        </div>
      </header>
      {!page ? (
        <Home
          settings={settings}
          profile={profile.name ? profile : null}
          start={start}
          change={(k, v) =>
            (settings = save("settings", { ...settings, [k]: v }))
          }
        />
      ) : (
        <main className="panel">
          {page === "play" ? (
            <Game update={update} />
          ) : page === "party" || page === "name" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const names = new FormData(e.target)
                  .get("names")
                  .split(",")
                  .map((n) => n.trim())
                  .filter(Boolean);
                if (page === "party") {
                  if (new Set(names).size !== names.length || names.length < 2)
                    return alert("הזינו לפחות שני שמות שונים");
                  players = names.map((name) => ({
                    name,
                    totalScore: 0,
                    streak: 0,
                  }));
                } else {
                  if (!names[0]) return;
                  players = [];
                  update({ name: names[0] });
                }
                go("play");
              }}
            >
              <h1>{page === "party" ? "ערב עם חברים" : "איך קוראים לך?"}</h1>
              <p>
                {page === "party"
                  ? "שמות השחקנים מופרדים בפסיקים • 3 תורות לכל שחקן • לפי הבחירות במסך הבית"
                  : "השם וההישגים יישמרו במכשיר הזה"}
              </p>
              <input
                name="names"
                required
                maxLength={page === "party" ? 100 : 24}
                placeholder={page === "party" ? "נועה, עומר, יעל" : "השם שלך"}
              />
              <button className="cta">מתחילים לשחק</button>
            </form>
          ) : page === "social" ? (
            <Board />
          ) : (
            <Profile update={update} page={page} />
          )}
          <a className="back" href="#/">
            חזרה לבחירת משחק <ArrowLeft size={16} />
          </a>
        </main>
      )}
    </>
  );
}
function Profile({ page, update }) {
  const h = profile.history,
    correct = h.filter((x) => x.outcome === "correct");
  return (
    <>
      <h1>{profile.name || "הפרופיל שלי"}</h1>
      <p>
        {profile.totalScore} נק׳ · {correct.length} זיהויים מתוך {h.length} ·
        רצף {profile.streak}
      </p>
      <div className="links">
        <a href="#/history">היסטוריה</a>
        <a href="#/favorites">♡ מועדפים</a>
        <a href="#/name">שינוי שם</a>
      </div>
      {db && profile.name && <Publish />}
      {(page === "favorites" ? profile.favorites : h).map((s, i) => (
        <div className="row" key={i}>
          <a href={s.link} target="_blank" rel="noreferrer">
            {label(s)}
          </a>
          {page === "favorites" ? (
            <button
              onClick={() =>
                update({
                  favorites: profile.favorites.filter((f) => f.id !== s.id),
                })
              }
            >
              הסרה
            </button>
          ) : (
            <b dir="ltr">{s.points}</b>
          )}
        </div>
      ))}
    </>
  );
}
function Publish() {
  const [open, show] = useState(false),
    [notice, say] = useState("");
  async function publish(e) {
    e.preventDefault();
    try {
      const api = await connect(),
        form = new FormData(e.currentTarget || e.target);
      const credentials = {
        email: form.get("email"),
        password: form.get("password"),
      };
      const signup = e.nativeEvent.submitter.value === "signup";
      const { data, error } = await (signup
        ? api.auth.signUp(credentials)
        : api.auth.signInWithPassword(credentials));
      if (error) throw error;
      if (!data.session)
        return say("אשרו את כתובת הדוא״ל בהודעה שקיבלתם ואז התחברו כאן.");
      const result = await api
        .from("tunify_scores")
        .upsert({
          player: data.user.id,
          name: profile.name,
          points: profile.totalScore,
        });
      await api.auth.signOut({ scope: "local" });
      if (result.error) throw result.error;
      go("social");
    } catch {
      say("הפרסום נכשל. בדקו את פרטי ההתחברות ואת החיבור לרשת.");
    }
  }
  return !open ? (
    <button className="cta" onClick={() => show(true)}>
      פרסום השם והניקוד בטבלה הציבורית
    </button>
  ) : (
    <form onSubmit={publish}>
      <input type="email" name="email" placeholder="דוא״ל" required />
      <input
        type="password"
        name="password"
        placeholder="סיסמה"
        minLength={8}
        required
      />
      <button className="cta">התחברות ופרסום</button>
      <button value="signup">הרשמה</button>
      <p>{notice}</p>
    </form>
  );
}
function Board() {
  const [rows, set] = useState(read("party", [])),
    [error, fail] = useState(false);
  useEffect(() => {
    if (db)
      connect()
        .then((api) =>
          api
            .from("tunify_scores")
            .select("name,points")
            .order("points", { ascending: false })
            .limit(50)
            .then(({ data, error }) => (error ? fail(true) : set(data))),
        )
        .catch(() => fail(true));
  }, []);
  return (
    <>
      <h1>טבלת מובילים</h1>
      <p>
        {error
          ? "טעינת הדירוג נכשלה"
          : db
            ? "דירוג קהילתי בדיווח עצמי"
            : "תוצאות ערב החברים האחרון במכשיר הזה"}
      </p>
      {!rows.length && "עדיין אין תוצאות"}
      {rows.map((r, i) => (
        <div className="row" key={i}>
          {i + 1}. {r.name}
          <b>{r.points ?? r.totalScore} נק׳</b>
        </div>
      ))}
    </>
  );
}
function Game({ update }) {
  const [round, setRound] = useState(null),
    [msg, message] = useState("מביאים לך שירים…"),
    [time, tick] = useState(0),
    [playing, play] = useState(false),
    [result, end] = useState(null),
    [wrong, miss] = useState([]),
    [number, count] = useState(1);
  const [query, search] = useState("");
  const prepared = useRef(null),
    [waiting, wait] = useState(false);
  const lock = useRef(false),
    started = useRef(false),
    attempts = useRef(new Set());
  const party = players.length > 0,
    p = party ? players[(number - 1) % players.length] : profile;
  const { genre, decade, difficulty } = settings,
    key = JSON.stringify(settings);
  async function next(n) {
    search("");
    wait(false);
    audio.pause();
    started.current = false;
    lock.current = false;
    attempts.current.clear();
    count(n);
    tick(0);
    play(false);
    miss([]);
    end(null);
    setRound(null);
    if (party && n > players.length * 3) {
      save(
        "party",
        [...players].sort((a, b) => b.totalScore - a.totalScore),
      );
      message("סיום");
      return;
    }
    try {
      const all = (await catalog) || (await loadSongs());
      const matches = all.filter(
        (s) =>
          (genre === "mixed" || s.genres.includes(genre)) &&
          (decade === "all" ||
            (Math.floor(s.year / 10) * 10) % 100 === parseInt(decade)),
      );
      const filtered = matches.filter((s) =>
        difficulty === "easy"
          ? s.rank < 12
          : difficulty === "hard"
            ? s.rank >= 20
            : true,
      );
      const pool = filtered.length ? filtered : matches;
      if (!pool.length)
        return message("אין שירים בשילוב הזה. נסו תקופה או סגנון אחרים.");
      const selection =
          prepared.current ?? draw(pool, read(key, []), read("last", null)),
        song = selection.song;
      const options = [song];
      for (const s of shuffle(matches).concat(shuffle(all))) {
        if (!options.some((o) => o.title === s.title || o.artist === s.artist))
          options.push(s);
        if (options.length === 4) break;
      }
      prepared.current = null;
      audio.preload = "auto";
      if (audio.src !== song.url || audio.error) audio.src = song.url;
      setRound({
        song,
        all,
        options: shuffle(options),
        selection,
        pool,
        size: pool.length,
      });
      message("");
    } catch {
      message("טעינת המאגר נכשלה. נסו לרענן את הדף.");
    }
  }
  useEffect(() => {
    next(1);
    return () => audio.pause();
  }, []);
  function finish(outcome) {
    if (lock.current || !round) return;
    lock.current = true;
    audio.pause();
    play(false);
    const ms = Math.round(audio.currentTime * 1000);
    if (ms >= 30000) outcome = "timeout";
    const points = score(
      outcome,
      ms,
      difficulty,
      attempts.current.size,
      p.streak,
      p.totalScore,
    );
    const data = {
      totalScore: p.totalScore + points,
      streak: outcome === "correct" ? p.streak + 1 : 0,
    };
    if (party) Object.assign(p, data);
    else
      update({
        ...data,
        history: [
          { ...round.song, outcome, points, ms },
          ...profile.history,
        ].slice(0, 500),
      });
    end({ points, outcome, ms });
    audio.onended = audio.onplaying = audio.onerror = audio.onwaiting = null;
    if (
      !navigator.connection?.saveData &&
      (!party || number < players.length * 3)
    ) {
      prepared.current = draw(round.pool, round.selection.seen, round.song);
      audio.src = prepared.current.song.url;
    }
  }
  useEffect(() => {
    if (!round) return;
    audio.onwaiting = () => wait(true);
    audio.onplaying = () => {
      wait(false);
      if (!started.current) {
        save(key, round.selection.seen);
        save("last", round.song);
        started.current = true;
      }
      play(true);
      message("");
    };
    audio.onended = () => finish("timeout");
    audio.onerror = () => message("הדגימה אינה זמינה");
    const id = setInterval(() => {
      if (started.current && !lock.current) {
        tick(audio.currentTime);
        if (audio.currentTime >= 30) finish("timeout");
      }
    }, 50);
    return () => {
      clearInterval(id);
      audio.onplaying = audio.onended = audio.onerror = audio.onwaiting = null;
    };
  }, [round]);
  if (!round)
    return msg === "סיום" ? (
      <>
        <h1>תוצאות הערב</h1>
        {read("party", []).map((r) => (
          <div className="row" key={r.name}>
            {r.name}
            <b>{r.totalScore}</b>
          </div>
        ))}
      </>
    ) : (
      <p>{msg}</p>
    );
  const { song, options } = round,
    fav = profile.favorites.some((s) => s.id === song.id);
  return (
    <>
      <div className="row">
        <b>
          סיבוב {number} · {p.name}
        </b>
        <b>{p.totalScore} נק׳</b>
      </div>
      {result ? (
        <>
          <img src={song.art} alt="" />
          <h1>
            {
              {
                correct: "זיהית נכון!",
                skip: "דילגת על השיר",
                timeout: "נגמר הזמן",
                artist: "אותו אמן, שיר אחר",
              }[result.outcome]
            }
          </h1>
          <a href={song.link} target="_blank" rel="noreferrer">
            {label(song)} ↗ Apple Music
          </a>
          <p>
            {(result.ms / 1000).toFixed(1)} שניות ·{" "}
            <b dir="ltr">
              {result.points > 0 ? "+" : ""}
              {result.points}
            </b>{" "}
            נק׳
          </p>
          {!party && (
            <button
              aria-label="מועדפים"
              onClick={() =>
                update({
                  favorites: fav
                    ? profile.favorites.filter((f) => f.id !== song.id)
                    : [song, ...profile.favorites],
                })
              }
            >
              <Heart fill={fav ? "#1ed760" : "none"} />
            </button>
          )}
          <button className="cta" onClick={() => next(number + 1)}>
            {party && number === players.length * 3 ? "לתוצאות" : "לשיר הבא"}
          </button>
        </>
      ) : (
        <>
          <p>
            {round.size} שירים במאגר · טעות מפחיתה 25 נק׳ · אמן נכון עם שיר אחר
            מסיים את הסיבוב עם 2 נק׳ · בתום הזמן יורדות עד 30 נק׳
          </p>
          <h1>{Math.ceil(30 - time)} שניות</h1>
          <progress max="30" value={time} />
          {waiting && !msg && (
            <p role="status">טוענים את הדגימה… השעון ממתין לניגון</p>
          )}
          {msg ? (
            <>
              <p>{msg}</p>
              <button className="cta" onClick={() => next(number)}>
                נסו דגימה אחרת
              </button>
            </>
          ) : !playing ? (
            <button
              className="cta"
              onClick={() => {
                wait(true);
                audio.play().catch(() => message("לא ניתן לנגן את הדגימה"));
              }}
            >
              <Play /> השמעת השיר
            </button>
          ) : (
            <p>איזה שיר מתנגן?</p>
          )}
          {playing && (
            <input
              placeholder="חיפוש שיר או אמן במאגר"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          {playing &&
            (query.trim()
              ? round.all
                  .filter((s) =>
                    label(s).toLowerCase().includes(query.trim().toLowerCase()),
                  )
                  .slice(0, 12)
              : options
            ).map((s) => (
              <button
                className="answer"
                key={s.id}
                disabled={wrong.includes(s.id)}
                onClick={() => {
                  if (s.id === song.id) return finish("correct");
                  if (s.artist === song.artist) return finish("artist");
                  attempts.current.add(s.id);
                  miss([...attempts.current]);
                }}
              >
                {label(s)}
              </button>
            ))}
          {playing && (
            <button className="back" onClick={() => finish("skip")}>
              אני לא מכיר את השיר הזה
            </button>
          )}
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
