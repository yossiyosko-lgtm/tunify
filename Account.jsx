import React, { useState } from "react";
import { CloudCheck, CloudOff, LogOut, Disc3 } from "lucide-react";
export function Account({ account }) {
  const [mode, setMode] = useState(""),
    [msg, say] = useState(""),
    [busy, setBusy] = useState(false);
  const register = mode === "register";
  function switchTo(next) {
    say("");
    setMode(next);
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    if (register && f.get("password") !== f.get("confirm"))
      return say("הסיסמאות אינן זהות.");
    setBusy(true);
    say("");
    try {
      const error = await account.password(
        f.get("username"),
        f.get("password"),
        register,
      );
      if (error) {
        say(error);
        setBusy(false);
      }
    } catch {
      say("לא הצלחנו להתחבר לשרת. בדקו את החיבור ונסו שוב.");
      setBusy(false);
    }
  }
  if (!account.id)
    return (
      <section className="account-box">
        <strong>משחקים בכמה מכשירים?</strong>
        <small>הניקוד, ההיסטוריה והמועדפים נשמרים בחשבון.</small>
        <div>
          {[
            ["login", "כניסה לחשבון"],
            ["register", "יצירת חשבון"],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              disabled={busy}
              aria-pressed={mode === id}
              onClick={() => switchTo(mode === id ? "" : id)}
            >
              {label}
            </button>
          ))}
        </div>
        {mode && (
          <form key={mode} className="credentials" onSubmit={submit}>
            <input
              required
              dir="auto"
              name="username"
              autoComplete="username"
              placeholder="שם משתמש"
              aria-label="שם משתמש"
              minLength={3}
              maxLength={18}
            />
            <input
              required
              dir="auto"
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              placeholder="סיסמה"
              aria-label="סיסמה"
              minLength={8}
            />
            {register && (
              <>
                <input
                  required
                  dir="auto"
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  placeholder="אימות סיסמה"
                  aria-label="אימות סיסמה"
                />
                <small>
                  שם משתמש בן 3–18 תווים וסיסמה בת 8 תווים לפחות. הפרופיל הנוכחי
                  יעבור לחשבון. שמרו את הסיסמה, אין שחזור במייל.
                </small>
              </>
            )}
            <button className="cta" disabled={busy}>
              {busy ? "רק רגע…" : register ? "הרשמה ושמירה" : "התחברות"}
            </button>
          </form>
        )}
        <small role="alert">{msg || account.error}</small>
      </section>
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
