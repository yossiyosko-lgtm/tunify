import { enableFeedback, resultTransition } from "./feedback.mjs";
import { identity } from "./supabase/functions/tunify-register/identity.mjs";
import { dayKey, signatures, unused, selectDaily } from "./daily.mjs";
import { genres, periods } from "./Home";
import { Board, Visibility } from "./Leaderboard";
import { scoreSync } from "./leaderboard.mjs";
import { Account, Welcome } from "./Account";
import { syncStore } from "./account.mjs";
import { PlayerCard, Community } from "./PlayerCard";
import { recover, countRound, rank } from "./stats.mjs";
import { Disc, Timeline, colorFor, warning, Result } from "./Original";
import SongSearch from "./SongSearch";
import { ArtistPicker } from "./ArtistPicker";
import {
  addArtist,
  sameArtist,
  artistSongs,
  fromSong,
  euroSongs,
  resolveArtist,
  isMatch,
} from "./artists.mjs";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Disc3,
  Zap,
  Flame,
  SkipForward,
  Volume2,
  ArrowLeft,
} from "lucide-react";
import { component as Home, category, period, level } from "./Home";
import { draw, score } from "./engine.mjs";

import "./ui.css";
const env = import.meta.env;
const db = !!env.VITE_SUPABASE_URL;
const cloudKey = "tunify-google-session";
let cloud,
  cloudApi,
  refreshAccount = () => {};
const account = {
  status: "ready",
  async password(username, password, register) {
    const email = identity(username);
    if (!email)
      return "בחרו שם משתמש באורך 3–18 תווים בעברית, באנגלית, בספרות או בקו תחתון.";
    if (password.length < 8 || new TextEncoder().encode(password).length > 72)
      return "יש לבחור לפחות 8 תווים ועד 72 בתים לסיסמה.";
    const api = await authClient();
    if (register) {
      const response = await fetch(
        env.VITE_SUPABASE_URL + "/functions/v1/tunify-register",
        {
          method: "POST",
          headers: {
            apikey: env.VITE_SUPABASE_ANON_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ username, password }),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (response.status === 409)
        return "שם המשתמש תפוס. נסו להתחבר או בחרו שם אחר.";
      if (response.status === 429)
        return "יותר מדי ניסיונות. נסו שוב מאוחר יותר.";
      if (!response.ok) throw Error();
    }
    const { data, error } = await api.auth.signInWithPassword({
      email,
      password,
    });
    if (error)
      return register
        ? "החשבון נוצר. נסו להתחבר שוב."
        : error.status === 400
          ? "שם המשתמש או הסיסמה שגויים."
          : "לא הצלחנו להתחבר. נסו שוב מאוחר יותר.";
    if (register) {
      const store = syncStore(api, data.user.id, localStorage, () => {});
      await store.load({ ...profile, name: profile.name || username.trim() });
      await store.flush();
      if (!store.dirty()) localStorage.removeItem("player");
    }
    location.replace(root.href);
  },
  async logout() {
    await cloud?.flush();
    if (
      cloud?.dirty() &&
      !confirm(
        "יש שינויים שטרם סונכרנו. הם יישמרו בדפדפן עד הכניסה הבאה לחשבון. להתנתק?",
      )
    )
      return;
    const { error } = await cloudApi.auth.signOut({ scope: "local" });
    if (error) throw error;
    if (!cloud?.dirty())
      localStorage.removeItem("tunify:account:" + account.id);
    location.replace(root.href);
  },
  resolve(useLocal) {
    const chosen = cloud.resolve(useLocal);
    if (!useLocal && chosen) {
      profile = chosen;
      refreshAccount();
    }
  },
};
async function authClient() {
  return (cloudApi ??= (await import("@supabase/supabase-js")).createClient(
    env.VITE_SUPABASE_URL,
    env.VITE_SUPABASE_ANON_KEY,
    {
      auth: {
        storageKey: cloudKey,
        flowType: "pkce",
        detectSessionInUrl: false,
      },
    },
  ));
}
const read = (k, d) => JSON.parse(localStorage.getItem(k) ?? "null") ?? d;
function save(k, v) {
  localStorage.setItem(k, JSON.stringify(v));
  return v;
}
const root = new URL("./", document.baseURI);
const base =
  document.querySelector("base") ??
  document.head.appendChild(document.createElement("base"));
base.href = root.href;
const paths = [
  "profile",
  "name",
  "history",
  "favorites",
  "party",
  "social",
  "play",
];
const route = () => location.pathname.slice(root.pathname.length).split("/")[0];
const href = (p) => new URL(p ? p + "/" : "./", root).href;
function go(p) {
  history.pushState(null, "", href(p));
  window.dispatchEvent(new Event("popstate"));
}
if (location.hash.startsWith("#/")) {
  const legacy = location.hash.slice(2).split("/")[0];
  if (!legacy || paths.includes(legacy))
    history.replaceState(null, "", href(legacy));
}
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
if (!profile.stats) {
  profile.stats = recover(profile.history, profile.streak);
  profile.fastestMs = profile.stats.fastest;
  save("player", profile);
}
if (!profile.deviceId) {
  profile.deviceId = crypto.randomUUID();
  save("player", profile);
}
if (!profile.artists) {
  profile.artists = profile.favorites.reduce(
    (list, song) => addArtist(list, fromSong(song)),
    [],
  );
  save("player", profile);
}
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
const preload = new Audio();
preload.preload = "auto";
const extras = new Map();
let votes = read("votes", {});
const rpc = async (name, data) => {
  if (!db) return;
  const res = await fetch(env.VITE_SUPABASE_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: env.VITE_SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
    keepalive: name === "save_browser_score",
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw Error(res.status);
  if (
    [
      "discovery",
      "tunify_community",
      "tunify_board",
      "save_browser_score",
      "more_songs",
      "claim_daily_song",
    ].includes(name)
  )
    return res.json();
};
async function refreshSongs(started) {
  const { genre, decade } = settings;
  const era =
    decade === "all"
      ? 0
      : parseInt(decade) + (parseInt(decade) >= 50 ? 1900 : 2000);
  const data = await rpc("discovery", { style: genre, era, started });
  if (!data) return;
  votes = save("votes", data.votes);
  for (const s of data.songs) extras.set(s.id, s);
}
const pending = read("pendingVotes", {});
const sending = new Set();
async function sendVote(key) {
  if (sending.has(key)) return;
  sending.add(key);
  const payload = pending[key];
  try {
    const { apple, ...vote } = payload;
    await rpc(apple ? "apple_recognition" : "recognition", vote);
    if (pending[key] === payload) {
      delete pending[key];
      save("pendingVotes", pending);
    }
  } catch {
  } finally {
    sending.delete(key);
    if (pending[key] && pending[key] !== payload) sendVote(key);
  }
}
function flush() {
  Object.keys(pending).forEach(sendVote);
}
window.addEventListener("online", flush);
flush();
refreshSongs(false).catch(() => {});

const sync = scoreSync((payload) => rpc("save_browser_score", payload));
window.addEventListener("online", () => sync(profile));
let players = [];
const label = (s) => s.title + " · " + s.artist;
function App() {
  const [page, set] = useState(route()),
    [, refresh] = useState(0);
  refreshAccount = () => refresh((x) => x + 1);
  useEffect(() => {
    function onStorage({ key, newValue }) {
      if (cloud || key !== "player" || !newValue) return;
      const saved = JSON.parse(newValue);
      if (saved.boardKey === profile.boardKey) {
        profile = saved;
        refreshAccount();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    if (db && profile.boardKey) sync(profile);
  }, [
    profile.totalScore,
    profile.stats.rounds,
    profile.boardMode,
    profile.name,
    profile.boardKey,
  ]);
  useEffect(() => {
    let active = true;
    async function resolveSaved() {
      for (const artist of profile.artists.filter((a) => !a.id && a.track)) {
        const resolved = await resolveArtist(artist).catch(() => null);
        if (!active) return;
        if (resolved?.id && profile.artists.includes(artist)) {
          update({
            artists: addArtist(
              profile.artists.filter((a) => a !== artist),
              resolved,
            ),
          });
        }
      }
    }
    resolveSaved();
    return () => {
      active = false;
    };
  }, [page]);
  const update = (data) => {
    profile = { ...profile, ...data };
    if (cloud) cloud.save(profile);
    else save("player", profile);
    refresh((x) => x + 1);
  };
  useEffect(() => {
    function navigate(e) {
      const a = e.target.closest("a");
      if (
        !a ||
        a.target ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        e.metaKey ||
        e.button !== 0 ||
        !a.href.startsWith(root.href)
      )
        return;
      const page = a.href.slice(root.href.length).replace(/\/$/, "");
      if (!page || paths.includes(page)) {
        e.preventDefault();
        go(page);
      }
    }
    document.addEventListener("click", navigate);
    window.onpopstate = () => {
      audio.pause();
      if (route() === "name" && profile.name)
        history.replaceState(null, "", root.href);
      set(route());
      window.scrollTo(0, 0);
    };
    return () => {
      document.removeEventListener("click", navigate);
      window.onpopstate = null;
    };
  }, []);
  useEffect(() => {
    document.title =
      ({
        profile: "הפרופיל שלי",
        history: "היסטוריה",
        favorites: "מועדפים",
        party: "ערב עם חברים",
        social: "חברתי",
        name: "שם השחקן",
        play: "זיהוי שירים",
      }[page] || "טריוויה מוזיקלית") + " · Tunify";
  }, [page]);
  if (!profile.name)
    return (
      <Welcome
        account={account}
        choose={(name) => {
          update({ name });
          if (page === "name") {
            history.replaceState(null, "", root.href);
            set("");
          }
        }}
      />
    );
  const start = () => {
    enableFeedback();
    players = [];
    if (settings.genre === "mine" && !profile.artists.length)
      return go("profile");
    go(profile.name ? "play" : "name");
  };
  return (
    <>
      <header>
        <div>
          <a href={href("")}>
            <i>
              <Disc3 size={21} />
            </i>
            tunify
          </a>
          <nav>
            <a href={href("")}>משחק חדש</a>
            <a href={href("party")}>ערב עם חברים</a>
            <a href={href("social")}>חברתי</a>
          </nav>
          <a href={href("profile")}>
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
        <main
          className={
            page === "play"
              ? "arena mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-xl flex-col px-4 pb-8 pt-5"
              : page === "profile"
                ? "account"
                : "panel"
          }
        >
          {page === "play" ? (
            <Game update={update} />
          ) : page === "party" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const names = new FormData(e.target)
                  .get("names")
                  .split(",")
                  .map((n) => n.trim())
                  .filter(Boolean);
                if (new Set(names).size !== names.length || names.length < 2)
                  return alert("הזינו לפחות שני שמות שונים");
                players = names.map((name) => ({
                  name,
                  totalScore: 0,
                  streak: 0,
                }));
                go("play");
              }}
            >
              <h1>ערב עם חברים</h1>
              <p>
                שמות השחקנים מופרדים בפסיקים • 3 תורות לכל שחקן • לפי הבחירות
                במסך הבית
              </p>
              <input
                name="names"
                required
                maxLength={100}
                placeholder="נועה, עומר, יעל"
              />
              <button className="cta">מתחילים לשחק</button>
            </form>
          ) : page === "social" ? (
            <Board profile={profile} update={update} sync={sync} rpc={rpc} />
          ) : (
            <Profile update={update} page={page} />
          )}
          <a className="back" href={href("")}>
            חזרה לבחירת משחק <ArrowLeft size={16} />
          </a>
        </main>
      )}
    </>
  );
}
async function community() {
  await sync(profile);
  const [data, local, euro] = await Promise.all([
    rpc("tunify_community", {}),
    catalog,
    euroSongs().catch(() => []),
  ]);
  const byId = new Map(
    [...(local || []), ...euro, ...profile.history].map((s) => [s.id, s]),
  );
  data.songs = data.songs
    .map((s) => ({ ...s, title: s.title || byId.get(s.track)?.title }))
    .filter((s) => s.title)
    .slice(0, 5);
  return data;
}
function Profile({ page, update }) {
  if (page === "profile")
    return (
      <>
        <PlayerCard
          profile={profile}
          update={update}
          connected={!!account.id}
          loadBoard={async () => {
            try {
              const id = await sync(profile);
              return {
                id,
                rows: await rpc("tunify_board", { my_badge: id }),
                failed: !!profile.stats.rounds && !id,
              };
            } catch {
              return { failed: true };
            }
          }}
        />
        <Account account={account} />
        <ArtistPicker
          artists={profile.artists}
          onChange={(artists) => update({ artists })}
          onPlay={() => {
            settings = save("settings", { ...settings, genre: "mine" });
            players = [];
            go(profile.name ? "play" : "name");
          }}
        />
        {db && <Visibility profile={profile} update={update} sync={sync} />}
        {db && <Community key={profile.boardMode} load={community} />}
      </>
    );
  const h = profile.history;
  return (
    <>
      <h1>{page === "favorites" ? "מועדפים" : "היסטוריה"}</h1>
      <p>
        {profile.totalScore} נק׳ · {profile.stats.hits} זיהויים מתוך{" "}
        {profile.stats.rounds} · רצף {profile.streak}
      </p>
      <div className="links">
        <a href={href("history")}>היסטוריה</a>
        <a href={href("favorites")}>♡ מועדפים</a>
        <a href={href("profile")}>הפרופיל שלי</a>
      </div>
      {page === "favorites" && !profile.favorites.length && (
        <p>עדיין אין שירים שמורים. לחצו על הלב בסוף סיבוב כדי לשמור שיר.</p>
      )}
      {page === "history" && !h.length && (
        <p>כאן יופיעו תוצאות הסיבובים שלכם.</p>
      )}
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
function RankProgress({ score, points }) {
  const r = rank(score),
    promoted = score - points < r.min;
  return (
    <div
      className={"rank-progress" + (promoted ? " promoted" : "")}
      role="status"
    >
      <strong>
        {r.emoji} {promoted ? "עלית לדרגה " + r.level + "!" : "דרגה " + r.level}{" "}
        · {r.label}
      </strong>
      <progress value={r.progress} max={1} aria-label="התקדמות בדרגה" />
      <span>
        עוד {(r.next.min - score).toLocaleString("en-US")} נק׳ לדרגת{" "}
        {r.next.label}
      </span>
    </div>
  );
}
function Game({ update }) {
  const special = useRef(null);
  const [round, setRound] = useState(null),
    [msg, message] = useState("מביאים לך שירים…"),
    [time, tick] = useState(0),
    [playing, play] = useState(false),
    [result, end] = useState(null),
    [wrong, miss] = useState([]),
    [number, count] = useState(1);
  function recognize(familiar) {
    const deviceKey = "voter:" + (party ? p.name : profile.deviceId);
    const device =
      read(deviceKey, null) ??
      save(deviceKey, read("voter:" + p.name, null) ?? crypto.randomUUID());
    const id = round.song.id;
    const key = device + ":" + id;
    pending[key] = {
      track_id: id,
      device,
      familiar,
      apple: genre === "mine" || genre === "eurovision",
    };
    save("pendingVotes", pending);

    sendVote(key);
  }
  const transition = useRef(null);
  function stopTransition() {
    transition.current?.();
    transition.current = null;
  }
  const prepared = useRef(null),
    [waiting, wait] = useState(false);
  const lock = useRef(false),
    started = useRef(false),
    attempts = useRef(new Set());
  const party = players.length > 0,
    p = party ? players[(number - 1) % players.length] : profile;
  const { genre, decade, difficulty } = settings;
  const ledger = "tunify:daily:" + profile.deviceId;
  function seen(day = dayKey()) {
    const state = read(ledger, null);
    return state?.day === day ? state.keys : [];
  }
  const [exhausted, empty] = useState(false);
  const [failed, fail] = useState(false);
  const requestId = useRef(0);
  const [blocked, setBlocked] = useState(false);
  async function next(n) {
    stopTransition();
    const { genre, decade, difficulty } = settings;
    empty(false);
    fail(false);
    message("מכינים את השיר הבא…");
    const request = ++requestId.current;
    setBlocked(false);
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
      const fetching =
        n === 1 || n % 5 === 0 ? refreshSongs(n === 1).catch(() => {}) : null;
      const local = (await catalog) || (await loadSongs());
      const combine = () =>
        Array.from(
          new Map(
            [...extras.values(), ...local].map((s) => [
              s.artist.toLowerCase() +
                "|" +
                s.title.toLowerCase().split(" (")[0],
              s,
            ]),
          ).values(),
        );
      const match = (s) =>
        (genre === "mixed" || s.genres.includes(genre)) &&
        (decade === "all" ||
          (Math.floor(s.year / 10) * 10) % 100 === parseInt(decade));
      if (
        fetching &&
        !["mine", "eurovision"].includes(genre) &&
        !local.some(match)
      )
        await fetching;
      let all = combine(),
        matches = all.filter(match);
      const personal = genre === "mine",
        specialMode = personal || genre === "eurovision";
      if (specialMode) {
        if (personal && !profile.artists.length)
          return message("עדיין לא בחרתם זמרים. אפשר להוסיף אותם בפרופיל.");
        if (!special.current) {
          message(
            personal
              ? "טוענים שירים של הזמרים שלך…"
              : "טוענים שירי אירוויזיון…",
          );
          if (personal) {
            const saved = [...profile.favorites, ...all].filter((s) =>
              profile.artists.some((a) => sameArtist(a, fromSong(s))),
            );
            const online = await artistSongs(profile.artists);
            special.current = Array.from(
              new Map([...saved, ...online].map((s) => [s.id, s])).values(),
            ).map((s) => ({ ...s, genres: ["mine"] }));
          } else special.current = await euroSongs();
        }
        all = special.current;
        matches = all.filter(match);
      }
      if (request !== requestId.current) return;
      const active = () => request === requestId.current;
      const queued = prepared.current;
      prepared.current = null;
      const selection = await selectDaily({
        pool: matches,
        prepared: queued,
        last: read("last", null),
        difficulty,
        votes,
        readSeen: seen,
        active,
        claim: async (song) => {
          const identities = signatures(song);
          audio.preload = "auto";
          if (audio.src !== song.url || audio.error) audio.src = song.url;
          else if (audio.currentTime) audio.currentTime = 0;
          const check = db
            ? await rpc("claim_daily_song", {
                player_key: profile.deviceId,
                song_id: song.id,
                identities,
              })
            : { day: dayKey(), accepted: true };
          save(ledger, {
            day: check.day,
            keys: [
              ...new Set([
                ...seen(check.day),
                ...identities,
                ...(check.seen || []),
              ]),
            ],
          });
          return check.accepted;
        },
        refill:
          genre === "eurovision"
            ? null
            : async (current) => {
                message("מחפשים שירים נוספים בנושא הזה…");
                if (personal) {
                  const extra = (await artistSongs(profile.artists, 100)).map(
                    (s) => ({ ...s, genres: ["mine"] }),
                  );
                  special.current = Array.from(
                    new Map(
                      [...special.current, ...extra].map((s) => [s.id, s]),
                    ).values(),
                  );
                  return extra.filter(match);
                }
                if (fetching) await fetching;
                const fresh = unused(combine().filter(match), seen());
                if (fresh.length || !db) return fresh;
                const era =
                  decade === "all"
                    ? 0
                    : parseInt(decade) + (parseInt(decade) >= 50 ? 1900 : 2000);
                const exclude_ids = [
                  ...new Set([
                    ...current.map((s) => s.id),
                    ...seen()
                      .filter((k) => k.startsWith("track:"))
                      .map((k) => Number(k.slice(6))),
                  ]),
                ];
                const extra = await rpc("more_songs", {
                  style: genre,
                  era,
                  exclude_ids,
                });
                extra.forEach((s) => extras.set(s.id, s));
                return extra.filter(match);
              },
      });
      if (!active()) return;
      if (!selection) {
        empty(true);
        return message(
          matches.length
            ? "נגמרו השירים להיום בנושא הזה"
            : "אין שירים בשילוב הזה",
        );
      }
      setRound({
        ...selection,
        all: [...combine(), ...all, ...selection.pool],
      });
      message("");
    } catch {
      if (request !== requestId.current) return;
      fail(true);
      message("לא הצלחנו לבדוק אילו שירים זמינים. בדקו את החיבור ונסו שוב.");
    }
  }
  useEffect(() => {
    next(1);
    return () => {
      ++requestId.current;
      stopTransition();
      audio.pause();
    };
  }, []);
  function finish(outcome) {
    if (lock.current || !round) return;
    lock.current = true;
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
    const knowledgePoints = Math.min(5, 3 + p.streak),
      speedPoints =
        score("correct", ms, difficulty, 0, p.streak, p.totalScore) -
        knowledgePoints;
    const data = {
      totalScore: p.totalScore + points,
      streak: outcome === "correct" ? p.streak + 1 : 0,
    };
    if (!party) {
      data.stats = countRound(profile.stats, outcome, ms, data.streak);
      data.fastestMs = data.stats.fastest;
    }
    if (party) Object.assign(p, data);
    else
      update({
        ...data,
        history: [
          { ...round.song, outcome, points, ms, playedAt: Date.now() },
          ...profile.history,
        ].slice(0, 500),
      });
    recognize(outcome === "correct");
    end({
      points,
      outcome,
      ms,
      knowledgePoints,
      speedPoints,
      penalty: attempts.current.size * 25,
    });
    window.scrollTo(0, 0);
    audio.onwaiting = audio.onerror = null;
    audio.onended = () => play(false);
    audio.onplaying = () => play(true);
    play(!audio.paused && !audio.ended);
    if (
      !navigator.connection?.saveData &&
      (!party || number < players.length * 3)
    ) {
      prepared.current = draw(
        unused(round.pool, seen()),
        [],
        round.song,
        difficulty,
        votes,
      )?.song;
      if (prepared.current) preload.src = prepared.current.url;
    }
  }
  function playSample() {
    enableFeedback();
    const request = requestId.current;
    wait(true);
    setBlocked(false);
    audio.play().catch((error) => {
      if (
        request !== requestId.current ||
        lock.current ||
        error.name === "AbortError"
      )
        return;
      wait(false);
      if (error.name === "NotAllowedError") setBlocked(true);
      else message("לא ניתן לנגן את הדגימה");
    });
  }
  useLayoutEffect(() => {
    if (!round) return;
    audio.onwaiting = () => wait(true);
    audio.onplaying = () => {
      wait(false);
      if (!started.current) {
        save("last", round.song);
        started.current = true;
      }
      play(true);
      message("");
    };
    audio.onended = () => finish("timeout");
    audio.onerror = () => message("הדגימה אינה זמינה");
    playSample();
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
  useLayoutEffect(() => {
    if (!result) return;
    transition.current = resultTransition(audio, result.outcome);
    return stopTransition;
  }, [result]);
  if (!round)
    return exhausted ? (
      <section className="panel exhausted">
        <Disc3 size={40} color="#1ed760" style={{ margin: "auto" }} />
        <h1>{msg}</h1>
        <p>
          כל שיר מושמע פעם אחת ביום. אפשר לבחור נושא אחר ולהמשיך עם אותו ניקוד,
          או לחזור אחרי חצות לפי שעון ישראל.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.target);
            settings = save("settings", {
              ...settings,
              genre: form.get("genre"),
              decade: form.get("decade"),
            });
            special.current = null;
            next(number);
          }}
        >
          <label>
            סגנון מוזיקלי
            <select
              name="genre"
              defaultValue={genre === "mixed" ? genre : "mixed"}
            >
              {genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            תקופה
            <select name="decade" defaultValue="all">
              {periods.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <button className="cta">המשך משחק</button>
        </form>
      </section>
    ) : msg === "סיום" ? (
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
      <>
        <p>{msg}</p>
        {failed && (
          <button className="cta" onClick={() => next(number)}>
            נסו שוב
          </button>
        )}
        {genre === "mine" && (
          <a className="cta" href={href("profile")}>
            בחירת זמרים בפרופיל
          </a>
        )}
      </>
    );
  const { song } = round,
    fav = profile.favorites.some((s) => s.id === song.id);
  const progress = Math.min(1, time / 30),
    color = colorFor(time);
  function toggle() {
    if (!audio.paused) {
      audio.pause();
      play(false);
      wait(false);
      return;
    }
    playSample();
  }
  function toggleFavorite() {
    update({
      artists: fav
        ? profile.artists
        : addArtist(profile.artists, fromSong(song)),
      favorites: fav
        ? profile.favorites.filter((f) => f.id !== song.id)
        : [song, ...profile.favorites],
    });
  }
  function guess(s) {
    if (!playing || lock.current || attempts.current.has(s.id)) return;
    if (isMatch(s, song)) return finish("correct");
    if (genre !== "mine" && sameArtist(fromSong(s), fromSong(song)))
      return finish("artist");
    attempts.current.add(s.id);
    miss([...attempts.current]);
  }
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-white/60">
          סיבוב {number} · {p.name}
        </span>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-white">
            <Zap className="h-3.5 w-3.5 text-[#1ED760]" />
            {p.totalScore.toLocaleString("en-US")}
          </span>
          {p.streak > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-[#F58B33]/15 px-2.5 py-1 text-xs font-bold text-[#F58B33]">
              <Flame size={14} />
              {p.streak}
            </span>
          )}
        </div>
      </div>
      <p className="mt-2.5 text-center text-[11px] text-white/30">
        {period(decade)} · {category(genre)} · רמת {level(difficulty)} ·{" "}
        {round.size === 1 ? "שיר אחרון בנושא" : round.size + " שירים זמינים"}
      </p>
      {result ? (
        <>
          <button
            className={"preview-control cue-" + result.outcome}
            onClick={() => {
              stopTransition();
              if (audio.paused) {
                audio.play().catch(() => play(false));
              } else {
                audio.pause();
                play(false);
              }
            }}
          >
            {playing ? "השהיית הדגימה" : "ניגון הדגימה"}
          </button>
          <Result
            result={{
              kind: result.outcome,
              rankProgress: !party && (
                <RankProgress score={p.totalScore} points={result.points} />
              ),
              correct: result.outcome === "correct",
              entry: {
                ...song,
                artwork: song.art?.replace("100x100bb", "400x400bb"),
              },
              points: {
                ...result,
                total: result.points,
                seconds: result.ms / 1000,
              },
            }}
            party={party}
            last={party && number === players.length * 3}
            isFavorite={fav}
            onToggleFavorite={toggleFavorite}
            onNext={() => next(number + 1)}
          />
          <a
            className="mt-3 text-center text-xs text-white/45"
            href={song.link}
            target="_blank"
            rel="noreferrer"
          >
            Apple Music ↗
          </a>
        </>
      ) : (
        <>
          <div className="mt-4 flex flex-col items-center">
            <Disc
              playing={playing}
              onToggle={toggle}
              progress={progress}
              color={color}
            />
            <div className="mt-6 w-full">
              <Timeline
                progress={progress}
                color={color}
                secondsLeft={Math.max(0, Math.ceil(30 - time))}
                warning={warning(time)}
              />
            </div>
          </div>
          <div className="relative">
            {!msg && (waiting || blocked) && (
              <p
                role="status"
                style={{
                  position: "absolute",
                  top: 3,
                  width: "100%",
                  textAlign: "center",
                  fontSize: 12,
                  color: "#adbfaf",
                }}
              >
                {blocked
                  ? "לחצו על ▶ כדי להתחיל את הניגון"
                  : "טוענים את הדגימה…"}
              </p>
            )}
          </div>
          {msg ? (
            <>
              <p>{msg}</p>
              <button className="cta" onClick={() => next(number)}>
                נסו דגימה אחרת
              </button>
            </>
          ) : (
            <div className="mt-6">
              <SongSearch
                all={round.all}
                wrong={wrong}
                guess={guess}
                disabled={!playing}
              />
              <p className="mt-2 text-center text-[11px] text-white/30">
                {wrong.length > 0
                  ? "ניחוש שגוי · נסו שוב"
                  : genre === "mine"
                    ? "חפשו את השיר המדויק"
                    : "צריך לזהות את השיר המדויק — שיר אחר של אותו זמר שווה 2 נקודות בלבד"}
              </p>
              <button
                disabled={!playing}
                onClick={() => finish("skip")}
                className="mx-auto mt-3 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-white/50 transition-all hover:border-white/25 hover:text-white active:scale-95"
              >
                <SkipForward size={14} />
                <span>אני לא מכיר את השיר הזה</span>
                {p.totalScore > 0 && (
                  <bdi dir="ltr" style={{ color: "#ffb68f" }}>
                    {score("skip", 0, difficulty, 0, 0, p.totalScore)} נק׳
                  </bdi>
                )}
              </button>
              <button
                className="mx-auto mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-white/35 transition-colors hover:text-white/70"
                onClick={() => {
                  audio.muted = false;
                  audio.volume = 1;
                  if (audio.paused) toggle();
                  else message("");
                }}
              >
                <Volume2 size={14} />
                לא שומעים? בדיקת שמע
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
async function boot() {
  const app = createRoot(document.getElementById("root"));
  const query = new URLSearchParams(location.search);
  const code = query.get("code");
  if (
    db &&
    (localStorage.getItem(cloudKey) ||
      code ||
      query.has("error") ||
      location.hash.startsWith("#error"))
  ) {
    app.render(<main className="panel">טוענים את הפרופיל…</main>);
    try {
      const api = await authClient();
      if (query.has("error") || location.hash.startsWith("#error"))
        throw Error();
      if (code) {
        const { error } = await api.auth.exchangeCodeForSession(code);
        if (error) throw error;
      }
      const {
        data: { session },
      } = await api.auth.getSession();
      if (session) {
        const user = session.user;
        const store = syncStore(api, user.id, localStorage, (status) => {
          account.status = status;
          refreshAccount();
        });
        profile = await store.load(profile);
        cloud = store;
        account.id = user.id;
        account.email = user.user_metadata?.username || user.email;
        window.addEventListener("online", () => cloud.flush());
        api.auth.onAuthStateChange((event, next) => {
          if (event === "SIGNED_OUT" || (next && next.user.id !== account.id))
            location.replace(root.href);
        });
      }
    } catch {
      account.error =
        "לא ניתן לטעון את החשבון. הפרופיל המקומי זמין. רעננו כדי לנסות שוב.";
    }
    if (code || query.has("error") || location.hash.startsWith("#error"))
      history.replaceState(null, "", location.pathname);
  }
  if (route() === "name" && profile.name)
    history.replaceState(null, "", root.href);
  if (!profile.boardKey) {
    profile = { ...profile, boardKey: crypto.randomUUID() };
    if (cloud) cloud.save(profile);
    else save("player", profile);
  }
  app.render(<App />);
}
boot();
