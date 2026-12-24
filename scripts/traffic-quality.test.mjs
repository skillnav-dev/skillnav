import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, trafficEvent } from "../src/lib/traffic.mjs";
import { qualityReport } from "./lib/traffic-quality.mjs";

const chrome = "Mozilla/5.0 (Macintosh) Chrome/140 Safari/537.36";
for (const [ua, kind] of [
  ["Sogou web spider/4.0", "search"], ["bingbot/2.0", "search"],
  [chrome + " Bytespider", "ai"], [chrome + " PetalBot", "ai"],
  ["OAI-SearchBot", "ai"], ["ClaudeBot", "ai"], [chrome, "browser"],
  ["Mozilla/5.0 HeadlessChrome/140 Safari/537", "automation"],
  ["curl/8", "automation"], ["SkillNav-Monitor/1", "internal"], ["", "unresolved"],
]) test(ua || "empty UA", () => assert.equal(classify(ua)[0], kind));

const origin = "https://skillnav.dev";
const get = (headers = {}, path = "/skills") => new Request(origin + path,
  { headers: { "user-agent": chrome, ...headers } });
const html = new Response(null, { headers: { "content-type": "text/html; charset=utf-8" } });
test("internal wins even over crawler UA", () => {
  for (const marker of [{cookie:"foo=1; sn_internal=1"}, {"x-skillnav-internal":"1"}])
    assert.equal(trafficEvent(get({...marker, "user-agent":"Googlebot"}), html)[0], "internal");
});
test("exclude assets, admin, errors, prefetch, RSC", () => {
  assert.equal(trafficEvent(get(), html)[0], "browser");
  for (const h of [{rsc:"1"}, {purpose:"prefetch"}, {"sec-purpose":"prefetch;prerender"}])
    assert.equal(trafficEvent(get(h), html), undefined);
  for (const path of ["/admin","/api/a","/_next/static/a","/cdn-cgi/rum"])
    assert.equal(trafficEvent(get({}, path), html), undefined);
  for (const res of [new Response("css"),new Response(null,{status:404})])
    assert.equal(trafficEvent(get(), res), undefined);
});
test("signals require browser and same origin, never count internal", () => {
  const signal = extra => trafficEvent(new Request(origin + "/api/traffic/engaged", {
    method:"POST", headers:{origin, "sec-fetch-site":"same-origin", "user-agent":chrome,...extra}
  }), null, true);
  assert.equal(signal({})[0], "engaged");
  for (const h of [{origin:"https://example.com"}, {cookie:"sn_internal=1"}, {"user-agent":"Sogou web spider/4.0"}])
    assert.equal(signal(h), undefined);
});
const args = { accountId:"test",apiToken:"test",endAt:Date.parse("2026-12-14T00:00:00+08:00") };
const rows = Array.from({length:7}, (_,daynum)=>({daynum,kind:"search",agent:"Sogou",hits:"4",region:"SG"}));
const send = data => async (_, {body}) => {
  assert.ok(body.includes(">= " + Date.parse("2026-12-07T00:00:00+08:00")/1000));
  assert.ok(body.includes("< " + args.endAt/1000));
  return Response.json({data});
};
test("weighted totals, Singapore and exclusions stay separate", async () => {
  const r = await qualityReport(args,send([...rows,
    {...rows[0],region:"other"}, {...rows[0],kind:"internal",agent:"marked",hits:300}]));
  assert.equal(r.complete,true);
  assert.match(r.md,/Sogou \| 32 \| 28/);
  assert.match(r.md,/2026-12-07 至 2026-12-13/);
  assert.match(r.md,/已排除） \| 300/);
});
test("coverage and source failures", async () => {
  assert.equal((await qualityReport(args,send(rows.slice(1)))).complete,false);
  await assert.rejects(qualityReport(args,send([])));
  await assert.rejects(qualityReport(args,send([{...rows[0],hits:"bad"}])));
  await assert.rejects(qualityReport(args,async()=>new Response(null,{status:403})),/403/);
  await assert.rejects(qualityReport({}));
});

import { createInteractionGate } from "../src/lib/interaction.mjs";
test("one event per active tab, survives reload, sliding timeout", () => {
  let time = 100;
  const map = new Map();
  const storage = () => ({getItem: key => map.get(key), setItem: (key,v) => map.set(key,v)});
  const gate = createInteractionGate(storage, () => time);
  assert.equal(gate(), true);
  time += 1799999;
  assert.equal(gate(), false);
  const reload = createInteractionGate(storage, () => time);
  time += 10000;
  assert.equal(reload(), false);
  time += 1800000;
  assert.equal(reload(), true);
});
test("storage denied still deduplicates", () => {
  const gate = createInteractionGate(() => { throw new Error("blocked"); });
  assert.deepEqual([gate(),gate()],[true,false]);
});
