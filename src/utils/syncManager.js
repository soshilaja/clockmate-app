// src/utils/syncManager.js
import { getUnsyncedEvents, markEventSynced, clearSyncedEvents } from "./indexedDB";
import { apiFetch } from "./session";

const SYNC_INTERVAL_MS = 30000;

let syncInProgress = null;
let autoSyncStarted = false;

const pushQueuedEvents = async () => {
  const events = await getUnsyncedEvents();

  for (const event of events) {
    const res = await apiFetch("clock/event", {
      method: "POST",
      body: JSON.stringify({
        employeeId: event.employeeId,
        type: event.type,
        timestamp: event.timestamp,
        offline: true,
      }),
    });

    if (!res.ok) {
      // Stop here and keep order; the next run retries from this event.
      console.error(`Sync failed for queued event ${event.id}: ${res.status}`);
      break;
    }
    await markEventSynced(event.id);
  }

  await clearSyncedEvents();
};

/**
 * Sends queued events to the server. Calls made while a sync is already
 * running share that run, so the same event is never posted twice at once.
 */
export const syncEvents = () => {
  if (!navigator.onLine) return Promise.resolve(false);
  if (syncInProgress) return syncInProgress;

  syncInProgress = pushQueuedEvents()
    .then(() => true)
    .catch((err) => {
      console.error("Sync error:", err);
      return false;
    })
    .finally(() => {
      syncInProgress = null;
    });

  return syncInProgress;
};

/** Call once at startup: syncs now, on reconnect, and every 30 seconds. */
export const setupAutoSync = () => {
  if (autoSyncStarted) return;
  autoSyncStarted = true;

  syncEvents();
  window.addEventListener("online", syncEvents);
  setInterval(syncEvents, SYNC_INTERVAL_MS);
};
