"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { disablePush, enablePush, isSubscribed, pushSupported } from "@/lib/push";

function ProfileForm() {
  const router = useRouter();
  const params = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const { user, profile, setProfile, loading } = useUser();

  const [form, setForm] = useState({ display_name: "", weight_kg: 70, daily_goal_minutes: 30, weekly_goal_km: 10 });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushErr, setPushErr] = useState("");

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || "",
        weight_kg: profile.weight_kg ?? 70,
        daily_goal_minutes: profile.daily_goal_minutes ?? 30,
        weekly_goal_km: profile.weekly_goal_km ?? 10,
      });
    }
  }, [profile]);

  useEffect(() => {
    isSubscribed().then(setPushOn).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setErr("");
    const update = {
      display_name: form.display_name.trim(),
      weight_kg: Number(form.weight_kg) || 70,
      daily_goal_minutes: parseInt(form.daily_goal_minutes, 10) || 30,
      weekly_goal_km: Number(form.weekly_goal_km) || 10,
    };
    const { data, error } = await supabase.from("profiles").update(update).eq("id", user.id).select().single();
    setSaving(false);
    if (error) return setErr(error.message);
    setProfile(data);
    if (welcome) router.replace("/dashboard");
    else setMsg("Saved ✅");
  }

  async function togglePush() {
    setPushBusy(true);
    setPushErr("");
    try {
      if (pushOn) {
        await disablePush();
        setPushOn(false);
      } else {
        await enablePush(user.id);
        setPushOn(true);
      }
    } catch (e) {
      setPushErr(e.message);
    } finally {
      setPushBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading || !profile) return <div className="loading">Loading...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>{welcome ? "Akwaaba! 🎉" : "Me"}</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        {welcome ? "Set your goals so Amirika can push you the right amount." : user.email}
      </p>

      <form onSubmit={save} className="card stack">
        <h2>Your details</h2>
        <div className="field">
          <label>Name</label>
          <input value={form.display_name} onChange={set("display_name")} required />
        </div>
        <div className="field">
          <label>Weight (kg), used to work out calories</label>
          <input type="number" inputMode="decimal" min="30" max="250" step="0.1" value={form.weight_kg} onChange={set("weight_kg")} />
        </div>

        <h2 style={{ marginTop: 8 }}>Your goals</h2>
        <div className="field">
          <label>Minutes of activity per day</label>
          <select value={form.daily_goal_minutes} onChange={set("daily_goal_minutes")}>
            {[10, 15, 20, 30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>{m} minutes</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Kilometres per week</label>
          <select value={form.weekly_goal_km} onChange={set("weekly_goal_km")}>
            {[5, 10, 15, 20, 30, 40, 50, 75, 100].map((k) => (
              <option key={k} value={k}>{k} km</option>
            ))}
          </select>
        </div>

        {err && <p className="error">{err}</p>}
        {msg && <p className="success">{msg}</p>}
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : welcome ? "Let's go" : "Save"}
        </button>
      </form>

      <div className="card stack">
        <div className="row">
          <div>
            <h2 style={{ marginBottom: 2 }}>Daily reminder</h2>
            <p className="muted">A push at 5pm if you haven't moved yet</p>
          </div>
          <button
            className={`btn ${pushOn ? "btn-primary" : ""}`}
            style={{ width: "auto", padding: "10px 16px" }}
            onClick={togglePush}
            disabled={pushBusy}
          >
            {pushBusy ? "..." : pushOn ? "On" : "Off"}
          </button>
        </div>
        {pushErr && <p className="error">{pushErr}</p>}
        {!pushSupported() && (
          <p className="muted">On iPhone: tap Share → Add to Home Screen, open Amirika from there, then turn this on.</p>
        )}
      </div>

      <button className="btn btn-danger" onClick={signOut}>
        Sign out
      </button>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="loading">Loading...</div>}>
      <ProfileForm />
    </Suspense>
  );
}
