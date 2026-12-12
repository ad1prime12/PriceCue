"use client";

import Link from "next/link";
import { ArrowUpRight, ArrowDownRight, CircleMinus, CircleHelp, Database, ArrowRight, PackageSearch } from "lucide-react";
import { type Action } from "@/lib/pricing";
import { useWorkspace } from "./workspace";

export function Status({action}:{action:Action}) {
  const Icon = {Raise:ArrowUpRight,Lower:ArrowDownRight,Keep:CircleMinus,Review:CircleHelp}[action];
  return <span className={`badge ${action.toLowerCase()}`}><Icon size={13}/>{action}</span>;
}

export function WorkspaceTag() {
  const {workspace,mode,user,switchMode} = useWorkspace();
  const label = <><Database size={15}/> {workspace.title} <span>{mode==="cloud" ? "Cloud" : "Local"}</span></>;
  if (!user) return <div className="workspace-switch"><div className="workspace-label">{label}</div></div>;

  return <details className="workspace-switch">
    <summary>{label}</summary>
    <div className="dropdown">
      {(["cloud","local"] as const).map(option=><button
        type="button" key={option} disabled={option===mode}
        onClick={event=>{switchMode(option);event.currentTarget.closest("details")!.open=false;}}
      >{option==="cloud" ? "Cloud workspace" : "Local workspace"}</button>)}
    </div>
  </details>;
}

export function Empty({title,text,link,label}:{title:string;text:string;link?:string;label?:string}) {
  return <div className="panel empty"><PackageSearch size={28}/><h2>{title}</h2><p>{text}</p>{link && <Link className="button primary small" href={link}>{label}<ArrowRight size={15}/></Link>}</div>;
}

export function Loading() {
  return <div className="panel empty" role="status"><p>Loading your workspace…</p></div>;
}

export function Note({message,error=false}:{message:string;error?:boolean}) {
  return message ? <p className={error?"notice error":"notice success"} role={error?"alert":"status"}>{message}</p> : null;
}

export function PageHead({title,description,children}:{title:string;description:string;children?:React.ReactNode}) {
  const {error} = useWorkspace();
  return <><div className="page-head"><div><WorkspaceTag/><h1>{title}</h1><p>{description}</p></div>{children}</div><Note message={error} error/></>;
}
