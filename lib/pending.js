// If saving an activity fails (bad network), keep it on the phone and retry later.
import { supabase } from "@/lib/supabase";

const KEY = "amirika_pending_activities";

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

export function queueActivity(activity) {
  write([...read(), activity]);
}

export function pendingCount() {
  return read().length;
}

// Returns how many were uploaded
export async function flushPending() {
  const list = read();
  if (!list.length) return 0;
  const remaining = [];
  let uploaded = 0;
  for (const item of list) {
    const { error } = await supabase.from("activities").insert(item);
    if (error) remaining.push(item);
    else uploaded++;
  }
  write(remaining);
  return uploaded;
}
