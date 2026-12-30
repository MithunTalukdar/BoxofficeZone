import test from "node:test";
import assert from "node:assert/strict";
import { resolveStream, streamProblem, setupIssues, type Stream } from "../src/lib/festival-setup";
import { screenForBooking } from "../src/lib/server/external-screening";

const windowUTC={starts:"2032-02-01T10:00:00Z",expires:"2032-02-01T14:00:00Z"};
const samples:Stream[]=[
  {provider:"YouTube",url:"https://youtu.be/abcdef12345"},
  {provider:"Vimeo",url:"https://vimeo.com/123456/secret12?share=copy"},
  {provider:"Zoom",url:"https://studio.zoom.us/j/123456789"},
  {provider:"Google Meet",url:"https://meet.google.com/abc-defg-hij"},
  {provider:"External link",url:"https://screening.example.invalid/abc"},
];
for(const [i,link] of samples.entries()) test(link.provider+" validation and embedding",()=>{
  assert.equal(streamProblem({...link,...windowUTC}),"");
  assert.equal(!!resolveStream(link).embed,i<2);
  for (const url of ["javascript:alert(1)","https://name:password@host.test","http://video.example.invalid","bad link"]) assert.ok(resolveStream({...link,url}).error);
  if(i<4) assert.ok(resolveStream({...link,url:"https://youtube.com.invalid/watch?v=abcdef12345"}).error);
});
test("Vimeo privacy hash survives both supported URL forms",()=>{
  assert.equal(resolveStream(samples[1]).embed,"https://player.vimeo.com/video/123456?h=secret12");
  assert.equal(resolveStream({provider:"Vimeo",url:"https://player.vimeo.com/video/123456?h=secret12"}).embed,resolveStream(samples[1]).embed);
});
test("match by slot, reject ambiguity, early access, expiry and reversed windows",()=>{
  const slots=["11:00","12:00"].map(timingFrom=>({date:new Date("2032-02-01"),timingFrom}));
  const links=samples.slice(0,2).map((l,i)=>({...l,...windowUTC,dateIndexes:[i]}));
  const get=(time:string|null,now=windowUTC.starts)=>screenForBooking(links,slots,"2032-02-01",time,new Date(now));
  assert.equal(get("12:00"),links[1]);
  assert.equal(get(null),undefined);
  assert.equal(get("11:00","2032-02-01T09:59:59Z"),undefined);
  assert.equal(get("11:00",windowUTC.expires),undefined);
  assert.ok(streamProblem({...links[0],expires:windowUTC.starts}));
});
test("requirements follow format, eligibility and verification",()=>{
  const payload={name:"Festival",about:"Films",eventYearRunning:"1",eventSubTypes:["Film Festival"],eventMode:"online",
    streamingPlatform:"external",externalStreamLinks:[{...samples[1],...windowUTC,dateIndexes:[0]}],onlineAgreementAccepted:true,
    eventDates:[{date:"2032-02-01",timingFrom:"11:00",timingTo:"12:00",timezone:"UTC"}],venues:[],
    submissionOpenDate:"2032-01-01",deadlines:[{title:"Final",date:"2032-01-15"}],notificationDate:"2032-01-16",resultDate:"2032-02-02",
    contactEmail:"owner@example.invalid",contactPhone:"",contactWebsite:"",categories:[],socialLinks:{}};
  const context={acceptsSubmissions:false,verified:true,hosted:false};
  assert.deepEqual(setupIssues(payload,context),[]);
  const physical={...payload,eventMode:"physical",externalStreamLinks:[],venues:[{name:"One",address:"Here",mapUrl:"",assignedDateIndexes:[0]}]};
  assert.deepEqual(setupIssues(physical,context),[]);
  assert.deepEqual(setupIssues(physical,{...context,acceptsSubmissions:true,verified:false}).map(i=>i.field),["verify","category-0"]);
  assert.ok(setupIssues({...payload,eventDates:[{...payload.eventDates[0],endDate:"2032-01-31"}]},context).length);
  assert.ok(setupIssues({...payload,externalStreamLinks:[]},context).some(i=>i.step==="setup"));
});
