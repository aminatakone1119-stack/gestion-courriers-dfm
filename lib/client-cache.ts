'use client';

/** Cache léger du navigateur pour afficher les dernières données pendant le rechargement. */
export function readCached<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`dfm-cache:${key}`);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { value: T; expiresAt: number };
    return entry.expiresAt > Date.now() ? entry.value : null;
  } catch { return null; }
}

export function writeCached<T>(key: string, value: T, ttlMs = 60_000): void {
  try { localStorage.setItem(`dfm-cache:${key}`, JSON.stringify({ value, expiresAt: Date.now() + ttlMs })); } catch { /* stockage indisponible */ }
}
