"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { queueActivity } from "@/lib/pending";
import RouteMap from "@/components/RouteMap";
import {
  ACTIVITY_TYPES,
  downsample,
  estimateCalories,
  formatDuration,
  formatKm,
  formatPace,
  haversine,
  paceFrom,
} from "@/lib/fitness";

const MAX_ACCURACY_M = 35; // ignore GPS fixes worse than this
const MIN_STEP_M = 4; // ignore tiny jitter while standing still

export default function TrackPage() {
  const router = useRouter();
  const { user, profile, loading } = useUser();

  const [type, setType] = useState("run");
  const [status, setStatus] = useState("idle"); // idle | running | paused | done
  const [elapsed, setElapsed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [gps, setGps] = useState({ accuracy: null, error: null });
  const [routePreview, setRoutePreview] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const statusRef = useRef("idle");
  const typeRef = useRef("run");
  const watchId = useRef(null);
  const timer = useRef(null);
  const wakeLock = useRef(null);
  const startedAt = useRef(null);
  const accumulatedMs = useRef(0);
  const segmentStart = useRef(null);
  const lastPoint = useRef(null);
  const points = useRef([]);
  const distRef = useRef(0);

  useEffect(() => {
    typeRef.current = type;
  }, [type]);

  // GPS
  const onPosition = useCallback((pos) => {
    const { latitude, longitude, accuracy } = pos.coords;
    setGps({ accuracy: Math.round(accuracy), error: null });
    if (statusRef.current !== "running") return;
    if (accuracy > MAX_ACCURACY_M) return;

    const p = { lat: latitude, lng: longitude, t: pos.timestamp };
    const last = lastPoint.current;
    if (last) {
      const d = haversine(last, p);
      const dt = (p.t - last.t) / 1000;
      if (d < MIN_STEP_M) return;
      if (dt > 0 && d / dt > ACTIVITY_TYPES[typeRef.current].maxSpeed) return; // GPS jump
      distRef.current += d;
      setDistance(distRef.current);
    }
    lastPoint.current = p;
    points.current.push(p);
    if (points.current.length % 5 === 0) setRoutePreview([...points.current]);
  }, []);

  const onGpsError = useCallback((err) => {
    const msg =
      err.code === 1
        ? "Location permission denied. Allow location for this site in your browser settings."
        : "Can't get GPS. Go outside or near a window.";
    setGps({ accuracy: null, error: msg });
  }, []);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGps({ accuracy: null, error: "This browser doesn't support GPS." });
      return;
    }
    watchId.current = navigator.geolocation.watchPosition(onPosition, onGpsError, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 20000,
    });
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      clearInterval(timer.current);
      releaseWakeLock();
    };
  }, [onPosition, onGpsError]);

  // Keep the screen on while tracking. Browsers pause GPS when the screen is off.
  async function requestWakeLock() {
    try {
      if ("wakeLock" in navigator) wakeLock.current = await navigator.wakeLock.request("screen");
    } catch {}
  }
  function releaseWakeLock() {
    try {
      wakeLock.current?.release();
    } catch {}
    wakeLock.current = null;
  }
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && statusRef.current === "running") requestWakeLock();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Timer
  function tick() {
    const running = statusRef.current === "running" && segmentStart.current ? Date.now() - segmentStart.current : 0;
    setElapsed((accumulatedMs.current + running) / 1000);
  }
  function startTimer() {
    clearInterval(timer.current);
    timer.current = setInterval(tick, 1000);
  }

  function setStatusBoth(s) {
    statusRef.current = s;
    setStatus(s);
  }

  // Controls
  function start() {
    startedAt.current = new Date();
    accumulatedMs.current = 0;
    segmentStart.current = Date.now();
    lastPoint.current = null;
    points.current = [];
    distRef.current = 0;
    setDistance(0);
    setElapsed(0);
    setRoutePreview([]);
    setStatusBoth("running");
    startTimer();
    requestWakeLock();
    if (navigator.vibrate) navigator.vibrate(150);
  }

  function pause() {
    accumulatedMs.current += Date.now() - segmentStart.current;
    segmentStart.current = null;
    setStatusBoth("paused");
    tick();
  }

  function resume() {
    segmentStart.current = Date.now();
    lastPoint.current = null; // don't count distance moved while paused
    setStatusBoth("running");
    startTimer();
    requestWakeLock();
  }

  function finish() {
    if (statusRef.current === "running") {
      accumulatedMs.current += Date.now() - segmentStart.current;
      segmentStart.current = null;
    }
    clearInterval(timer.current);
    setElapsed(accumulatedMs.current / 1000);
    setRoutePreview([...points.current]);
    setStatusBoth("done");
    releaseWakeLock();
    if (navigator.vibrate) navigator.vibrate([100, 60, 100]);
  }

  function discard() {
    if (!confirmingDiscard) {
      setConfirmingDiscard(true);
      return;
    }
    setConfirmingDiscard(false);
    setStatusBoth("idle");
    setElapsed(0);
    setDistance(0);
    setRoutePreview([]);
    points.current = [];
    distRef.current = 0;
  }

  async function save() {
    setSaving(true);
    setSaveError("");
    const duration_s = Math.round(accumulatedMs.current / 1000);
    const record = {
      user_id: user.id,
      type,
      started_at: startedAt.current.toISOString(),
      duration_s,
      distance_m: Math.round(distRef.current),
      calories: estimateCalories(type, distRef.current, duration_s, profile?.weight_kg),
      avg_pace_s_per_km: paceFrom(distRef.current, duration_s),
      route: downsample(points.current).map((p) => ({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })),
    };
    const { data, error } = await supabase.from("activities").insert(record).select("id").single();
    setSaving(false);
    if (error) {
      queueActivity(record);
      setSaveError("No network, so it's saved on your phone. It will upload next time you open Amirika.");
      setTimeout(() => router.push("/dashboard"), 2500);
      return;
    }
    router.push(`/activity/${data.id}`);
  }

  if (loading) return <div className="loading">Loading...</div>;

  const liveCalories = estimateCalories(type, distance, elapsed, profile?.weight_kg);
  const pace = paceFrom(distance, elapsed);
  const gpsClass = gps.error ? "" : gps.accuracy == null ? "" : gps.accuracy <= 20 ? "ok" : gps.accuracy <= MAX_ACCURACY_M ? "weak" : "";
  const gpsText = gps.error
    ? "No GPS"
    : gps.accuracy == null
    ? "Finding GPS..."
    : gps.accuracy <= 20
    ? `GPS strong (±${gps.accuracy}m)`
    : gps.accuracy <= MAX_ACCURACY_M
    ? `GPS okay (±${gps.accuracy}m)`
    : `GPS weak (±${gps.accuracy}m)`;

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <button className="btn btn-ghost" style={{ width: "auto", padding: "8px 0" }} onClick={() => (status === "idle" ? router.push("/dashboard") : null)} disabled={status === "running" || status === "paused"}>
          ← Back
        </button>
        <span className="gps">
          <span className={`gps-dot ${gpsClass}`} /> {gpsText}
        </span>
      </div>

      {gps.error && <div className="banner">{gps.error}</div>}

      {status === "idle" && (
        <>
          <h1 style={{ marginBottom: 16 }}>What are we doing?</h1>
          <div className="types" style={{ marginBottom: 24 }}>
            {Object.entries(ACTIVITY_TYPES).map(([key, t]) => (
              <button key={key} className={`type ${type === key ? "active" : ""}`} onClick={() => setType(key)}>
                <span className="emoji">{t.emoji}</span>
                {t.label}
              </button>
            ))}
          </div>
          <button className="btn btn-primary big-round" onClick={start} disabled={!!gps.error}>
            START
          </button>
          <p className="muted" style={{ textAlign: "center", marginTop: 20, lineHeight: 1.5 }}>
            Keep Amirika open on your screen while you move. Phones stop GPS when the screen goes off.
            {gps.accuracy == null && !gps.error && " Wait for the GPS dot to turn green for best accuracy."}
          </p>
        </>
      )}

      {(status === "running" || status === "paused") && (
        <>
          <p className="muted" style={{ textAlign: "center" }}>
            {ACTIVITY_TYPES[type].emoji} {status === "paused" ? "Paused" : ACTIVITY_TYPES[type].label}
          </p>
          <div className="tracker-time">{formatDuration(elapsed)}</div>
          <div className="tracker-big">
            <strong>{formatKm(distance)}</strong>
            <span>km</span>
          </div>
          <div className="grid2" style={{ marginBottom: 28 }}>
            <div className="stat">
              <strong>{formatPace(pace)}</strong>
              <span>avg pace /km</span>
            </div>
            <div className="stat">
              <strong>{liveCalories}</strong>
              <span>kcal</span>
            </div>
          </div>

          <div className="grid2">
            {status === "running" ? (
              <button className="btn btn-gold" onClick={pause}>
                ❚❚ Pause
              </button>
            ) : (
              <button className="btn btn-primary" onClick={resume}>
                ▶ Resume
              </button>
            )}
            <button className="btn btn-danger" onClick={finish}>
              ■ Finish
            </button>
          </div>

          {routePreview.length > 1 && (
            <div style={{ marginTop: 20 }}>
              <RouteMap points={routePreview} height={180} />
            </div>
          )}
        </>
      )}

      {status === "done" && (
        <>
          <h1 style={{ marginBottom: 4 }}>Ayekoo! 🎉</h1>
          <p className="muted" style={{ marginBottom: 18 }}>
            Well done. Here's your {ACTIVITY_TYPES[type].label.toLowerCase()}.
          </p>
          <div className="grid2" style={{ marginBottom: 14 }}>
            <div className="stat">
              <strong>{formatKm(distance)}</strong>
              <span>km</span>
            </div>
            <div className="stat">
              <strong>{formatDuration(elapsed)}</strong>
              <span>time</span>
            </div>
            <div className="stat">
              <strong>{formatPace(pace)}</strong>
              <span>avg pace /km</span>
            </div>
            <div className="stat">
              <strong>{liveCalories}</strong>
              <span>kcal</span>
            </div>
          </div>
          <div style={{ marginBottom: 18 }}>
            <RouteMap points={routePreview} />
          </div>

          {saveError && <div className="banner">{saveError}</div>}

          <div className="stack">
            <button className="btn btn-primary" onClick={save} disabled={saving || !!saveError}>
              {saving ? "Saving..." : "Save activity"}
            </button>
            <button className={`btn ${confirmingDiscard ? "btn-danger" : "btn-ghost"}`} onClick={discard} disabled={saving}>
              {confirmingDiscard ? "Tap again to discard for good" : "Discard"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
