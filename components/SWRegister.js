"use client";

import { useEffect } from "react";
import { registerServiceWorker } from "@/lib/push";

export default function SWRegister() {
  useEffect(() => {
    registerServiceWorker().catch(() => {});
  }, []);
  return null;
}
