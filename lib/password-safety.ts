import { createHash } from "node:crypto";

/**
 * Screen a password against Have I Been Pwned's free Pwned Passwords range API.
 * The raw password and full SHA-1 digest are never sent to HIBP; only the
 * first five hexadecimal characters are sent, and suffix matching is local.
 */
export async function isCompromisedPassword(password: string): Promise<boolean> {
  const digest = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  const prefix = digest.slice(0, 5);
  const suffix = digest.slice(5);

  const response = await fetch("https://api.pwnedpasswords.com/range/" + prefix, {
    headers: {
      "user-agent": "JITU AI Password Safety/1.0",
      "Add-Padding": "true",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Password exposure service returned an error.");

  const ranges = await response.text();
  return ranges.split(/\r?\n/).some((line) => {
    const [candidate, count] = line.trim().split(":");
    return candidate?.toUpperCase() === suffix && Number(count) > 0;
  });
}
