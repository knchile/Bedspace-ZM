/**
 * Pure spam-detection rules shared by the admin "Spam cleanup" tool, the
 * notification purge and the unit tests. No database access here.
 */

/** Text patterns that mark a name or a notification message as spam. */
export const SPAM_TEXT_PATTERNS: { label: string; re: RegExp; like: string }[] = [
  { label: "http", re: /http/i, like: "http" },
  { label: "www", re: /www/i, like: "www" },
  { label: "* * *", re: /\*\s\*\s\*/, like: "* * *" },
  // Word boundary so ordinary text such as "J.Ruth" or "Ndola.Rural" is not flagged.
  { label: ".ru", re: /\.ru(?![a-z0-9])/i, like: ".ru" },
  { label: ".php", re: /\.php/i, like: ".php" },
  { label: "$3000", re: /\$3000/, like: "$3000" },
  { label: "MINING7", re: /mining7/i, like: "mining7" },
  { label: "BLACK3000", re: /black3000/i, like: "black3000" },
];

export const MAX_NAME_LENGTH = 60;

const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u;

export function containsEmoji(text: string) {
  return EMOJI.test(text);
}

/** Labels of every text pattern found in `text`. */
export function matchedTextPatterns(text: string): string[] {
  return SPAM_TEXT_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.label);
}

/**
 * True for a valid Zambian mobile number, +260 followed by 7 or 9 and eight digits.
 * Phones are stored normalised without "+", e.g. 260971234567; a leading "+" is accepted too.
 */
export function isValidZambianPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  return /^\+?260[79]\d{8}$/.test(phone.trim());
}

/** Why an account looks like spam. An empty array means it does not. */
export function accountSpamReasons(u: { name: string; phone: string | null }): string[] {
  const reasons = matchedTextPatterns(u.name).map((p) => `Name contains "${p}"`);
  if ([...u.name].length > MAX_NAME_LENGTH) reasons.push(`Name longer than ${MAX_NAME_LENGTH} characters`);
  if (containsEmoji(u.name)) reasons.push("Name contains emoji");
  if (!isValidZambianPhone(u.phone)) reasons.push(u.phone ? "Phone is not a valid +260 number" : "No phone number");
  return reasons;
}

/** Notification purge uses the text patterns only (system notifications legitimately contain emoji). */
export function isSpamMessage(...parts: (string | null | undefined)[]) {
  return parts.some((p) => !!p && matchedTextPatterns(p).length > 0);
}

/** More than this many sign-ups within one hour raises an admin alert. */
export const SIGNUP_ALERT_THRESHOLD = 10;
