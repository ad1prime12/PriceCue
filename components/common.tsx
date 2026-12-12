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
  const {workspace} = useWorkspace();
  return <div className="workspace-switch">
    <div className="workspace-label"><Database size={15}/> {workspace.title} <span>Cloud</span></div>
  </div>;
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
