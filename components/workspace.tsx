"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { type Command, type Workspace, applyCommand, emptyWorkspace } from "@/lib/pricing";
import { authEnabled } from "@/lib/auth-config";

type Cloud = {user: string; workspace: Workspace; version: number};
type Mode = "local" | "cloud";
type Store = { workspace:Workspace; pending:boolean; mode:Mode; user:string|null; error:string; saving:boolean; switchMode:(mode:Mode)=>void; save:(command:Command)=>Promise<void> };
const Context = createContext<Store|null>(null);
const localKey = "pricecue.local.v1";

function readWorkspace(key:string, fallback:Workspace) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as Workspace : fallback;
  } catch { return fallback; }
}

export function WorkspaceProvider({children}:{children:ReactNode}) {
  const [local,setLocal] = useState(emptyWorkspace);
  const [cloud,setCloud] = useState<Cloud|null>(null);
  const [mode,setMode] = useState<Mode>("local");
  const [pending,setPending] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const writing = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLocal(readWorkspace(localKey,emptyWorkspace()));
    if (!authEnabled) { setPending(false); return; }
    fetch("/api/workspace",{cache:"no-store"}).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (result.user && !cancelled) {
        setCloud(result);
        if (sessionStorage.getItem("pricecue.mode") !== "local") setMode("cloud");
      }
    }).catch(failure => { if (!cancelled) setError(failure.message || "Could not load your account."); })
      .finally(() => { if (!cancelled) setPending(false); });
    return () => { cancelled = true; };
  }, []);

  function switchMode(next:Mode) {
    if (next === "cloud" && !cloud) return;
    sessionStorage.setItem("pricecue.mode",next);
    setMode(next);
  }

  async function save(command:Command) {
    if (pending || writing.current) throw new Error("Please wait for the current operation.");
    writing.current = true;
    setSaving(true);
    try {
      if (mode === "cloud" && cloud) {
        const response = await fetch("/api/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command,version:cloud.version})});
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        setCloud(result);
        return;
      }
      const updated = applyCommand(local,command);
      localStorage.setItem(localKey,JSON.stringify(updated));
      setLocal(updated);
    } finally { writing.current = false; setSaving(false); }
  }

  const workspace = mode === "cloud" && cloud ? cloud.workspace : local;
  return <Context.Provider value={{workspace,pending,mode,user:cloud?.user ?? null,error,saving,switchMode,save}}>{children}</Context.Provider>;
}

export function useWorkspace() {
  return useContext(Context)!;
}
