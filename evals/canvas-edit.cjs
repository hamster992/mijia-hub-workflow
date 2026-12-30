"use strict";
// Fully synthetic editing model. Not an importable vendor backup.
const assert=require("node:assert/strict"),fs=require("node:fs"),{isDeepStrictEqual:same}=require("node:util");
const copy=structuredClone;
const node=(id,type,x,props,outputs,inputs={input:null})=>({id,type,cfg:{pos:{x,y:0,width:100,height:60},name:type,version:0},props,inputs,outputs});
const synthetic={rules:[
 {id:"DemoGraph",cfg:{id:"DemoGraph",enable:true,userData:{name:"Fictional A"}},nodes:[
 node("A","mockStart",0,{},{output:["B.input"]},{}),
 node("B","varGet",150,{scope:"global",id:"DemoGate",varType:"number",operator:"=",v1:1},{output:["C.input"],output2:[]}),
 node("C","delay",300,{timeout:1000},{output:["D.input"]}),
 node("D","varSetNumber",600,{scope:"DemoGraph",id:"DemoCount",elements:[{type:"const",value:"1"}]},{output:[]})
 ]},
 {id:"OtherGraph",cfg:{id:"OtherGraph",enable:true,userData:{name:"Fictional B"}},nodes:[
 node("P","varGet",0,{scope:"global",id:"DemoGate",varType:"number",operator:"=",v1:1},{output:[],output2:[]})
 ]}
],variableDefinitions:{global:{DemoGate:{type:"number",userData:{name:"Fictional condition"}}},DemoGraph:{DemoCount:{type:"number",userData:{name:"Fictional count"}}}}};
function refs(x,out=[]){if(!x||typeof x!=="object")return out;if(typeof x.scope==="string"&&typeof x.id==="string")out.push({scope:x.scope,id:x.id});for(const v of Object.values(x))refs(v,out);return out}
function validate(s){assert.ok(s&&Array.isArray(s.rules)&&s.rules.length&&s.variableDefinitions&&typeof s.variableDefinitions==="object");assert.equal(new Set(s.rules.map(g=>g.id)).size,s.rules.length);for(const g of s.rules){assert.ok(typeof g.id==="string"&&g.id&&g.cfg&&typeof g.cfg.enable==="boolean"&&Array.isArray(g.nodes));
 assert.equal(g.id,g.cfg.id);const ids=new Map(g.nodes.map(n=>[n.id,n]));assert.equal(ids.size,g.nodes.length);
 for(const n of g.nodes){assert.ok(typeof n.id==="string"&&n.id&&typeof n.type==="string"&&n.inputs&&n.outputs&&n.props&&n.cfg);for(const a of Object.values(n.outputs)){assert.ok(Array.isArray(a)&&new Set(a).size===a.length);for(const target of a){const i=target.lastIndexOf(".");assert.ok(i>0);const dst=ids.get(target.slice(0,i));assert.ok(dst&&Object.hasOwn(dst.inputs,target.slice(i+1)),"dangling edge or port")}}
  for(const r of refs(n.props)){assert.ok(r.scope==="global"||r.scope===g.id,"invalid local scope (synthetic convention)");assert.ok(s.variableDefinitions[r.scope]?.[r.id],"missing variable")}
  const p=n.cfg.pos;assert.ok([p.x,p.y,p.width,p.height].every(Number.isFinite)&&p.width>0&&p.height>0);
 }
 for(let i=0;i<g.nodes.length;i++)for(let j=i+1;j<g.nodes.length;j++){const a=g.nodes[i].cfg.pos,b=g.nodes[j].cfg.pos;assert.ok(!(a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height),"layout overlap")}
}}
function edges(g){return new Set(g.nodes.flatMap(n=>Object.entries(n.outputs).flatMap(([p,ts])=>ts.map(t=>n.id+"."+p+"->"+t))))}
function makeCandidate(base){const s=copy(base),g=s.rules[0];g.nodes=g.nodes.filter(n=>n.id!=="C");g.nodes.find(n=>n.id==="B").outputs.output=["E.input"];g.nodes.push(node("E","delay",300,{timeout:2000},{output:["F.input"]}),node("F","delay",450,{timeout:1000},{output:["D.input"]}));return s}
function fields(a,b,p=""){if(same(a,b))return [];if(a&&b&&typeof a==="object"&&typeof b==="object"&&!Array.isArray(a)&&!Array.isArray(b))return [...new Set([...Object.keys(a),...Object.keys(b)])].sort().flatMap(k=>fields(a[k],b[k],p?p+"."+k:k));return [{field:p,before:a===undefined?{missing:true}:a,after:b===undefined?{missing:true}:b}]}
function diff(base,after,approved){validate(base);validate(after);assert.deepEqual(base.rules.map(x=>x.id),after.rules.map(x=>x.id));assert.deepEqual(base.variableDefinitions,after.variableDefinitions,"variable definitions not authorized (cross-graph reliance)");
 const before=base.rules.find(x=>x.id===approved),next=after.rules.find(x=>x.id===approved);assert.ok(before&&next);
 for(const g of base.rules)if(g.id!==approved)assert.deepEqual(after.rules.find(x=>x.id===g.id),g,"unapproved graph changed");
 assert.deepEqual(before.cfg,next.cfg,"unapproved config changed");
 const a=new Set(before.nodes.map(n=>n.id)),b=new Set(next.nodes.map(n=>n.id)),ae=edges(before),be=edges(next);
 return {added:[...b].filter(i=>!a.has(i)),deleted:[...a].filter(i=>!b.has(i)),modified:next.nodes.filter(n=>a.has(n.id)).map(n=>({id:n.id,fields:fields(before.nodes.find(o=>o.id===n.id),n)})).filter(n=>n.fields.length),edgesAdded:[...be].filter(i=>!ae.has(i)),edgesDeleted:[...ae].filter(i=>!be.has(i))};
}
function tests(){const before=copy(synthetic),after=makeCandidate(before),d=diff(before,after,"DemoGraph");
assert.deepEqual(d.added,["E","F"]);assert.deepEqual(d.deleted,["C"]);assert.ok(d.modified.some(x=>x.id==="B"));assert.equal(d.edgesAdded.length,3);assert.equal(d.edgesDeleted.length,2);
let count=1;
const reject=fn=>{const x=copy(after);fn(x);assert.throws(()=>diff(before,x,"DemoGraph"));count++};
reject(x=>x.rules[0].nodes.find(n=>n.id==="B").outputs.output=["C.input"]);
reject(x=>x.rules[0].nodes.find(n=>n.id==="B").outputs.output=["E.invalid"]);
reject(x=>x.rules[0].nodes.find(n=>n.id==="D").props.id="Missing");
reject(x=>x.rules[0].nodes.find(n=>n.id==="D").props.scope="OtherGraph");
reject(x=>delete x.variableDefinitions.global.DemoGate);
reject(x=>x.variableDefinitions.global.DemoGate.type="string");
reject(x=>x.rules[1].nodes[0].props.v1=2);
reject(x=>x.rules[0].cfg.enable=false);
reject(x=>x.rules[0].nodes.find(n=>n.id==="E").cfg.pos.x=150);
reject(x=>x.rules[0].nodes.push(copy(x.rules[0].nodes[0])));
const propsOnly=copy(before);propsOnly.rules[0].nodes.find(n=>n.id==="C").props.timeout=3000;const f=diff(before,propsOnly,"DemoGraph");assert.deepEqual(f.modified,[{id:"C",fields:[{field:"props.timeout",before:1000,after:3000}]}]);assert.equal(f.added.length+f.deleted.length+f.edgesAdded.length+f.edgesDeleted.length,0);count++;
reject(x=>x.rules.push(copy(x.rules[1])));return {mode:"synthetic_canvas_edit",passed:count,diff:d,liveDeviceAccess:false,vendorValidation:false}}
if(require.main===module){try{const [mode,file]=process.argv.slice(2);if(!mode)console.log(JSON.stringify(tests()));else if(mode==="--fixture"&&!file)console.log(JSON.stringify({before:synthetic,after:makeCandidate(synthetic),target:"DemoGraph"},null,2));else if(mode==="--input"&&file){const q=JSON.parse(fs.readFileSync(file,"utf8"));console.log(JSON.stringify({mode:"offline_canvas_diff",diff:diff(q.before,q.after,q.target),vendorValidation:false,liveDeviceAccess:false}))}else throw Error("usage: --input <synthetic JSON>")}catch{console.error("offline input or validation failed");process.exitCode=1}}
module.exports={diff,validate};
