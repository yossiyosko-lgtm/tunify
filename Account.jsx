import React, { useState, useEffect } from "react";
import { CloudCheck, CloudOff, LogOut, Disc3 } from "lucide-react";
const env = import.meta.env;
let checking;
function available() {
  if (!env.VITE_SUPABASE_URL) return Promise.resolve(false);
  return (checking ??= fetch(env.VITE_SUPABASE_URL + "/auth/v1/settings", {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY },
    cache: "no-store",
    signal: AbortSignal.timeout(6500),
  })
    .then((r) => r.json())
    .then((s) => !!s.external?.google)
    .catch(() => false));
}
export function Account({ account }) {
  const [enabled, set] = useState(null),
    [msg, say] = useState("");
  useEffect(() => {
    if (!account.id) available().then(set);
  }, [account.id]);
  async function login() {
    try {
      await account.login();
    } catch {
      say("ההתחברות לא הצליחה. אפשר להמשיך בדפדפן ולנסות שוב מאוחר יותר.");
    }
  }
  if (!account.id)
    return (
      <div className="account-box">
        {enabled ? (
          <button className="google-btn" onClick={login}>
            <b>G</b>התחברות עם Google
          </button>
        ) : null}
        <small>
          {msg ||
            account.error ||
            (enabled === false
              ? "הסנכרון עם Google אינו זמין כרגע. הפרופיל נשמר בדפדפן הזה."
              : enabled
                ? "בכניסה הראשונה הפרופיל יגובה לחשבון. אם כבר יש פרופיל בחשבון, הוא ייטען בנפרד."
                : "בודקים זמינות סנכרון…")}
        </small>
      </div>
    );
  const { status } = account;
  return (
    <section className="account-box">
      <div>
        {status === "offline" ? (
          <CloudOff size={18} />
        ) : (
          <CloudCheck size={18} />
        )}
        <bdi>{account.email}</bdi>
      </div>
      <small role="status">
        {
          {
            saved: "הפרופיל מסונכרן",
            saving: "שומרים שינויים…",
            ready: "בחרו שם לשמירת הפרופיל",
            offline: "אין חיבור לסנכרון. שינויים ממתינים בדפדפן.",
            conflict: "נשמרו שינויים גם במכשיר אחר. איזו גרסה לשמור?",
          }[status]
        }
      </small>
      {status === "conflict" && (
        <>
          <button onClick={() => account.resolve(false)}>
            טעינת הגרסה מהחשבון
          </button>
          <button onClick={() => account.resolve(true)}>
            החלפת הגרסה בחשבון בזו שבמכשיר
          </button>
        </>
      )}
      {status === "offline" && (
        <button onClick={() => location.reload()}>ניסיון נוסף</button>
      )}
      <button
        onClick={async () => {
          try {
            await account.logout();
          } catch {
            say("ההתנתקות נכשלה. נסו שוב.");
          }
        }}
      >
        <LogOut size={15} />
        התנתקות
      </button>
      {msg && <small>{msg}</small>}
    </section>
  );
}
export function Welcome({ account, choose }) {
  const [name, set] = useState("");
  return (
    <main className="panel welcome">
      <Disc3 size={54} />
      <h1>איך קוראים לך?</h1>
      <p>
        בוחרים שם פעם אחת. נזכור אותו בדפדפן הזה. הניקוד יוצג בטבלה בכינוי
        אוטומטי. אפשר לשנות זאת בפרופיל.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) choose(name.trim());
        }}
      >
        <input
          autoComplete="nickname"
          required
          autoFocus
          aria-label="שם השחקן"
          maxLength={24}
          placeholder="השם שלך"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        <button className="cta" disabled={!name.trim()}>
          המשך
        </button>
      </form>
      <Account account={account} />
    </main>
  );
}
