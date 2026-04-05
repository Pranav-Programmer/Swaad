"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAgentSession, type AgentSession } from "@/lib/agentAuth";

export function useAgentAuth() {
  const router  = useRouter();
  const [session,  setSession]  = useState<AgentSession | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const s = getAgentSession();
    if (!s) {
      router.replace("/sgg-delivery-portal");
    } else {
      setSession(s);
      setChecking(false);
    }
  }, [router]);

  return { session, checking };
}
