import { identity } from "./identity.mjs";
const url = Deno.env.get("SUPABASE_URL")!;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
function reply(status: number) {
  return Response.json({ ok: status === 200 }, { status, headers });
}
function post(path: string, data: unknown) {
  return fetch(url + path, {
    method: "POST",
    headers: {
      apikey: secret,
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
    redirect: "error",
  });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply(200);
  if (req.method !== "POST" || Number(req.headers.get("content-length")) > 2048)
    return reply(400);
  try {
    const apikey = req.headers.get("apikey") || "";
    if (!apikey.startsWith("sb_publishable_")) return reply(401);
    const check = await fetch(url + "/auth/v1/settings", {
      headers: { apikey },
    });
    await check.body?.cancel();
    if (!check.ok) return reply(401);
    const { username, password } = await req.json();
    const email = typeof username === "string" && identity(username);
    if (
      !email ||
      typeof password !== "string" ||
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    )
      return reply(400);
    const ip =
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      "unknown";
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(secret + ip),
    );
    const limit = await post("/rest/v1/rpc/tunify_signup_allowed", {
      bucket_id: btoa(String.fromCharCode(...new Uint8Array(hash))),
    });
    if (!limit.ok) return reply(503);
    if ((await limit.json()) !== true) return reply(429);
    const result = await post("/auth/v1/admin/users", {
      email,
      password,
      email_confirm: true,
      user_metadata: { username: username.trim().normalize("NFKC") },
    });
    await result.body?.cancel();
    return reply(
      result.ok
        ? 200
        : result.status === 422 || result.status === 409
          ? 409
          : 503,
    );
  } catch {
    return reply(500);
  }
});
