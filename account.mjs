// Keep the guest profile separate from any signed-in accounts on shared devices.
export function syncStore(api, owner, storage, notify) {
  const key = "tunify:account:" + owner;
  let cached = JSON.parse(storage.getItem(key) || "null"),
    writing = null,
    conflict = null;
  function keep(state) {
    cached = state;
    storage.setItem(key, JSON.stringify(state));
  }
  async function read() {
    const { data, error } = await api
      .from("tunify_profiles")
      .select("profile,revision")
      .eq("owner", owner)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
  async function load(guest) {
    let remote;
    try {
      remote = await read();
    } catch (error) {
      if (!cached) throw error;
      notify("offline");
      return cached.profile;
    }
    if (cached?.dirty) {
      if ((remote?.revision || 0) !== cached.revision) {
        conflict = remote;
        notify("conflict");
      } else flush();
      return cached.profile;
    }
    if (remote) {
      keep(remote);
      notify("saved");
      return remote.profile;
    }
    keep({ revision: 0, profile: guest });
    if (guest.name) save(guest);
    else notify("ready");
    return guest;
  }
  function save(profile) {
    if (!profile.name) return;
    keep({ ...cached, profile, dirty: true });
    return flush();
  }
  function flush() {
    if (writing) return writing;
    if (!cached?.dirty || conflict) return;
    writing = write()
      .catch(() => notify("offline"))
      .finally(() => {
        writing = null;
      });
    return writing;
  }
  async function write() {
    notify("saving");
    while (cached.dirty) {
      const { profile, revision } = cached;
      const table = api.from("tunify_profiles");
      const action = revision
        ? table
            .update({ profile, revision: revision + 1 })
            .eq("owner", owner)
            .eq("revision", revision)
        : table.insert({ owner, profile });
      const { data, error } = await action.select("revision").maybeSingle();
      if (error && error.code !== "23505") throw error;
      if (!data) {
        conflict = await read();
        if (!conflict) throw Error("Missing remote snapshot");
        notify("conflict");
        return;
      }
      keep({
        profile: cached.profile,
        revision: data.revision,
        dirty: profile !== cached.profile,
      });
    }
    notify("saved");
  }
  function resolve(local) {
    if (!conflict) return;
    const remote = conflict;
    conflict = null;
    if (local) {
      keep({ ...cached, revision: remote.revision });
      return flush();
    }
    keep(remote);
    notify("saved");
    return remote.profile;
  }
  return { load, save, flush, resolve, dirty: () => !!cached?.dirty };
}
