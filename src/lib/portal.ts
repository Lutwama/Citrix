// Customer portal rules shared by the browser forms and the server.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX_BYTES = 72; // Supabase Auth (bcrypt) ignores anything longer

export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters, with letters and numbers.`;

const COMMON = [
  "password",
  "passw0rd",
  "1234567890",
  "0123456789",
  "qwertyuiop",
  "citrix",
  "solutions",
  "uganda",
  "kampala",
  "welcome",
  "letmein",
  "iloveyou",
];

/** Returns a message when the password is too weak, otherwise null. */
export function passwordProblem(password: string, email = ""): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return "That password is too long.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Use both letters and numbers.";
  if (/^(.)\1+$/.test(password)) return "Choose a less predictable password.";
  const lower = password.toLowerCase();
  if (COMMON.some((w) => lower.includes(w))) return "Avoid common words like “password” or the company name.";
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  if (local.length >= 3 && lower.includes(local)) return "Don’t include your email address in the password.";
  return null;
}

/** Links expire this many hours after they are created. Must not exceed the
 * "Email OTP expiration" setting in Supabase Auth (86400 seconds = 24 hours). */
export const LINK_HOURS = 24;
