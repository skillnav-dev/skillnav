import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {billing,comparePrices,extendHistory} from "./lib/price-window.mjs";
import {buildDigest} from "./site-digest.mjs";
import {correctedBrief} from "../src/lib/price-brief.mjs";
const zero = {prompt:"0",completion:"0"};
test("request, media, missing and tiny prices never imply free access",()=>{
  assert.equal(billing(zero).isFree,true);
  assert.deepEqual(billing({...zero,request:"0.1"}),{isFree:false,requestUsd:0.1,promptPerMillion:0,completionPerMillion:0});
  for(const p of [{...zero,image:"0.3"},{...zero,request:null},{...zero,completion:null},{...zero,prompt:""},{...zero,prompt:-1}])
    assert.equal(billing(p),null);
  assert.equal(billing({...zero,prompt:"1e-12"}).isFree,false);
});
const quote=(id,n)=>({id,promptPerMillion:n,completionPerMillion:2});
const old={updatedAt:"2026-12-26T15:45Z",models:[quote("a",1),quote("a:tee",3),quote("c",3)]};
const next={updatedAt:"2026-12-26T16:01Z",models:[quote("a",2),quote("b",4),quote("a:tee",3)]};
const history=extendHistory([],old,next);
test("Beijing midnight, id and variant matching, gaps, same day retries and request fees",()=>{
  assert.deepEqual(history,[{from:"2026-12-26",to:"2026-12-27",compared:2,changes:[{id:"a",prices:[1,2,2,2]}]}]);
  assert.equal(extendHistory(history,old,next),history);
  assert.equal(comparePrices(next,next),null);
  assert.equal(comparePrices(old,{...next,updatedAt:"2026-12-29"}),null);
  assert.equal(comparePrices(old,{...next,models:[{...quote("a",3),requestUsd:1}]}),null);
});
test("price-only brief gives one concrete example without duplicate copy or fake changes",()=>{
  const now=new Date("2026-12-28T02:01Z");
  const brief=buildDigest(now,[],next,history);
  assert.equal(brief.title,"1 条模型报价有变化");
  assert.equal(brief.content_md.split("输入 $1 → $2").length,2);
  assert.equal(buildDigest(now,[],next,[{...history[0],changes:[]}]).title,"可比模型报价未变");
  assert.equal(correctedBrief(brief,history),brief);
  const manual={brief_date:"2026-12-28",content_md:"### [模型价格速览](/models)"};
  assert.equal(correctedBrief(manual,history),manual);
});
test("snapshot consistency",()=>{
  const load=file=>JSON.parse(readFileSync(new URL("../src/data/"+file+".json",import.meta.url)));
  const {models}=load("models-pricing");
  assert.equal(new Set(models.map(m=>m.id)).size,models.length);
  for(const m of models)assert.equal(m.isFree,!m.requestUsd&&m.promptPerMillion===0&&m.completionPerMillion===0,m.id);
  for(const row of load("price-history")){
    assert.ok(row.compared>=row.changes.length);
    assert.equal(Date.parse(row.to)-Date.parse(row.from),86400000);
  }
});
