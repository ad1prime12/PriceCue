"use client";

import Link from "next/link";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { ArrowRight, KeyRound, LogOut } from "lucide-react";
import { methods, supabaseKey, supabaseUrl } from "@/lib/auth-config";
import { Loading, Note } from "./common";
import { useWorkspace } from "./workspace";

const browser = () => createBrowserClient(supabaseUrl!,supabaseKey!);
function enterWorkspace() {
  sessionStorage.setItem("pricecue.mode","cloud");
  location.assign("/dashboard");
}

export function Login({callbackError}:{callbackError:boolean}) {
  const {user,pending} = useWorkspace();
  const [method,setMethod] = useState<"email"|"phone">(methods.email ? "email" : "phone");
  const [identity,setIdentity] = useState("");
  const [code,setCode] = useState("");
  const [sent,setSent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [error,setError] = useState(callbackError ? "Sign-in could not be completed. Try again." : "");
  const hasOtp = methods.email || methods.phone;
  const available = hasOtp || methods.google || methods.apple;
  const switchMethod = (next:"email"|"phone") => {setMethod(next);setIdentity("");setCode("");setSent(false);setError("");setNotice("");};

  async function oauth(provider:"google"|"apple") {
    setBusy(true);setError("");setNotice("");
    try {
      const {data,error} = await browser().auth.signInWithOAuth({
        provider,
        options:{redirectTo:`${location.origin}/auth/callback`,skipBrowserRedirect:true}
      });
      if (error) throw error;
      if (!data.url) throw new Error("Could not open the sign-in provider.");
      sessionStorage.setItem("pricecue.mode","cloud");
      location.assign(data.url);
    } catch (failure) {setError((failure as Error).message);setBusy(false);}
  }
  return <div className="container auth-page">
    <section className="panel auth-panel">
      <div className="metric-icon"><KeyRound size={21}/></div>
      <h1>Log in to PriceCue</h1>
      {pending ? <p role="status">Checking account…</p> : user ? <><p className="muted">Signed in as {user}.</p><Link href="/account" className="button primary">Open account <ArrowRight size={16}/></Link></> : <>
        {!available ? <p className="muted">Connect Supabase to sign in and save to your cloud workspace.</p> : <p className="muted">Access your saved catalogue and pricing decisions.</p>}
        {hasOtp && <>
          {methods.email && methods.phone && <div className="auth-methods"><button type="button" className={method==="email"?"button primary small":"button secondary small"} aria-pressed={method==="email"} disabled={busy} onClick={()=>switchMethod("email")}>Email</button><button type="button" className={method==="phone"?"button primary small":"button secondary small"} aria-pressed={method==="phone"} disabled={busy} onClick={()=>switchMethod("phone")}>Phone</button></div>}
          <form className="form-stack" onSubmit={async e=>{
            e.preventDefault();
            if (busy) return;
            setError("");
            setNotice("");
            setBusy(true);
            try {
              const db = browser();
              if (method === "email") {
                const {error} = await db.auth.signInWithOtp({
                  email:identity.trim(),
                  options:{emailRedirectTo:`${location.origin}/auth/callback`}
                });
                if (error) throw error;
                sessionStorage.setItem("pricecue.mode","cloud");
                setNotice("Sign-in link sent. Open it in this same browser.");
              } else {
                const phone = identity.trim().replace(/[\s()-]/g,"");
                if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
                  throw new Error("Enter your phone number with its country code.");
                }
                if (sent) {
                  const {data,error} = await db.auth.verifyOtp({phone,token:code.trim(),type:"sms"});
                  if (error) throw error;
                  if (!data.session) throw new Error("Request a new code and try again.");
                  enterWorkspace();
                } else {
                  const {error} = await db.auth.signInWithOtp({phone});
                  if (error) throw error;
                  setSent(true);
                }
              }
            } catch (failure) {
              setError(failure instanceof Error ? failure.message : "Could not sign in. Try again.");
            } finally {
              setBusy(false);
            }
          }}>
            {sent ? <><label htmlFor="auth-code">One-time code sent to {identity}</label><input id="auth-code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" value={code} onChange={e=>setCode(e.target.value)}/></> :
              <><label htmlFor="identity">{method==="email" ? "Email address" : "Phone number (with country code)"}</label><input id="identity" required type={method==="email"?"email":"tel"} autoComplete={method==="email"?"email":"tel"} placeholder={method==="email"?"you@example.com":"+919876543210"} value={identity} onChange={e=>setIdentity(e.target.value)}/></>}
            <button className="button primary" disabled={busy}>{busy ? "Please wait…" : sent ? "Verify code" : method === "email" ? "Send sign-in link" : "Send sign-in code"} <ArrowRight size={16}/></button>
            {sent && <button type="button" className="text-link" disabled={busy} onClick={()=>switchMethod(method)}>Use a different {method==="email"?"email":"phone number"} or request a new code</button>}
          </form>
        </>}
        {(methods.google || methods.apple) && <div className="form-stack social">
          {methods.google && <button disabled={busy} className="button secondary" onClick={()=>oauth("google")}>Continue with Google</button>}
          {methods.apple && <button disabled={busy} className="button secondary" onClick={()=>oauth("apple")}>Continue with Apple</button>}
        </div>}
        <Note message={notice}/>
        <Note message={error} error/>
        <Link href="/import" className="text-link auth-local">Import data without signing in <ArrowRight size={16}/></Link>
      </>}
    </section>
  </div>;
}

export function Account() {
  const {user,pending,error,switchMode} = useWorkspace();
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  return <div className="container auth-page">{pending ? <Loading/> :
    <section className="panel auth-panel"><h1>Account</h1><Note message={error || message} error/>
      {user ? <><p className="muted">{user}</p><div className="actions"><Link className="button primary" href="/dashboard" onClick={()=>switchMode("cloud")}>Open cloud workspace</Link><button disabled={busy} className="button secondary" onClick={async()=>{
        setBusy(true);
        try{const {error}=await browser().auth.signOut();if(error)throw error;sessionStorage.removeItem("pricecue.mode");location.assign("/");}catch(failure){setMessage((failure as Error).message);}finally{setBusy(false);}
      }}><LogOut size={15}/> Sign out</button></div></> : <Link className="button primary" href="/login">Log in <ArrowRight size={16}/></Link>}
    </section>}
  </div>;
}
