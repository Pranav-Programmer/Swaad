import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const SESSION_KEY = "sgg_admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours

// ─── Owner Key Validation ────────────────────────────────────────────────────
// Stores the owner key in Firestore under: config/ownerAuth { ownerKey: "..." }
// You must manually create this document in Firebase console before first login.

export async function validateOwnerKey(inputKey: string): Promise<boolean> {
  try {
    const docRef = doc(db, "config", "ownerAuth");
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      // Fallback: allow "sgg-admin-2024" as default key if doc not set up yet
      // CHANGE THIS in production by creating the Firestore document
      return inputKey === "sgg-admin-2024";
    }

    const data = snap.data();
    return data?.ownerKey === inputKey;
  } catch {
    // If Firebase read fails, fall back to env-based key
    return inputKey === (process.env.NEXT_PUBLIC_ADMIN_KEY || "sgg-admin-2024");
  }
}

// ─── Session Management ──────────────────────────────────────────────────────

export function createAdminSession(): void {
  if (typeof window === "undefined") return;
  const session = {
    authenticated: true,
    expiresAt: Date.now() + SESSION_DURATION,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function isAdminAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const session = JSON.parse(raw);
    if (!session.authenticated) return false;
    if (Date.now() > session.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearAdminSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_KEY);
}

export function refreshAdminSession(): void {
  if (!isAdminAuthenticated()) return;
  createAdminSession();
}
