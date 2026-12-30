"use client";

import { useEffect, useState } from "react";
import { resolveStream, type Stream } from "@/lib/festival-setup";

// The festival page carries no provider credentials or private screening URL.
// A refunded or expired booking cannot reopen a previously issued token.
export default function ExternalScreeningEntry({slug}:{slug:string}) {
  const [link,setLink]=useState<Stream|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [code,setCode]=useState("");
  const key="boz_screening_access_"+slug;
  useEffect(()=>{
    if (!link?.expires) return;
    const expire=()=>{
      if (Date.parse(link.expires!)<=Date.now()) { setLink(null); setError("The screening window has closed."); }
    };
    const timer=window.setInterval(expire,1000);
    return ()=>window.clearInterval(timer);
  },[link]);
  async function open() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const token=localStorage.getItem(key);
      if (!code.trim() && !token) {setError("Enter your booking reference.");return;}
      const res=await fetch("/api/v1/festivals/"+encodeURIComponent(slug)+"/screening-access",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(code.trim()?{bookingRef:code.trim()}:{accessToken:token}),
      });
      const json=await res.json();
      if(!res.ok) {setError(json.error?.message??"Access unavailable.");return;}
      localStorage.setItem(key,json.data.accessToken);
      setCode("");
      setLink(json.data.screening??null);
      if(!json.data.screening) setError("No screening is available for this ticket right now. Reopen during the access window.");
    } catch {setError("Unable to verify your ticket. Check your connection and browser storage.");}
    finally {setBusy(false);}
  }
  const embed=link && resolveStream(link).embed;
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    const showScreening=()=>{if (window.location.hash==="#screening") setExpanded(true);};
    showScreening();
    window.addEventListener("hashchange",showScreening);
    return ()=>window.removeEventListener("hashchange",showScreening);
  },[]);
  return <details id="screening" className="mb-4 text-white text-sm" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary className="cursor-pointer font-bold">Access online screening</summary>
    {link?<div className="max-w-lg mt-3 space-y-3">
      <p>{link.instructions}</p>
      {embed?<iframe className="aspect-video w-full" title="Festival screening" src={embed} allow="fullscreen; encrypted-media"/>:
        <a className="underline" href={link.url} rel="noopener noreferrer" target="_blank">Join screening ↗</a>}
      <button type="button" onClick={()=>setLink(null)}>Close screening</button>
    </div>:<form className="flex gap-2 flex-wrap mt-3" onSubmit={e=>{e.preventDefault();void open();}}>
      <input type="text" autoComplete="off" value={code} aria-label="Booking reference" placeholder="Booking reference" onChange={e=>setCode(e.target.value)} className="rounded-md p-2 bg-slate-900 text-white"/>
      <button disabled={busy} type="submit" className="rounded-md px-3 py-2 bg-violet-700">{busy?"Checking…":"Verify or reopen"}</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </details>;
}
