const bytes = (buffer: ArrayBuffer) => new Uint8Array(buffer);
export const encodeCredential = (buffer: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const decodeCredential = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

// WebAuthn ES256 signatures are DER encoded; Web Crypto uses 32-byte r and s.
function rawSignature(signature: ArrayBuffer) {
  const der = bytes(signature);
  if (der[0] !== 0x30 || der[2] !== 0x02) throw new Error("Invalid signature");
  const rLength = der[3];
  const sOffset = 4 + rLength;
  if (der[sOffset] !== 0x02) throw new Error("Invalid signature");
  const sLength = der[sOffset + 1];
  const r = der.slice(4, sOffset);
  const s = der.slice(sOffset + 2, sOffset + 2 + sLength);
  const out = new Uint8Array(64);
  for (const [part, offset] of [[r, 0], [s, 32]] as const) {
    const n = part.length === 33 && part[0] === 0 ? part.slice(1) : part;
    if (!n.length || n.length > 32) throw new Error("Invalid signature");
    out.set(n, offset + 32 - n.length);
  }
  return out;
}

export async function verifyParentAssertion(credential: PublicKeyCredential, record: { id: string; publicKey: string }, challenge: Uint8Array, origin: string, hostname: string) {
  try {
    if (encodeCredential(credential.rawId) !== record.id) return false;
    const response = credential.response as AuthenticatorAssertionResponse;
    const client = JSON.parse(new TextDecoder().decode(response.clientDataJSON));
    if (client.type !== "webauthn.get" || client.challenge !== encodeCredential(challenge) || client.origin !== origin || client.crossOrigin === true) return false;
    const auth = bytes(response.authenticatorData);
    if (auth.length < 37 || (auth[32] & 0x05) !== 0x05) return false;
    const rpHash = bytes(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hostname)));
    if (!rpHash.every((value, i) => value === auth[i])) return false;
    const clientHash = bytes(await crypto.subtle.digest("SHA-256", response.clientDataJSON));
    const signed = new Uint8Array(auth.length + clientHash.length);
    signed.set(auth); signed.set(clientHash, auth.length);
    const key = await crypto.subtle.importKey("spki", decodeCredential(record.publicKey) as BufferSource, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, rawSignature(response.signature), signed);
  } catch { return false; }
}