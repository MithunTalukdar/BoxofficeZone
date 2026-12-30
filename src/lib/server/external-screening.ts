import { streamProblem, type Stream } from "@/lib/festival-setup";

export type ExternalLink = Stream & {dateIndexes:number[]};
type Slot = { date:Date|null; timingFrom:string|null };

// Match the actual booked showtime. A link assigned to a different showing
// on the same day must never win. Missing or ambiguous slots fail closed.
export function screenForBooking(links:ExternalLink[],slots:Slot[],day:string|null,time:string|null,now:Date) {
  const date=day?.slice(0,10);
  const indexes=slots.flatMap((s,i)=>s.date?.toISOString().slice(0,10)===date &&
    (!time || !s.timingFrom || s.timingFrom.slice(0,5)===time.slice(0,5))?[i]:[]);
  if (indexes.length!==1) return;
  const assigned=links.filter(l=>l.dateIndexes?.includes(indexes[0]));
  const candidates=assigned.length?assigned:links.filter(l=>l.dateIndexes?.length===0);
  return candidates.find(l=>!streamProblem(l) && Date.parse(l.starts!)<=now.getTime() && now.getTime()<Date.parse(l.expires!));
}
