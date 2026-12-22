// Internal Supabase Auth identifier, never used for sending mail.
export function identity(input) {
  const name = input.trim().normalize("NFKC").toLowerCase();
  if (!/^[a-z0-9_א-ת]{3,18}$/u.test(name)) return null;
  const bytes = new TextEncoder().encode(name);
  let bits = 0,
    value = 0,
    key = "";
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      key += alphabet[(value >>> bits) & 31];
    }
  }
  if (bits) key += alphabet[(value << (5 - bits)) & 31];
  return key + "@tunify.invalid";
}
