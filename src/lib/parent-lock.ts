// Device-local parent lock: password hash (PBKDF2) + optional platform biometric (WebAuthn).
const PW_KEY = "aic_parent_pw"; // JSON {salt, hash}
const BIO_KEY = "aic_parent_bio"; // base64url credential id
const SESSION_KEY = "aic_parent_unlocked";

const b64 = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function derive(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt as BufferSource, iterations: 150000, hash: "SHA-256" }, key, 256);
  return b64(bits);
}

export const MIN_PASSWORD = 4;
export const hasPassword = () => !!localStorage.getItem(PW_KEY);

export async function setPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  localStorage.setItem(PW_KEY, JSON.stringify({ salt: b64(salt), hash: await derive(password, salt) }));
}

export async function checkPassword(password: string) {
  const raw = localStorage.getItem(PW_KEY);
  if (!raw) return false;
  const { salt, hash } = JSON.parse(raw) as { salt: string; hash: string };
  return (await derive(password, unb64(salt))) === hash;
}

export const isUnlocked = () => sessionStorage.getItem(SESSION_KEY) === "1";
export const markUnlocked = () => sessionStorage.setItem(SESSION_KEY, "1");
export const lock = () => sessionStorage.removeItem(SESSION_KEY);

export const hasBiometric = () => !!localStorage.getItem(BIO_KEY);
export const removeBiometric = () => localStorage.removeItem(BIO_KEY);

export async function biometricSupported() {
  try {
    return typeof window !== "undefined" && !!window.PublicKeyCredential &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

// Register the parent's Face ID / fingerprint. Callers must verify the parent password first.
export async function registerBiometric(label: string) {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "AI chaptr", id: window.location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: label, displayName: label },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60000,
      attestation: "none",
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("cancelled");
  localStorage.setItem(BIO_KEY, b64(cred.rawId));
}

// Only the credential registered by the parent is allowed, with biometric user verification required.
export async function verifyBiometric() {
  const id = localStorage.getItem(BIO_KEY);
  if (!id) return false;
  try {
    const res = (await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: "public-key", id: unb64(id) as BufferSource, transports: ["internal"] }],
        userVerification: "required",
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
    if (!res) return false;
    const flags = new Uint8Array((res.response as AuthenticatorAssertionResponse).authenticatorData)[32];
    return b64(res.rawId) === id && ((flags ?? 0) & 0x04) !== 0; // user verified
  } catch {
    return false;
  }
}
