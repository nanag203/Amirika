// Core fitness maths for Amirika. No external libraries, so it stays light.

export const ACTIVITY_TYPES = {
  run: { label: "Run", emoji: "🏃🏾", maxSpeed: 9 }, // m/s, anything faster is GPS noise
  walk: { label: "Walk", emoji: "🚶🏾", maxSpeed: 4 },
  cycle: { label: "Cycle", emoji: "🚴🏾", maxSpeed: 20 },
};

// Distance in metres between two {lat, lng} points
export function haversine(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// Calorie estimate. Running costs about 1 kcal per kg per km, walking about half that.
// Cycling uses MET values by speed.
export function estimateCalories(type, distanceM, durationS, weightKg = 70) {
  const km = distanceM / 1000;
  const hours = durationS / 3600;
  const w = Number(weightKg) || 70;
  if (type === "run") return Math.round(1.0 * w * km);
  if (type === "walk") return Math.round(0.53 * w * km);
  const kmh = hours > 0 ? km / hours : 0;
  const met = kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22 ? 8 : 10;
  return Math.round(met * w * hours);
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatPace(secondsPerKm) {
  if (!secondsPerKm || !isFinite(secondsPerKm) || secondsPerKm <= 0 || secondsPerKm > 3600) return "--:--";
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.round(secondsPerKm % 60);
  return `${m}:${String(s === 60 ? 59 : s).padStart(2, "0")}`;
}

export function formatKm(metres) {
  return ((metres || 0) / 1000).toFixed(2);
}

export function paceFrom(distanceM, durationS) {
  if (!distanceM || distanceM < 10) return null;
  return durationS / (distanceM / 1000);
}

// YYYY-MM-DD in the phone's local time
export function dateKey(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Consecutive days with at least one activity, counting back from today.
// If nothing today yet, the streak is still alive if yesterday counted.
export function calcStreak(activities) {
  const days = new Set(activities.map((a) => dateKey(a.started_at)));
  const cursor = new Date();
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function startOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d;
}

// Keep routes small so they save fast on mobile data
export function downsample(points, max = 400) {
  if (points.length <= max) return points;
  const step = points.length / max;
  const out = [];
  for (let i = 0; i < max; i++) out.push(points[Math.floor(i * step)]);
  out.push(points[points.length - 1]);
  return out;
}
