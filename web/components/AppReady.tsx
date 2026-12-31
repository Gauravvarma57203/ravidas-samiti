"use client";
import { useEffect } from "react";

// Lets the phone install the website as an app and show a short page when there is no internet.
export default function AppReady() {
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  return null;
}
