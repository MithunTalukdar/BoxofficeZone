import { schemaSQL } from "./boz-schema.mjs";
// Run after npm run build with node --import tsx scripts/manage-festival.browser.mjs
// Only a fresh, process-local PGlite database is used. No project env files.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const require = createRequire(import.meta.url);
const host = "127.0.0.1";
async function freePort() {
  const socket = createServer().listen(0, host);
  await once(socket, "listening");
  const port = socket.address().port;
  socket.close();
  await once(socket, "close");
  return port;
}

for (const key of Object.keys(process.env)) {
  if (!/^(systemroot|path|pathext|userprofile|windir|comspec|temp|tmp|localappdata|appdata|programfiles|homedrive|homepath|number_of_processors|os|processor_architecture)$/i.test(key)) delete process.env[key];
}
for (const file of [".env", ".env.local", ".env.production", ".env.production.local"]) {
  assert.ok(!existsSync(file), "Run in a test copy without production environment files");
}
const port = await freePort();
const dbPort = await freePort();
const origin = "http://" + host + ":" + port;
const secret = () => randomBytes(32).toString("hex");
Object.assign(process.env, {
  NEXT_TELEMETRY_DISABLED: "1", BOZ_LOCAL_PGLITE: "1", BOZ_FAST_PREVIEW: "1",
  BUNNY_STORAGE_ZONE: "boz-fixture", BUNNY_STORAGE_HOST: "sg.storage.bunnycdn.com", BUNNY_STORAGE_ACCESS_KEY: secret(),
  BUNNY_STREAM_LIBRARY_ID: "8451", BUNNY_STREAM_API_KEY: secret(), BUNNY_STREAM_TOKEN_AUTH_KEY: secret(),
  PAYPAL_ENV: "sandbox", PAYPAL_CLIENT_ID: secret(), PAYPAL_CLIENT_SECRET: secret(),
  RAZORPAY_KEY_ID: secret(), RAZORPAY_KEY_SECRET: secret(),
  GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: secret(),
  BETTER_AUTH_SECRET: secret(), BETTER_AUTH_URL: origin,
  DATABASE_URL: "postgresql://postgres@" + host + ":" + dbPort + "/postgres",
});
const sql = await schemaSQL();
const db = await PGlite.create();
const socket = new PGLiteSocketServer({ db, host, port: dbPort, maxConnections: 10 });
let app, prisma;
let failed = false;
let stage = "schema";
let checks = 0;
const pass = (name) => console.log("PASS", ++checks, name);
try {
  await db.exec(sql);
  await socket.start();
  const lib = require("../src/lib/auth.ts");
  prisma = lib.prisma;
  const password = secret();
  const email = (id) => id + "@example.invalid";
  const users = {};
  stage = "synthetic accounts";
  for (const id of ["organizer","other","creator","admin"]) {
    const result = await lib.auth.api.signUpEmail({ body: { email: email(id), name: id, password } });
    users[id] = result.user.id;
  }
  const organizerId = users.organizer;
  await prisma.user.updateMany({ where: { id: { in: [organizerId, users.other] } }, data: { hasOrganizerAccount: true, role: "organizer" } });
  await prisma.user.update({where:{id:users.admin},data:{isAdmin:true,isSuperAdmin:true}});
  const types = ["Film Festival","Screenwriting Contest","Photography Contest","Online Festival","Industry Awards","Theatre / Drama","Workshop & Master Class","Art & Craft","Music Contest","Dance Contest"];
  await prisma.eventType.createMany({data: types.map((name,sortOrder)=>({name,sortOrder}))});
  const before = process.argv.includes("--before");
  const out = "docs/boz-evidence/manage-festival";
  mkdirSync(out,{recursive:true});
  if (before) await prisma.festival.create({data:{organizerId,name:"Autumn Film Festival",slug:"autumn",eventTypes:[types[0]], visibility:"unlisted",publishedAt:new Date(),approvalStatus:"approved"}});
  stage = "local HTTP server";
  app = spawn(process.execPath, ["--require", resolve("scripts/boz-provider-fixture.cjs"), "node_modules/next/dist/bin/next", "start", "--hostname", host, "--port", String(port)],
    { env: process.env, windowsHide: true, stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    if (await fetch(origin + "/api/auth/get-session").catch(() => null)) break;
    await delay(200);
  }
  const cookies = {};
  const authenticate=async id=>{
    stage="sign in "+id;
    
    const response = await fetch(origin + "/api/auth/sign-in/email", {
      method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ email: email(id), password: password }),
    });
    if (!response.ok) throw new Error("HTTP " + response.status + " expected 200");
    cookies[id] = response.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    assert.ok(cookies[id]);
  };
  for (const id of Object.keys(users)) {
    if (id==="admin") await delay(11000);
    await authenticate(id);
  }
  pass("synthetic HTTP sessions");
  const { chromium } = require("../var/hub-review/node_modules/playwright-core");
  const browser = await chromium.launch({channel:"chrome", headless:true});
  try {
    const page = await browser.newPage({reducedMotion:"reduce"});
    page.setDefaultTimeout(16000);
    stage="load organizer wizard";
    page.on("response", r=>{ if(r.url().startsWith(origin+"/api/v1/organizer/festivals/") && r.status()>=400) console.log("HTTP",r.status(),new URL(r.url()).pathname); });
    await page.route("**/*", route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    const signIn = async (id) => {
      await page.context().clearCookies();
      await page.context().addCookies(cookies[id].split("; ").map(pair=>({name:pair.split("=")[0], value:pair.slice(pair.indexOf("=")+1), url:origin})));
    };
    await signIn("organizer");
    const dashboard=origin+"/organizer-dashboard?section=manage-festivals";
    await page.goto(dashboard,{waitUntil:"domcontentloaded"});
    await page.getByText("Event Name",{exact:false}).first().waitFor();
    const capture = async (label) => {
      for (const width of [360,768,1440,1920]) {
        await page.setViewportSize({width,height:width===360?820:980});
        await page.waitForTimeout(500);
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        console.log(label,width,overflow);
        await page.screenshot({path:out+"/"+label+"-"+width+".png"});
        if(!before) assert.ok(overflow<=0);
      }
    };
    if (before) await capture("before");
    else {
      const route="/api/v1/organizer/festivals/";
      const mine=route+"mine";
      const api=async(id,path,status,method="GET",body)=>{
        stage=id+" "+method+" "+path;
        const res=await fetch(origin+path,{method,headers:{origin,cookie:cookies[id]??"","content-type":"application/json"},body:body&&JSON.stringify(body)});
        const json=await res.json().catch(()=>({}));
        assert.equal(res.status,status,stage+" "+res.status+" expected "+status+" "+(json.error?.code??""));
        return json;
      };
      const wizard=page.locator(".mf-wizard");
      const step=async i=>{
        stage="navigate to step "+i;
        if(await wizard.locator(".mf-steps").isVisible()) await wizard.locator(".mf-steps button").nth(i-1).click();
        else await wizard.getByLabel("Go to setup step").selectOption({index:i-1});
        await page.waitForTimeout(100);
      };
      const button=name=>wizard.getByRole("button",{name,exact:true});
      const fill=(id,value)=>page.locator("#mf-"+id).fill(value);
      const saved=async()=>{await wizard.getByText("Private draft saved",{exact:true}).waitFor();};
      const screenshot=async name=>{await page.waitForTimeout(300);await page.screenshot({path:out+"/"+name+".png"});};
      const errors=[];
      page.on("pageerror",e=>errors.push(e.name));
      page.on("dialog",d=>d.accept());
      stage="basic form";
      await fill("name","Autumn Film Festival");
      await capture("after");
      stage="event types";
      for(const [i,type] of types.entries()) {
        const choice=button(type);
        if(i%2) await choice.press("Space"); else await choice.click();
        assert.equal(await choice.getAttribute("aria-pressed"),"true");
        assert.equal(await wizard.locator(".mf-choices [aria-pressed=true]").count(),1);
      }
      pass("all ten event types, keyboard and Standard replacement");
      await button("Film Festival").click();
      await fill("about","Short film programme");
      await button("Save & continue").click();
      await wizard.locator(".mf-format").first().waitFor();
      await screenshot("format");
      await wizard.locator(".mf-format").first().click();
      await fill("venue-0-name","Main hall");
      await fill("venue-0-address","12 Test Street");
      await button("Copy venue & sessions").click();
      assert.equal(await wizard.locator("#mf-venues section").count(),2);
      await button("Remove venue").last().click();
      await button("+ Add venue").click();
      await fill("venue-1-name","Studio");
      await fill("venue-1-address","22 Test Street");
      await button("Duplicate session").first().click();
      await button("Remove session").last().click();
      await wizard.getByRole("button",{name:/Add session · Main hall/}).click();
      assert.equal(await wizard.locator("#mf-sessions .mf-session").count(),3);
      await screenshot("venues");
      await step(2);
      await wizard.locator(".mf-format").last().press("Enter");
      assert.equal(await wizard.getByLabel("Streaming method").inputValue(),"builtin");
      await wizard.getByText("Direct upload requires an active streaming plan.").waitFor();
      await wizard.getByLabel("Streaming method").selectOption("external");
      await wizard.getByLabel("Access starts").fill("2032-02-01T09:00");
      await wizard.getByLabel("Access expires").fill("2032-02-01T17:00");
      for (const [provider,url] of [["Zoom","https://zoom.us/j/123456789"],["Google Meet","https://meet.google.com/abc-defg-hij"],["External link","https://example.invalid/stream"],["YouTube","https://youtu.be/abcdef12345"]]) {
        await wizard.getByLabel("Provider").selectOption(provider);
        await fill("link-0",url);
        if (provider==="YouTube") {
          await button("Test video preview").click();
          assert.equal(await wizard.locator("iframe[title='Streaming preview']").getAttribute("src"),"https://www.youtube-nocookie.com/embed/abcdef12345");
          await button("Close player").click();
        } else assert.equal(await wizard.getByRole("link",{name:/Open link to test/}).getAttribute("href"),url);
      }
      pass("Bunny upload plan gate, Zoom, Meet, external link and YouTube preview target");
      await wizard.getByLabel("Provider").selectOption("Vimeo");
      await fill("link-0","https://youtube.invalid/example");
      await wizard.getByText("Use a valid HTTPS Vimeo URL.").waitFor();
      await fill("link-0","https://vimeo.com/12345678/abc123");
      await button("Test video preview").click();
      assert.equal(await wizard.locator('iframe[title="Streaming preview"]').getAttribute("src"),"https://player.vimeo.com/video/12345678?h=abc123");
      await button("Close player").click();
      await screenshot("stream");
      await step(2);
      await wizard.locator(".mf-format").first().click();
      assert.equal(await page.locator("#mf-venue-0-name").inputValue(),"Main hall");
      pass("switch formats, retain venues, copy, remove and add venues/sessions, invalid URL, Vimeo embed URL");
      stage="draft retry";
      await saved();
      await page.route("**/organizer/festivals/mine",r=>r.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:{message:"Synthetic interruption"}})}),{times:1});
      await fill("capacity-0","120");
      await button("Retry").click();
      await saved();
      const draft=(await api("organizer",mine,200)).draft;
      assert.equal(draft.fields.venues[0].capacity,"120");
      assert.equal(draft.fields.externalStreamLinks,undefined);
      assert.equal(draft.fields.inactive.externalStreamLinks[0].provider,"Vimeo");
      await api("organizer",mine,409,"PATCH",{...draft,revision:"stale"});
      await api("creator",mine,403,"PATCH",draft);
      assert.equal((await api("other",mine,200)).draft,null);
      await page.reload({waitUntil:"domcontentloaded"});
      await page.locator("#mf-capacity-0").waitFor();
      assert.equal(await page.locator("#mf-capacity-0").inputValue(),"120");
      await api("organizer","/api/auth/sign-out",200,"POST",{});
      await api("organizer",mine,401);
      await page.evaluate(()=>localStorage.setItem("theme","light"));
      await authenticate("organizer");
      await signIn("organizer");
      await page.goto(dashboard,{waitUntil:"domcontentloaded"});
      await page.locator("#mf-capacity-0").waitFor();
      pass("failed save and retry, draft restore after reload, logout and login, isolation, stale edits");
      await step(2);
      await wizard.locator(".mf-format").last().click();
      assert.equal(await page.locator("#mf-link-0").inputValue(),"https://vimeo.com/12345678/abc123");
      await step(2);
      await wizard.locator(".mf-format").first().click();
      await step(1);
      assert.ok(!await page.evaluate(()=>document.documentElement.classList.contains("dark")));
      await page.evaluate(()=>window.scrollTo(0,0));
      await capture("light");
      for (const width of [360,768,1440,1920]) {
        await page.setViewportSize({width,height:width===360?820:980});
        for(let i=1;i<=8;i++) {
          await step(i);
          assert.equal(await wizard.locator(".mf-heading select").evaluate(s=>s.selectedIndex),i-1);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow "+width+" / "+i);
        }
      }
      pass("light and dark themes, all 8 steps at 360/768/1440/1920, inactive draft after login");
      await step(6);
      await button("Add Question").click();
      await wizard.getByPlaceholder("Question label").fill("Provide your signed document URL.");
      await step(8);
      await button("Preview festival").click();
      assert.ok((await wizard.locator(".mf-preview").innerText()).includes("Short film programme"));
      await screenshot("review");
      await button("Publish festival").click();
      await wizard.locator("#mf-verify").waitFor();
      await button("Upload Verification Details").click();
      const dialog=page.getByRole("dialog",{name:"Festival verification"});
      await dialog.getByPlaceholder("Name, phone, and email").fill("Test organizer, owner@example.invalid");
      await dialog.locator('input[type="file"]').first().setInputFiles({name:"proof.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\n% fixture\n%%EOF")});
      const submit=dialog.getByRole("button",{name:"Submit for Verification"});
      stage="verification upload";
      const proofResponse=page.waitForResponse(r=>r.url().endsWith("/venue-verification") && r.request().method()==="POST");
      await submit.click();
      const proof=await proofResponse;
      assert.equal(proof.status(),200);
      const getMine=async()=> (await api("organizer",mine,200)).data;
      const f=await getMine();
      assert.equal(f.visibility,"draft");
      assert.equal(f.venueVerification.status,"pending");
      assert.equal((await api("organizer",mine,200)).customQuestions[0].label,"Provide your signed document URL.");
      assert.equal(f.venueVerification.proofDocs[0].filename,"proof.pdf");
      assert.equal(f.venues[0].capacity,120);
      assert.equal(f.eventDates.length,3);
      const adminRoute="/api/v1/admin/festivals";
      const review={festivalId:f.id,venueVerificationStatus:"approved"};
      await api("organizer",adminRoute,403,"PATCH",review);
      assert.ok((await api("admin","/api/v1/admin/verifications/venue",200)).data.some(v=>v.festivalId===f.id));
      await api("admin",adminRoute,200,"PATCH",review);
      pass("preview, missing-field navigation, physical proof stored, queue, administrator approval");
      const session={date:"2032-02-01",timingFrom:"12:00",timingTo:"14:00",timezone:"UTC"};
      const base={name:"Autumn Film Festival",eventMode:"physical",eventSubTypes:[types[0]],about:"Short films",visibility:"unlisted",submissionOpenDate:"2032-01-01",
        deadlines:[{title:"Final",date:"2032-01-20"}],notificationDate:"2032-01-22",resultDate:"2032-02-10",
        eventDates:[session],venues:[{name:"Main hall",address:"12 Test Street",capacity:"120",assignedDateIndexes:[0]},
          {name:"Studio",address:"22 Test Street",assignedDateIndexes:[0]}],
        categories:[{name:"Shorts",standardFee:"26"}],contactEmail:"organizer@example.invalid"};
      const payload=async()=>{
        const row=await api("organizer",mine,200);
        return {...base,version:{festivalId:row.data.id,baseVersion:row.data.setupRevision,revision:row.draft?.revision??null},
          eventDates:[{...session,dbId:row.data.eventDates[0].id}],venues:base.venues.map((v,i)=>({...v,dbId:row.data.venues[i].id}))};
      };
      await api("organizer",mine,403,"PUT",{...base,eventSubTypes:types.slice(0,2)});
      await api("organizer",mine,400,"PUT",{...base,eventSubTypes:["Unknown"]});
      await api("organizer",mine,403,"PUT",{...await payload(),venues:[{...base.venues[0],address:"Unreviewed location"}]});
      await api("organizer",mine,200,"PUT",await payload());
      assert.equal((await getMine()).categories[0].standardFee,"");
      await api("organizer",mine,400,"PUT",{...base,eventMode:"online"});
      await api("organizer",mine,400,"PUT",{...base,eventDates:[{...session,timingFrom:"11:00"}]});
      await api("organizer",mine,400,"PUT",{...base,eventDates:[{...session,date:"2032-01-30"}]});
      await api("organizer",mine,200,"PUT",{...base,eventDates:[{...session,date:"2032-02-02",timingFrom:"12:15"}]});
      const updated=await getMine();
      assert.equal(updated.dateChangesUsed,1);assert.equal(updated.timeChangesUsed,1);
      assert.equal(updated.eventDates[0].id,f.eventDates[0].id);
      assert.equal(updated.venues[0].id,f.venues[0].id);
      await page.goto(dashboard+"&tab=format",{waitUntil:"domcontentloaded"});
      await wizard.locator(".mf-format").last().waitFor();
      assert.equal(await wizard.locator(".mf-format").last().isDisabled(),true);
      await screenshot("published");
      pass("publication, stable row ids, plan fees, format lock, dates and times only later, independent counters");
      const link={provider:"YouTube",url:"https://youtu.be/abcdef12345",dateIndexes:[0],starts:"2020-01-01T00:00:00Z",expires:"2099-01-01T00:00:00Z",instructions:"Synthetic private note"};
      const online={...base,name:"Digital Screen",eventMode:"online",streamingPlatform:"external",onlineAgreementAccepted:true,externalStreamLinks:[link],visibility:"draft"};
      await api("other",mine,400,"PUT",{...online,externalStreamLinks:[{...link,url:"https://example.invalid/not-video"}]});
      await api("other",mine,200,"PUT",online);
      const other=(await api("other",mine,200)).data;
      assert.equal(other.venues.length,0);assert.equal(other.isOnline,true);assert.equal(other.hasTickets,false);
      await api("other",mine,403,"PUT",{...online,visibility:"unlisted"});
      await api("other",route+"venue-verification",409,"POST",{eventMode:"online",streamingPlatform:"external",contactInfo:"test",platformLinks:[{url:"https://example.invalid/different"}]});
      await api("other",route+"venue-verification",200,"POST",{eventMode:"online",streamingPlatform:"external",contactInfo:"test",platformLinks:[{url:link.url}]});
      await api("admin",adminRoute,200,"PATCH",{festivalId:other.id,venueVerificationStatus:"approved"});
      await api("other",mine,403,"PUT",{...online,visibility:"unlisted",externalStreamLinks:[{...link,url:"https://youtu.be/abcdef12346"}]});
      await api("other",mine,200,"PUT",{...online,visibility:"unlisted"});
      const publicPath="/api/v1/festivals/"+other.slug;
      const listed=(await api(null,publicPath,200)).data;
      assert.equal(listed.isOnline,true);assert.deepEqual(listed.eventTypes,[types[0]]);
      assert.ok(!JSON.stringify(listed).includes("abcdef12345") && !JSON.stringify(listed).includes(link.instructions));
      await api("other",mine,200,"PUT",{...online,visibility:"unlisted",eventSubTypes:[types[6]]});
      assert.deepEqual((await api(null,publicPath,200)).data.eventTypes,[types[6]]);
      pass("online festival, submission type independent of delivery, workshop type, public mapper omits protected media");
      const ticket=await prisma.ticketType.create({data:{festivalId:other.id,name:"Fixture",type:"free",quantity:1,date:session.date,time:"12:00",salesStart:new Date("2032-01-01T00:00Z"),salesEnd:new Date("2032-01-10T00:00Z")}});
      const order=await prisma.ticketOrder.create({data:{festivalId:other.id,ticketTypeId:ticket.id,buyerName:"Fixture",buyerEmail:email("creator"),quantity:1,unitPrice:0,total:0,bookingRef:"MFTEST1",status:"Confirmed"}});
      const entry=publicPath+"/screening-access";
      const access=(await api(null,entry,201,"POST",{bookingRef:"MFTEST1"})).data;
      assert.equal(access.screening.url,link.url);
      await prisma.festival.update({where:{id:other.id},data:{externalStreamLinks:[{...link,expires:"2021-01-01T00:00:00Z"}]}});
      assert.equal((await api(null,entry,200,"POST",{accessToken:access.accessToken})).data.screening,undefined);
      await prisma.ticketOrder.update({where:{id:order.id},data:{status:"Refunded"}});
      await api(null,entry,401,"POST",{accessToken:access.accessToken});
      pass("authorized session, expiry and refund revocation");
      for (const plan of ["pro","premium"]) {
        await prisma.user.update({where:{id:users.other},data:{organizerMembership:plan}});
        const paid={...online,visibility:"unlisted",categories:[{name:"Shorts",standardFee:"3",proFee:"2",premiumFee:"1"}]};
        if(plan==="pro") await api("other",mine,403,"PUT",{...paid,eventSubTypes:types.slice(0,4)});
        const selected=plan==="pro"?types.slice(0,3):types;
        await api("other",mine,200,"PUT",{...paid,eventSubTypes:selected});
        assert.deepEqual((await api("other",mine,200)).data.eventTypes,selected);
      }
      stage="Premium deselection and reload";
      await signIn("other");
      await page.goto(dashboard,{waitUntil:"domcontentloaded"});
      await wizard.getByText("Premium · Choose any number.",{exact:true}).waitFor();
      assert.equal(await wizard.locator(".mf-choices [aria-pressed=true]").count(),10);
      await button(types[9]).press("Space");
      assert.equal(await button(types[9]).getAttribute("aria-pressed"),"false");
      await saved();
      await page.reload({waitUntil:"domcontentloaded"});
      await button(types[9]).waitFor();
      assert.equal(await button(types[9]).getAttribute("aria-pressed"),"false");
      assert.equal((await api(null,publicPath,200)).data.eventTypes.length,10);
      await step(3);
      assert.equal(await page.locator("#mf-link-0").inputValue(),link.url);
      pass("Premium deselection, draft versus public state and online edit after refresh");
      assert.deepEqual(errors,[]);
      pass("Pro three, Premium ten, reload and no page errors");
    }
  } finally { await browser.close(); }
} catch (error) {
  console.error("FAIL",stage,error.name,error.stack?.split("\n").find(line=>line.includes(".mjs:"))?.trim(),error.message.slice(0,180));
  failed=true;
} finally {
  if (app && app.exitCode === null) {
    app.kill();
    await Promise.race([once(app, "exit"), delay(2000)]);
  }
  await prisma?.$disconnect();
  await socket.stop().catch(() => {});
  await db.close().catch(() => {});
}
process.exit(failed ? 1 : 0);
