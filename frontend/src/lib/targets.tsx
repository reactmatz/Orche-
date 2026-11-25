import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type TargetSummary } from "./api";

const KEY = "orche.activeTarget";

interface Ctx {
  targets: TargetSummary[];
  active: TargetSummary | null;
  loading: boolean;
  error: string | null;
  setActive: (id: string) => void;
  refresh: () => Promise<TargetSummary[]>;
}

const TargetContext = createContext<Ctx | null>(null);

export function TargetProvider({ children }: { children: ReactNode }) {
  const [targets, setTargets] = useState<TargetSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(() => {
    try { return localStorage.getItem(KEY); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    let list: TargetSummary[] = [];
    try {
      list = await api.targets();
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setTargets(list);
    setLoading(false);
    // Keep a valid active selection.
    setActiveId((cur) => (cur && list.some((t) => t.id === cur) ? cur : list[0]?.id ?? null));
    return list;
  }

  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    try { if (activeId) localStorage.setItem(KEY, activeId); else localStorage.removeItem(KEY); } catch { /* ignore */ }
  }, [activeId]);

  const active = targets.find((t) => t.id === activeId) ?? null;
  return (
    <TargetContext.Provider value={{ targets, active, loading, error, setActive: setActiveId, refresh }}>
      {children}
    </TargetContext.Provider>
  );
}

export function useTargets() {
  const ctx = useContext(TargetContext);
  if (!ctx) throw new Error("useTargets must be used inside TargetProvider");
  return ctx;
}
