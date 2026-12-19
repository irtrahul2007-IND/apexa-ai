const CACHE_NAME = 'apexa-offline-pdfs-v1';

export async function savePdfOffline(url: string): Promise<void> {
  const cache = await caches.open(CACHE_NAME);
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to download PDF for offline use.');
  await cache.put(url, response);
}

export async function removePdfOffline(url: string): Promise<void> {
  const cache = await caches.open(CACHE_NAME);
  await cache.delete(url);
}

export async function isPdfCached(url: string): Promise<boolean> {
  if (!('caches' in window)) return false;
  const cache = await caches.open(CACHE_NAME);
  const match = await cache.match(url);
  return Boolean(match);
}
