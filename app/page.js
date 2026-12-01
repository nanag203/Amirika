"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Landing() {
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/dashboard");
    });
  }, [router]);

  return (
    <div className="hero">
      <div className="brand" style={{ fontSize: 22 }}>
        Amiri<span>ka</span>
      </div>
      <h1>
        Tu mmirika.
        <br />
        <span style={{ color: "var(--green)" }}>Free. Forever.</span>
      </h1>
      <p>Track your runs, walks and rides. Set goals, keep your streak, and get a nudge when you haven't moved today. No premium plan, no paywall.</p>

      <div className="stack" style={{ marginBottom: 32 }}>
        <Link href="/login?mode=signup" className="btn btn-primary">
          Create free account
        </Link>
        <Link href="/login" className="btn">
          I already have an account
        </Link>
      </div>

      <div className="card stack">
        <div className="feature">
          <span className="emoji">📍</span>
          <div>
            <strong>GPS tracking</strong>
            <span className="muted">Distance, pace, time and your route</span>
          </div>
        </div>
        <div className="feature">
          <span className="emoji">🔥</span>
          <div>
            <strong>Calories burned</strong>
            <span className="muted">Worked out from your weight and effort</span>
          </div>
        </div>
        <div className="feature">
          <span className="emoji">🎯</span>
          <div>
            <strong>Goals and streaks</strong>
            <span className="muted">Daily minutes, weekly kilometres, day streaks</span>
          </div>
        </div>
        <div className="feature">
          <span className="emoji">🔔</span>
          <div>
            <strong>Daily reminders</strong>
            <span className="muted">A push at 5pm if you haven't moved yet</span>
          </div>
        </div>
        <div className="feature">
          <span className="emoji">📶</span>
          <div>
            <strong>Data-light</strong>
            <span className="muted">Built to work well on mobile data</span>
          </div>
        </div>
      </div>
    </div>
  );
}
