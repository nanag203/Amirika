"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { flushPending, pendingCount } from "@/lib/pending";
import GoalRing from "@/components/GoalRing";
import CountUp from "@/components/CountUp";
import { ACTIVITY_TYPES, calcStreak, dateKey, formatDuration, formatKm, formatPace, startOfWeek } from "@/lib/fitness";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { user, profile, loading } = useUser();
  const [activities, setActivities] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [synced, setSynced] = useState(0);

  useEffect(() => {
    if (!user) return;
    (async () => {
      if (pendingCount() > 0) setSynced(await flushPending());
      const since = new Date();
      since.setDate(since.getDate() - 90);
      const { data } = await supabase
        .from("activities")
        .select("id, type, started_at, duration_s, distance_m, calories, avg_pace_s_per_km")
        .eq("user_id", user.id)
        .gte("started_at", since.toISOString())
        .order("started_at", { ascending: false });
      setActivities(data || []);
      setFetching(false);
    })();
  }, [user]);

  const stats = useMemo(() => {
    const today = dateKey(new Date());
    const weekStart = startOfWeek();
    const todays = activities.filter((a) => dateKey(a.started_at) === today);
    const week = activities.filter((a) => new Date(a.started_at) >= weekStart);
    return {
      todayMinutes: Math.round(todays.reduce((s, a) => s + a.duration_s, 0) / 60),
      todayCalories: todays.reduce((s, a) => s + a.calories, 0),
      movedToday: todays.length > 0,
      weekKm: week.reduce((s, a) => s + Number(a.distance_m), 0) / 1000,
      weekCount: week.length,
      streak: calcStreak(activities),
      allKm: activities.reduce((s, a) => s + Number(a.distance_m), 0) / 1000,
    };
  }, [activities]);

  if (loading || !profile) return <div className="loading">Loading...</div>;

  const dailyGoal = profile.daily_goal_minutes || 30;
  const weeklyGoal = Number(profile.weekly_goal_km) || 10;
  const firstName = (profile.display_name || "").split(" ")[0];

  return (
    <div>
      <div className="row" style={{ marginBottom: 18 }}>
        <div>
          <p className="muted">{greeting()},</p>
          <h1>{firstName || "Champ"} 👋🏾</h1>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="streak">🔥{stats.streak}</div>
          <span className="muted" style={{ fontSize: 11 }}>day streak</span>
        </div>
      </div>

      {synced > 0 && <div className="banner">✅ Uploaded {synced} {synced === 1 ? "activity" : "activities"} saved while offline.</div>}

      {!fetching && !stats.movedToday && (
        <div className="banner">
          {stats.streak > 0
            ? `You haven't moved today. Don't lose your ${stats.streak}-day streak! 💪🏾`
            : `You haven't moved today. ${dailyGoal} minutes is all it takes. Let's go! 💪🏾`}
        </div>
      )}

      <div className="card">
        <div className="row" style={{ justifyContent: "space-around" }}>
          <GoalRing
            value={stats.todayMinutes}
            goal={dailyGoal}
            label={`${stats.todayMinutes}`}
            sub={`of ${dailyGoal} min today`}
          />
          <GoalRing
            value={stats.weekKm}
            goal={weeklyGoal}
            label={stats.weekKm.toFixed(1)}
            sub={`of ${weeklyGoal} km this week`}
            color="var(--gold)"
          />
        </div>
      </div>

      <div className="grid3" style={{ marginBottom: 14 }}>
        <div className="stat">
          <strong><CountUp value={stats.todayCalories} /></strong>
          <span>kcal today</span>
        </div>
        <div className="stat">
          <strong><CountUp value={stats.weekCount} /></strong>
          <span>this week</span>
        </div>
        <div className="stat">
          <strong><CountUp value={stats.allKm} /></strong>
          <span>km / 90 days</span>
        </div>
      </div>

      <Link href="/track" className="btn btn-primary" style={{ marginBottom: 14 }}>
        ▶ Start an activity
      </Link>

      <div className="card">
        <h2>Recent activity</h2>
        {fetching && <p className="muted">Loading...</p>}
        {!fetching && activities.length === 0 && (
          <p className="muted">Nothing yet. Your first run, walk or ride will show up here.</p>
        )}
        {activities.slice(0, 15).map((a) => {
          const t = ACTIVITY_TYPES[a.type] || ACTIVITY_TYPES.run;
          return (
            <Link href={`/activity/${a.id}`} key={a.id} className="activity">
              <div className="activity-emoji">{t.emoji}</div>
              <div className="activity-main">
                <strong>
                  {formatKm(a.distance_m)} km {t.label.toLowerCase()}
                </strong>
                <span className="muted">
                  {new Date(a.started_at).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })} ·{" "}
                  {formatDuration(a.duration_s)} · {formatPace(a.avg_pace_s_per_km)}/km
                </span>
              </div>
              <span className="muted">{a.calories} kcal</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
