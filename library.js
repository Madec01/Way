const db = new Promise((resolve, reject) => {
  const req = indexedDB.open('way-mix', 1);
  req.onupgradeneeded = () => ['audio', 'charts'].forEach(s => req.result.createObjectStore(s));
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
export async function read(store, key) {
  const tx = (await db).transaction(store).objectStore(store);
  return new Promise((resolve, reject) => {
    const req = key ? tx.get(key) : tx.getAllKeys();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function write(key, chart, file) {
  const tx = (await db).transaction(['charts', 'audio'], 'readwrite');
  tx.objectStore('charts').put(chart, key);
  if (file) tx.objectStore('audio').put(file, key);
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
}
