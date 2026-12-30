import { useEffect, useState } from "react";
import { isCurrentUserAdmin } from "../lib/adminData";
import { supabase } from "../lib/supabase";
import { isSupabaseConfigured } from "../lib/supabaseConfig";

const DEMO_KEY = "adsrow.viewer-demo.v1";
const VIEWER_KEY = "adsrow.viewer-id.v1";
const listeners = new Map();
const demoCounts = new Map();
const demoTimers = new Map();
let adminCheck;

const isDemoEnvironment =
  import.meta.env.DEV ||
  import.meta.env.MODE === "preview" ||
  import.meta.env.VITE_DEPLOY_ENV === "preview";
const isProductionEnvironment = import.meta.env.PROD && !isDemoEnvironment;

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function notifyDemo(key, count) {
  demoCounts.set(key, count);
  listeners.get(key)?.forEach((listener) => listener(count));
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify({ key, count, updatedAt: Date.now() }));
  } catch {
    // Continue in memory when storage is unavailable.
  }
}

function startDemo(propertyId, isLowest) {
  const key = `${propertyId}:${isLowest ? "lowest" : "highest"}`;
  const min = isLowest ? 2 : 4;
  const max = isLowest ? 5 : 8;
  if (!demoCounts.has(key)) {
    let count = randomBetween(min, max);
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_KEY) || "null");
      if (saved?.key === key && Number.isInteger(saved.count)) count = saved.count;
    } catch {
      // Use a fresh count when storage is unavailable or malformed.
    }
    demoCounts.set(key, count);
  }
  if (!demoTimers.has(key)) {
    const schedule = () => {
      demoTimers.set(key, window.setTimeout(() => {
        const current = demoCounts.get(key) ?? randomBetween(min, max);
        const direction = current <= min ? 1 : current >= max ? -1 : Math.random() < 0.5 ? -1 : 1;
        notifyDemo(key, current + direction);
        schedule();
      }, randomBetween(45000, 90000)));
    };
    schedule();
  }
  return key;
}

function subscribeDemo(key, listener) {
  const bucket = listeners.get(key) || new Set();
  bucket.add(listener);
  listeners.set(key, bucket);
  return () => {
    bucket.delete(listener);
    if (!bucket.size) listeners.delete(key);
  };
}

function getViewerId() {
  try {
    let id = localStorage.getItem(VIEWER_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VIEWER_KEY, id);
    }
    return id;
  } catch {
    return `viewer-${Math.random().toString(36).slice(2)}`;
  }
}

function isAdmin() {
  if (!adminCheck) adminCheck = isCurrentUserAdmin().catch(() => false);
  return adminCheck;
}

const presenceEntries = new Map();
function updatePresence(entry) {
  const state = entry.channel?.presenceState?.() || {};
  entry.count = Object.keys(state).filter((key) => key !== entry.viewerId).length;
  entry.subscribers.forEach((listener) => listener(entry.count));
}

function ensurePresence(propertyId) {
  let entry = presenceEntries.get(propertyId);
  if (entry) return entry;
  const viewerId = getViewerId();
  const channel = supabase.channel(`property-viewers:${propertyId}`, {
    config: { presence: { key: viewerId } },
  });
  entry = { channel, viewerId, count: 0, subscribers: new Set(), trackers: 0, subscribed: false };
  presenceEntries.set(propertyId, entry);
  channel.on("presence", { event: "sync" }, () => updatePresence(entry));
  channel.subscribe(async (status) => {
    if (status !== "SUBSCRIBED") return;
    entry.subscribed = true;
    if (entry.trackers && document.visibilityState === "visible") await channel.track({ property_id: propertyId });
    updatePresence(entry);
  });
  return entry;
}

async function setTracking(entry, propertyId, shouldTrack) {
  if (!entry.subscribed) return;
  if (shouldTrack && document.visibilityState === "visible") await entry.channel.track({ property_id: propertyId });
  else await entry.channel.untrack();
  updatePresence(entry);
}

function subscribePresence(propertyId, track, listener) {
  const entry = ensurePresence(propertyId);
  entry.subscribers.add(listener);
  if (track) {
    entry.trackers += 1;
    void setTracking(entry, propertyId, true);
  }
  const onVisibility = () => void setTracking(entry, propertyId, entry.trackers > 0);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    entry.subscribers.delete(listener);
    if (track) {
      entry.trackers = Math.max(0, entry.trackers - 1);
      if (!entry.trackers) void setTracking(entry, propertyId, false);
    }
    if (!entry.subscribers.size) {
      void entry.channel.untrack();
      void entry.channel.unsubscribe();
      presenceEntries.delete(propertyId);
    }
  };
}

export function usePropertyViewerCount({ propertyId, eligible, isLowest, track = false }) {
  const [count, setCount] = useState(null);
  const [mode, setMode] = useState(null);
  useEffect(() => {
    if (!eligible || !propertyId) {
      setCount(null);
      setMode(null);
      return undefined;
    }
    if (isDemoEnvironment) {
      const key = startDemo(propertyId, isLowest);
      const onStorage = (event) => {
        if (event.key !== DEMO_KEY || !event.newValue) return;
        try {
          const saved = JSON.parse(event.newValue);
          if (saved.key === key && Number.isInteger(saved.count)) {
            demoCounts.set(key, saved.count);
            listeners.get(key)?.forEach((listener) => listener(saved.count));
          }
        } catch {
          // Ignore malformed cross-tab demo state.
        }
      };
      window.addEventListener("storage", onStorage);
      setCount(demoCounts.get(key) ?? null);
      setMode("demo");
      const unsubscribe = subscribeDemo(key, setCount);
      return () => {
        unsubscribe();
        window.removeEventListener("storage", onStorage);
      };
    }
    if (!isProductionEnvironment || !isSupabaseConfigured || !supabase) return undefined;
    let active = true;
    let unsubscribe;
    void isAdmin().then((admin) => {
      if (!active || admin) return;
      setMode("live");
      unsubscribe = subscribePresence(propertyId, track, setCount);
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [eligible, isLowest, propertyId, track]);
  return { count, mode };
}
