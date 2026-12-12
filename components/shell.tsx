"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Grid2X2, Package, Upload, History, Menu, X, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useWorkspace } from "./workspace";

const navigation = [
  { name:"Dashboard", href:"/dashboard", icon:Grid2X2, links:[["Pricing overview","/dashboard"],["Margin settings","/dashboard#margin"]] },
  { name:"Catalogue", href:"/catalogue", icon:Package, links:[["All products","/catalogue"],["Needs review","/catalogue?filter=Review"]] },
  { name:"Import data", href:"/import", icon:Upload, links:[["Upload CSVs","/import"],["Import results","/import#results"]] },
  { name:"Decisions", href:"/decisions", icon:History, links:[["Accepted","/decisions?status=accepted"],["Rejected","/decisions?status=rejected"]] }
];

export function Shell({children}:{children:ReactNode}) {
  const path = usePathname();
  const {user} = useWorkspace();
  const [mobile,setMobile] = useState(false);
  const [open,setOpen] = useState("");
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    function close(event:PointerEvent) { if (!header.current?.contains(event.target as Node)) { setOpen(""); setMobile(false); } }
    document.addEventListener("pointerdown",close);
    return () => document.removeEventListener("pointerdown",close);
  },[]);
  const close = () => { setOpen(""); setMobile(false); };
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top" ref={header} onKeyDown={event=>{
      if(event.key === "Escape") {
        const id = open || (mobile ? "mobile" : "");
        if(id) document.getElementById(`toggle-${id}`)?.focus();
        close();
      }
    }}>
      <div className="top-inner">
        <Link href="/" className="brand" onClick={close}><img src="/pricecue-mark.webp" alt="" width="34" height="34"/>PriceCue<span className="brand-dot">.</span></Link>
        <nav aria-label="Main navigation" className={mobile ? "nav mobile-open" : "nav"} id="main-navigation">
          {navigation.map(({name,href,icon:Icon,links})=><div className={path.startsWith(href) ? "nav-item active" : "nav-item"} key={href}>
            <Link onClick={close} href={href} aria-current={path === href ? "page" : undefined}><Icon size={15}/>{name}</Link>
            <button id={`toggle-${href}`} className="chevron" aria-label={`${name} subpages`} aria-expanded={open===href} aria-controls={`menu-${href}`} onClick={()=>setOpen(open===href ? "" : href)}><ChevronDown size={13}/></button>
            {open===href && <div className="dropdown" id={`menu-${href}`}>{links.map(([label,to])=><Link key={to} href={to} onClick={close}>{label}<ArrowUpRight size={13}/></Link>)}</div>}
          </div>)}
        </nav>
        <div className="top-actions">
          <Link href={user ? "/account" : "/login"} onClick={close} className="button small secondary"><UserRound size={15}/>{user ? "Account" : "Log in"}</Link>
          <button id="toggle-mobile" className="icon-button mobile-toggle" aria-label={mobile?"Close menu":"Open menu"} aria-expanded={mobile} aria-controls="main-navigation" onClick={()=>{setMobile(!mobile);setOpen("");}}>{mobile?<X size={21}/>:<Menu size={21}/>}</button>
        </div>
      </div>
    </header>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer className="site-footer"><div className="container"><Link href="/">PriceCue</Link><span>Know which prices to change, and why.</span></div></footer>
  </>;
}
