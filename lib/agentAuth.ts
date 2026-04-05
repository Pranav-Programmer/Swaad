import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DeliveryAgent } from "@/types";

const AGENT_SESSION_KEY  = "sgg_agent_session";
const AGENT_SESSION_DURATION = 12 * 60 * 60 * 1000; // 12 hours

// ─── Session ──────────────────────────────────────────────────────────────────

export interface AgentSession {
  agentId:   string;
  agentName: string;
  phone:     string;
  expiresAt: number;
}

export function createAgentSession(agent: DeliveryAgent): void {
  if (typeof window === "undefined") return;
  const session: AgentSession = {
    agentId:   agent.id,
    agentName: agent.name,
    phone:     agent.phone,
    expiresAt: Date.now() + AGENT_SESSION_DURATION,
  };
  sessionStorage.setItem(AGENT_SESSION_KEY, JSON.stringify(session));
}

export function getAgentSession(): AgentSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(AGENT_SESSION_KEY);
    if (!raw) return null;
    const s: AgentSession = JSON.parse(raw);
    if (Date.now() > s.expiresAt) {
      sessionStorage.removeItem(AGENT_SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function isAgentAuthenticated(): boolean {
  return getAgentSession() !== null;
}

export function clearAgentSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(AGENT_SESSION_KEY);
}

// ─── Validate agent secret key ────────────────────────────────────────────────

export async function validateAgentKey(
  secretKey: string
): Promise<DeliveryAgent | null> {
  try {
    const q = query(
      collection(db, "deliveryAgents"),
      where("secretKey", "==", secretKey.trim()),
      where("isActive",  "==", true)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() } as DeliveryAgent;
  } catch {
    return null;
  }
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export async function fetchAllAgents(): Promise<DeliveryAgent[]> {
  const snap = await getDocs(collection(db, "deliveryAgents"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as DeliveryAgent[];
}

export async function createAgent(data: {
  name: string;
  phone: string;
  secretKey: string;
}): Promise<string> {
  // Check if secret key already exists
  const existing = await validateAgentKey(data.secretKey);
  if (existing) throw new Error("Secret key already in use by another agent.");

  const ref = await addDoc(collection(db, "deliveryAgents"), {
    name:      data.name.trim(),
    phone:     data.phone.trim(),
    secretKey: data.secretKey.trim(),
    isActive:  true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateAgent(
  id: string,
  data: Partial<{ name: string; phone: string; secretKey: string; isActive: boolean }>
): Promise<void> {
  await updateDoc(doc(db, "deliveryAgents", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAgent(id: string): Promise<void> {
  await deleteDoc(doc(db, "deliveryAgents", id));
}

export async function fetchAgentById(id: string): Promise<DeliveryAgent | null> {
  const snap = await getDoc(doc(db, "deliveryAgents", id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as DeliveryAgent;
}
