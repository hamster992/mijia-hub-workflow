"use strict";
// Offline teaching mock, never connects to a gateway or emits real commands.
const assert = require("node:assert/strict");
function demo() {
  let ready = false, writes = 0, used = false, authorization = null;
  const graph = {name:"Fictional sample",enabled:true,nodes:["input","condition"]};
  const out = {login(){ready=true}, probe(){if(!ready)throw Error("session invalid");return [graph.name]},
    prepare(baseline,candidate){if(!ready)throw Error("session invalid");return {baseline,candidate}},
    // Represents an already verified owner instruction in this OFFLINE mock only.
    approve(binding){if(!ready)throw Error("session invalid");authorization=Object.freeze({...binding});used=false},
    commit(binding){if(!ready||!authorization||used||JSON.stringify(binding)!==JSON.stringify(authorization))throw Error("not authorized");
      used=true;writes++;return "mock attempt only"},
    close(){ready=false;authorization=null}, count(){return writes}};
  return out;
}
const s=demo(), b={baseline:"synthetic baseline",candidate:"synthetic candidate"};
assert.throws(()=>s.probe());s.login();assert.equal(s.probe().length,1);
const p=s.prepare(b.baseline,b.candidate);assert.throws(()=>s.commit(p));s.approve(p);
assert.throws(()=>s.commit({...p,candidate:"different"}));assert.equal(s.count(),0);
s.commit(p);assert.equal(s.count(),1);assert.throws(()=>s.commit(p));s.close();
assert.throws(()=>s.commit(p));assert.throws(()=>s.probe());s.login();assert.throws(()=>s.commit(p));
console.log("Offline synthetic session tests passed; no live gateway access.");

