"use client";

import { useEffect, useState, useRef } from "react";
import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  getDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export type KitchenStatus = "open" | "busy" | "closed";

// ─── Operating hours (IST) ────────────────────────────────────────────────────
const AUTO_OPEN_HOUR  = 10;
const AUTO_OPEN_MIN   = 30;  // 10:30 AM IST
const AUTO_CLOSE_HOUR = 22;
const AUTO_CLOSE_MIN  = 0;   // 10:00 PM IST

// ─── Get current IST time ─────────────────────────────────────────────────────
function getIST(): { hours: number; minutes: number; dateStr: string } {
  const now    = new Date();
  const utcMs  = now.getTime() + now.getTimezoneOffset() * 60000;
  const istMs  = utcMs + 5.5 * 60 * 60 * 1000;
  const ist    = new Date(istMs);
  return {
    hours:   ist.getHours(),
    minutes: ist.getMinutes(),
    // "YYYY-MM-DD" in IST — used to track whether today's auto-event already fired
    dateStr: `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(2, "0")}-${String(ist.getDate()).padStart(2, "0")}`,
  };
}

// ─── Firestore document shape ─────────────────────────────────────────────────
// config/kitchenStatus = {
//   status:           "open" | "busy" | "closed"
//   updatedBy:        "owner" | "auto"
//   lastAutoOpenDate: "YYYY-MM-DD"   ← IST date auto-open last fired
//   lastAutoCloseDate:"YYYY-MM-DD"   ← IST date auto-close last fired
//   updatedAt:        Timestamp
// }

const REF = () => doc(db, "config", "kitchenStatus");

// ─── Write status to Firestore ────────────────────────────────────────────────
export async function setKitchenStatus(
  status: KitchenStatus,
  by: "owner" | "auto",
  extraFields?: Record<string, string>
): Promise<void> {
  await setDoc(
    REF(),
    {
      status,
      updatedBy:  by,
      updatedAt:  serverTimestamp(),
      ...(extraFields ?? {}),
    },
    { merge: true }
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useKitchenStatus() {
  const [status,  setStatus]  = useState<KitchenStatus>("open");
  const [loading, setLoading] = useState(true);

  // Listen to Firestore in real-time
  useEffect(() => {
    const unsub = onSnapshot(
      REF(),
      (snap) => {
        if (snap.exists()) setStatus(snap.data().status ?? "open");
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsub;
  }, []);

  return {
    status,
    loading,
    isOpen:   status === "open",
    isBusy:   status === "busy",
    isClosed: status === "closed",
    canOrder: status === "open" || status === "busy",
  };
}

// ─── Scheduler — run this ONCE on the admin dashboard ────────────────────────
// Checks every 30 seconds whether an auto-open or auto-close should fire.
// Uses the `lastAutoOpenDate` / `lastAutoCloseDate` fields in Firestore to
// ensure each event fires only ONCE per calendar day (IST), regardless of
// how many times the page refreshes or how many browser tabs are open.

export function useKitchenScheduler() {
  const checkedRef = useRef(false);

  async function runCheck() {
    const { hours, minutes, dateStr } = getIST();
    const totalMins = hours * 60 + minutes;

    const openMins  = AUTO_OPEN_HOUR  * 60 + AUTO_OPEN_MIN;   // 630
    const closeMins = AUTO_CLOSE_HOUR * 60 + AUTO_CLOSE_MIN;  // 1320

    let snap: Awaited<ReturnType<typeof getDoc>>;
    try {
      snap = await getDoc(REF());
    } catch {
      return; // Firestore read failed — skip this tick
    }

    const data = snap.exists() ? (snap.data() as Record<string, string>) : {};
    const lastAutoOpenDate  = data?.lastAutoOpenDate  ?? "";
    const lastAutoCloseDate = data?.lastAutoCloseDate ?? "";

    // ── Auto-OPEN at 10:30 AM ──────────────────────────────────────────────
    // Fire if: current time >= 10:30 AND today's auto-open hasn't fired yet
    if (
      totalMins >= openMins &&
      totalMins < closeMins &&       // within daytime window
      lastAutoOpenDate !== dateStr   // hasn't fired today
    ) {
      await setKitchenStatus("open", "auto", { lastAutoOpenDate: dateStr });
      console.log(`[Kitchen Scheduler] Auto-opened at ${dateStr} 10:30 AM IST`);
      return;
    }

    // ── Auto-CLOSE at 10:00 PM ─────────────────────────────────────────────
    // Fire if: current time >= 22:00 AND today's auto-close hasn't fired yet
    if (
      (totalMins >= closeMins || totalMins < openMins) && // nighttime window
      lastAutoCloseDate !== dateStr                        // hasn't fired today
    ) {
      await setKitchenStatus("closed", "auto", { lastAutoCloseDate: dateStr });
      console.log(`[Kitchen Scheduler] Auto-closed at ${dateStr} 10:00 PM IST`);
    }
  }

  useEffect(() => {
    // Run immediately on mount
    runCheck();

    // Then every 30 seconds
    const interval = setInterval(runCheck, 30_000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
