"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { type Command, type Workspace, emptyWorkspace } from "@/lib/pricing";

type Cloud = {user:string; workspace:Workspace; version:number};
type Store = {
  workspace:Workspace;
  pending:boolean;
  user:string|null;
  error:string;
  saving:boolean;
  save:(command:Command)=>Promise<void>;
};
const Context = createContext<Store|null>(null);

export function WorkspaceProvider({children}:{children:ReactNode}) {
  const [cloud,setCloud] = useState<Cloud|null>(null);
  const [pending,setPending] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [empty] = useState(emptyWorkspace);
  const writing = useRef(false);

  useEffect(()=>{
    const controller = new AbortController();
    fetch("/api/workspace",{cache:"no-store",signal:controller.signal}).then(async response=>{
      if (response.status===401) {
        location.replace("/login");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your workspace.");
      if (!controller.signal.aborted) setCloud(data);
    }).catch(failure=>{
      if (!controller.signal.aborted) setError(failure.message || "Could not load your workspace.");
    }).finally(()=>{
      if (!controller.signal.aborted) setPending(false);
    });
    return ()=>controller.abort();
  },[]);

  async function save(command:Command) {
    if (!cloud || pending || writing.current) throw new Error("Your workspace is not ready. Refresh and try again.");
    writing.current = true;
    setSaving(true);
    try {
      const response = await fetch("/api/workspace",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({command,version:cloud.version})
      });
      if (response.status===401) {
        location.replace("/login");
        throw new Error("Your session ended. Sign in again to save changes.");
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your changes.");
      setCloud(data);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return <Context.Provider value={{workspace:cloud?.workspace ?? empty,pending,user:cloud?.user ?? null,error,saving,save}}>{children}</Context.Provider>;
}

export function useWorkspace() {
  return useContext(Context)!;
}
