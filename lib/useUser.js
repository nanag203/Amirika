"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// Loads the signed-in user and their profile. Sends them to /login if signed out.
export function useUser({ redirect = true } = {}) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (u) => {
    const { data } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
    if (data) {
      setProfile(data);
    } else {
      // Safety net in case the signup trigger didn't run
      const fresh = { id: u.id, display_name: u.user_metadata?.display_name || u.email.split("@")[0] };
      const { data: created } = await supabase.from("profiles").upsert(fresh).select().single();
      setProfile(created || fresh);
    }
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user || null;
      if (!active) return;
      if (!u) {
        setLoading(false);
        if (redirect) router.replace("/login");
        return;
      }
      setUser(u);
      await loadProfile(u);
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [redirect, router, loadProfile]);

  const refreshProfile = useCallback(() => user && loadProfile(user), [user, loadProfile]);

  return { user, profile, setProfile, refreshProfile, loading };
}
