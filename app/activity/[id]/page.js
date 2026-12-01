"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import RouteMap from "@/components/RouteMap";
import { ACTIVITY_TYPES, formatDuration, formatKm, formatPace } from "@/lib/fitness";

export default function ActivityPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading } = useUser();
  const [activity, setActivity] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!user || !id) return;
    supabase
      .from("activities")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setActivity(data);
        else setNotFound(true);
      });
  }, [user, id]);

  async function remove() {
    await supabase.from("activities").delete().eq("id", id);
    router.replace("/dashboard");
  }

  if (loading || (!activity && !notFound)) return <div className="loading">Loading...</div>;
  if (notFound)
    return (
      <div className="loading stack">
        <p>Activity not found.</p>
        <Link href="/dashboard" className="btn">Back home</Link>
      </div>
    );

  const t = ACTIVITY_TYPES[activity.type] || ACTIVITY_TYPES.run;
  const when = new Date(activity.started_at);

  return (
    <div>
      <Link href="/dashboard" className="muted">← Home</Link>
      <h1 style={{ margin: "14px 0 4px" }}>
        {t.emoji} {formatKm(activity.distance_m)} km {t.label.toLowerCase()}
      </h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        {when.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} at{" "}
        {when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
      </p>

      <div style={{ marginBottom: 14 }}>
        <RouteMap points={activity.route} />
      </div>

      <div className="grid2" style={{ marginBottom: 20 }}>
        <div className="stat">
          <strong>{formatKm(activity.distance_m)}</strong>
          <span>km</span>
        </div>
        <div className="stat">
          <strong>{formatDuration(activity.duration_s)}</strong>
          <span>time</span>
        </div>
        <div className="stat">
          <strong>{formatPace(activity.avg_pace_s_per_km)}</strong>
          <span>avg pace /km</span>
        </div>
        <div className="stat">
          <strong>{activity.calories}</strong>
          <span>kcal</span>
        </div>
      </div>

      {!confirming ? (
        <button className="btn btn-ghost" onClick={() => setConfirming(true)}>
          Delete activity
        </button>
      ) : (
        <div className="card stack">
          <p>Delete this activity for good?</p>
          <div className="grid2">
            <button className="btn" onClick={() => setConfirming(false)}>Keep it</button>
            <button className="btn btn-danger" onClick={remove}>Delete</button>
          </div>
        </div>
      )}
    </div>
  );
}
