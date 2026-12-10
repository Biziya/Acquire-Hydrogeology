// src/components/helper/createId.ts
//
// A client-side id for a row that has not been saved yet.
//
// crypto.randomUUID is only exposed in a SECURE CONTEXT - HTTPS, or
// localhost. Served from IIS over plain HTTP the property is simply
// undefined, and calling it throws "crypto.randomUUID is not a
// function". Dev never shows this because Vite serves on localhost,
// which counts as secure, so it only appears once deployed.
//
// Hence three tiers, best first: randomUUID, then getRandomValues
// (available over HTTP, unlike randomUUID), then a timestamp. Only
// the last is not collision-proof, and it is marked "temp-" so it is
// recognisable if one ever turns up in the database.

export function createId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(16);

    globalThis.crypto.getRandomValues(bytes);

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));

    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join(""),
    ].join("-");
  }

  return `temp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
