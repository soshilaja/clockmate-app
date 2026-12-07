// src/utils/indexedDB.js
// Local queue for clock events made while offline (or when a request fails).

const DB_NAME = "ClockMateDB";
const DB_VERSION = 2;

// IndexedDB cannot index booleans, so sync state is stored as 0/1.
const UNSYNCED = 0;
const SYNCED = 1;

export const initDB = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // v1 cached raw PINs in the browser. Remove that store.
      if (db.objectStoreNames.contains("pins")) {
        db.deleteObjectStore("pins");
      }

      // v1 used a boolean `synced` index, which never matched anything.
      if (event.oldVersion < 2 && db.objectStoreNames.contains("events")) {
        db.deleteObjectStore("events");
      }

      if (!db.objectStoreNames.contains("events")) {
        const store = db.createObjectStore("events", {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("synced", "synced", { unique: false });
      }
    };
  });

const run = async (mode, fn) => {
  const db = await initDB();
  const tx = db.transaction(["events"], mode);
  const store = tx.objectStore("events");
  return new Promise((resolve, reject) => {
    fn(store, resolve, reject);
    tx.onerror = () => reject(tx.error);
  });
};

/** Adds an event to the queue and resolves with its local id. */
export const queueEvent = (event) =>
  run("readwrite", (store, resolve, reject) => {
    const request = store.add({ ...event, synced: UNSYNCED, queuedAt: Date.now() });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export const getUnsyncedEvents = () =>
  run("readonly", (store, resolve, reject) => {
    const request = store.index("synced").getAll(UNSYNCED);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export const markEventSynced = (id) =>
  run("readwrite", (store, resolve, reject) => {
    const getRequest = store.get(id);
    getRequest.onsuccess = () => {
      const event = getRequest.result;
      if (!event) return resolve();
      event.synced = SYNCED;
      const putRequest = store.put(event);
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(putRequest.error);
    };
    getRequest.onerror = () => reject(getRequest.error);
  });

export const clearSyncedEvents = () =>
  run("readwrite", (store, resolve, reject) => {
    const request = store.index("synced").openCursor(IDBKeyRange.only(SYNCED));
    request.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      } else {
        resolve();
      }
    };
    request.onerror = () => reject(request.error);
  });
