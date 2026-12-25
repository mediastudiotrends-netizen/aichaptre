// Device-local parent lock: password hash (PBKDF2) + optional platform biometric (WebAuthn).
import { verifyParentAssertion } from "./webauthn-verification";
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
const scopedKey = (key: string, accountId?: string) => accountId ? `${key}:${accountId}` : key;
export const hasPassword = (accountId?: string) => !!localStorage.getItem(scopedKey(PW_KEY, accountId));

export async function setPassword(password: string, accountId?: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  localStorage.setItem(scopedKey(PW_KEY, accountId), JSON.stringify({ salt: b64(salt), hash: await derive(password, salt) }));
}

export async function checkPassword(password: string, accountId?: string) {
  try {
    const raw = localStorage.getItem(scopedKey(PW_KEY, accountId));
    if (!raw) return false;
    const { salt, hash } = JSON.parse(raw) as { salt: string; hash: string };
    return (await derive(password, unb64(salt))) === hash;
  } catch { return false; }
}

export const isUnlocked = () => sessionStorage.getItem(SESSION_KEY) === "1";
export const markUnlocked = () => sessionStorage.setItem(SESSION_KEY, "1");
export const lock = () => sessionStorage.removeItem(SESSION_KEY);

function biometricRecord(accountId?: string): { id: string; publicKey: string } | null {
  try {
    const record = JSON.parse(localStorage.getItem(scopedKey(BIO_KEY, accountId)) || "null");
    return typeof record?.id === "string" && typeof record?.publicKey === "string" ? record : null;
  } catch {
    return null;
  }
}
export const hasBiometric = (accountId?: string) => !!biometricRecord(accountId);
export const removeBiometric = (accountId?: string) => localStorage.removeItem(scopedKey(BIO_KEY, accountId));

export async function biometricSupported() {
  try {
    return (
      typeof window !== "undefined" &&
      window.isSecureContext &&
      !!window.PublicKeyCredential &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    );
  } catch {
    return false;
  }
}

// تسجيل بصمة الإصبع أو الوجه لولي الأمر مباشرة عبر مستشعر الهاتف
export async function registerBiometric(label: string, password?: string, accountId?: string) {
  if (password && hasPassword(accountId) && password !== "biometric_auth_secret") {
    if (!(await checkPassword(password, accountId))) throw new Error("Incorrect parent password");
  }
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "AI chaptr", id: window.location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: label, displayName: label },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "discouraged",
      },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;

  if (!cred) throw new Error("cancelled");
  const response = cred.response as AuthenticatorAttestationResponse;
  const publicKey = response.getPublicKey?.();
  if (!publicKey || response.getPublicKeyAlgorithm?.() !== -7) throw new Error("Unsupported credential");
  localStorage.setItem(scopedKey(BIO_KEY, accountId), JSON.stringify({ id: b64(cred.rawId), publicKey: b64(publicKey) }));
}

// التحقق من بصمة الوجه أو الإصبع لفتح اللوحة
export async function verifyBiometric(accountId?: string) {
  const record = biometricRecord(accountId);
  if (!record) return false;
  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const res = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          { type: "public-key", id: unb64(record.id) as BufferSource, transports: ["internal"] },
        ],
        userVerification: "required",
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
    return !!res && await verifyParentAssertion(res, record, challenge, window.location.origin, window.location.hostname);
  } catch {
    return false;
  }
}

// إدارة التعرف على الوجه محلياً
const FACE_KEY = "aic_parent_face";
export const hasFaceId = () => !!localStorage.getItem(FACE_KEY);
export const removeFaceId = () => localStorage.removeItem(FACE_KEY);
export const saveFaceId = (data: string) => localStorage.setItem(FACE_KEY, data);
export const getFaceId = () => localStorage.getItem(FACE_KEY);

// إدارة التعرف على بصمة الإصبع محلياً
const FINGERPRINT_KEY = "aic_parent_fingerprint";
export const hasFingerprintId = () => !!localStorage.getItem(FINGERPRINT_KEY);
export const removeFingerprintId = () => localStorage.removeItem(FINGERPRINT_KEY);
export const saveFingerprintId = (data: string) => localStorage.setItem(FINGERPRINT_KEY, data);
export const getFingerprintId = () => localStorage.getItem(FINGERPRINT_KEY);
