import { useCallback, useEffect, useRef, useState } from "react";
import type { FestivalStep } from "@/lib/festival-setup";

type Version = { festivalId:string|null; baseVersion:number; revision:string|null };
const endpoint = "/api/v1/organizer/festivals/mine";

// The working copy and the published listing have separate lifecycles.
// Queue writes, skip superseded timers, and never acknowledge a newer edit
// just because an earlier request completed.
export function useFestivalDraft(enabled:boolean, step:FestivalStep, fields:object) {
  const version = useRef<Version>({festivalId:null,baseVersion:0,revision:null});
  const setVersion = useCallback((initial:Version)=>{ version.current=initial; },[]);
  const [status,setStatus] = useState<"idle"|"dirty"|"saving"|"saved"|"failed">("idle");
  const [error,setError] = useState("");
  const pending = useRef<Promise<boolean>>(Promise.resolve(true));
  const queued = useRef(0);
  const paused = useRef(false);
  const last = useRef("");
  const current = useRef("");
  const timer = useRef<number | undefined>(undefined);
  const fieldsSnapshot = enabled ? JSON.stringify(fields) : "";
  const snapshot = enabled ? JSON.stringify({step,fields}) : "";

  const saveDraft = useCallback((nextStep?:FestivalStep) => {
    window.clearTimeout(timer.current);
    if (!enabled || paused.current) return Promise.resolve(false);
    const data = nextStep ? JSON.stringify({...JSON.parse(snapshot),step:nextStep}) : snapshot;
    const fieldsOnly = JSON.stringify(JSON.parse(data).fields);
    const save = async () => {
      if (fieldsOnly===last.current && version.current.revision && !nextStep) {
        setStatus(current.current===fieldsOnly ? "saved":"dirty");
        return true;
      }
      setStatus("saving");
      try {
        const response=await fetch(endpoint,{method:"PATCH",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...version.current,...JSON.parse(data)})});
        const json=await response.json();
        if (!response.ok || !json.revision) throw new Error(json.error?.message || "Draft not saved.");
        version.current.revision=json.revision;
        last.current=fieldsOnly;
        setStatus(current.current===fieldsOnly ? "saved":"dirty");
        setError("");
        return true;
      } catch (e) {
        setStatus("failed");
        setError(e instanceof Error && !(e instanceof TypeError) ? e.message : "Connection lost. Your edits are still here.");
        return false;
      }
    };
    queued.current++;
    pending.current=pending.current.then(save,save).finally(()=>{queued.current--;});
    return pending.current;
  },[snapshot,enabled]);

  useEffect(()=>{
    if (!enabled || paused.current) return;
    current.current=fieldsSnapshot;
    if (!last.current) { last.current=fieldsSnapshot; return; }
    if (fieldsSnapshot===last.current && !queued.current) {setStatus("idle");setError("");return;}
    setStatus("dirty");
    timer.current=window.setTimeout(()=>void saveDraft(),1200);
    return ()=>window.clearTimeout(timer.current);
  },[enabled,fieldsSnapshot,saveDraft]);

  useEffect(()=>{
    if (!enabled) return;
    const unload=(e:BeforeUnloadEvent)=>{
      if (current.current!==last.current || paused.current || queued.current) { e.preventDefault(); e.returnValue=true; }
    };
    const leave=(e:Event)=>{
      if ((current.current!==last.current || paused.current || queued.current) && !window.confirm("Leave before saving finishes? Changes may be lost.")) e.preventDefault();
    };
    window.addEventListener("beforeunload",unload);
    window.addEventListener("festival-leave",leave);
    return ()=>{ window.removeEventListener("beforeunload",unload); window.removeEventListener("festival-leave",leave); };
  },[enabled]);

  async function beginCommit() {
    if (!enabled || paused.current) return false;
    paused.current=true;
    window.clearTimeout(timer.current);
    await pending.current;
    return true;
  }
  function endCommit(saved?:{id:string;setupRevision:number}) {
    paused.current=false;
    if (saved) {
      version.current={festivalId:saved.id,baseVersion:saved.setupRevision,revision:null};
      last.current="";
      setStatus("idle");
      setError("");
    } else setStatus("failed");
  }
  return {setVersion,getVersion:()=>version.current,saveDraft,beginCommit,endCommit,status,error};
}
