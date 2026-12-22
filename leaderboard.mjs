export function scorePayload(profile) {
  const played = profile.stats.rounds;
  if (!played || !profile.name) return null;
  return {
    token: profile.boardKey,
    score: profile.totalScore,
    played,
    listed: profile.boardMode !== "private",
    display_name: profile.boardMode === "name" ? profile.name : null,
  };
}
// Serialize updates so a slow response cannot undo a later score or privacy change.
export function scoreSync(send) {
  let latest = null,
    writing = null,
    lastSaved = "",
    value = null;
  async function drain() {
    while (latest) {
      const payload = latest;
      latest = null;
      const signature = JSON.stringify(payload);
      if (signature === lastSaved) continue;
      try {
        value = await send(payload);
        lastSaved = signature;
      } catch {
        lastSaved = "";
        if (!latest) return null;
      }
    }
    return value;
  }
  return (profile) => {
    const payload = scorePayload(profile);
    if (!payload) return Promise.resolve(null);
    latest = payload;
    if (!writing)
      writing = drain().finally(() => {
        writing = null;
      });
    return writing;
  };
}
