// Runs daily at 17:00 UTC (5pm in Ghana) via Vercel Cron.
// Sends a push to everyone with reminders on who hasn't logged an activity today.
import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const MESSAGES = [
  { title: "You haven't moved today 👀", body: "Even a 15-minute walk counts. Let's go!" },
  { title: "Your goal is waiting 🎯", body: "Tu mmirika! Get some minutes in before the day ends." },
  { title: "Don't break the streak 🔥", body: "One quick activity keeps it alive." },
  { title: "Time to move 💪🏾", body: "Your body will thank you tomorrow." },
];

export async function GET(request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:hello@amirika.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0); // Ghana is UTC+0

  const [{ data: subs, error: subErr }, { data: active, error: actErr }] = await Promise.all([
    db.from("push_subscriptions").select("*"),
    db.from("activities").select("user_id").gte("started_at", todayStart.toISOString()),
  ]);
  if (subErr || actErr) return Response.json({ error: (subErr || actErr).message }, { status: 500 });

  const movedToday = new Set((active || []).map((a) => a.user_id));
  let sent = 0, skipped = 0, removed = 0;

  for (const sub of subs || []) {
    if (movedToday.has(sub.user_id)) {
      skipped++;
      continue;
    }
    const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ ...msg, url: "/track" })
      );
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await db.from("push_subscriptions").delete().eq("id", sub.id);
        removed++;
      }
    }
  }

  return Response.json({ sent, skipped, removed });
}
