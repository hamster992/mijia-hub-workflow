"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{isDeepStrictEqual:same}=require("node:util");
const keys=(o,ks)=>o&&typeof o==="object"&&!Array.isArray(o)&&ks.every(k=>Object.hasOwn(o,k));
const str=x=>typeof x==="string"&&x.trim().length>0,num=x=>Number.isSafeInteger(x)&&x>=0;
const unique=a=>new Set(a).size===a.length;
const metrics=["nodes","edges","globalDefinitions","localDefinitions"];
function inventory(q){
 if(!keys(q,["graphs","totals","sharedDigest"])||!str(q.sharedDigest)||!Array.isArray(q.graphs)||!q.graphs.length||!keys(q.totals,metrics)||!metrics.every(k=>num(q.totals[k])))return false;
 if(!q.graphs.every(g=>keys(g,["id","name","enabled","nodes","edges","localDefinitions","digest"])&&str(g.id)&&str(g.name)&&str(g.digest)&&typeof g.enabled==="boolean"&&["nodes","edges","localDefinitions"].every(k=>num(g[k]))))return false;
 if(!unique(q.graphs.map(g=>g.id))||!unique(q.graphs.map(g=>g.name)))return false;
 return ["nodes","edges","localDefinitions"].every(k=>q.graphs.reduce((n,g)=>n+g[k],0)===q.totals[k]);
}
function detail(d){
 if(!keys(d,["added","deleted","modified"])||![d.added,d.deleted,d.modified].every(Array.isArray))return false;
 const valid=x=>keys(x,["id"])&&str(x.id);
 if(![...d.added,...d.deleted,...d.modified].every(valid)||!unique([...d.added,...d.deleted,...d.modified].map(x=>x.id)))return false;
 return d.modified.every(x=>Array.isArray(x.fields)&&x.fields.length>0&&unique(x.fields.map(f=>f?.field))&&x.fields.every(f=>keys(f,["field","before","after"])&&str(f.field)&&!same(f.before,f.after)));
}
function verify(r){
 if(!keys(r,["source","approval","change","global","physicalExecution"])||r.source!=="synthetic_readback_fixture"||r.physicalExecution!=="not_proven")return "await_review";
 const a=r.approval,c=r.change,g=r.global;
 if(!keys(a,["ownerExplicit","candidateDigest","baselineDigest","consumedOnce","attempts","target"])||a.ownerExplicit!==true||a.consumedOnce!==true||a.attempts!==1||!str(a.candidateDigest)||!str(a.baselineDigest)||!str(a.target))return "await_review";
 if(!keys(c,["target","cardDiff","edgeDiff","variableDiff","beforeAfter","cases","vendorValidation","version","backup","rollback","receipt","unknowns"])||c.target!==a.target||![c.cardDiff,c.edgeDiff,c.variableDiff].every(detail)||!keys(c.beforeAfter,["before","after"])||c.beforeAfter.before!==a.baselineDigest||c.beforeAfter.after!==a.candidateDigest||!keys(c.cases,["passed","total"])||!num(c.cases.passed)||!num(c.cases.total)||c.cases.total<1||c.cases.passed!==c.cases.total||c.vendorValidation!=="simulated_pass"||![c.version,c.backup].every(v=>keys(v,["before","after"])&&str(v.before)&&str(v.after))||!str(c.rollback)||c.receipt!=="confirmed"||!Array.isArray(c.unknowns)||c.unknowns.length)return "await_review";
 if(!keys(g,["before","after","changes","unexpectedOtherDiff","unexpectedSharedDependencyDiff"])||!inventory(g.before)||!inventory(g.after)||!keys(g.changes,metrics)||!metrics.every(k=>Number.isSafeInteger(g.changes[k])&&g.changes[k]===g.after.totals[k]-g.before.totals[k])||g.unexpectedOtherDiff!==false||g.unexpectedSharedDependencyDiff!==false)return "await_review";
 const b=g.before.graphs,n=g.after.graphs,bi=new Map(b.map(x=>[x.id,x])),ni=new Map(n.map(x=>[x.id,x]));
 if(!bi.has(c.target)||!ni.has(c.target)||b.length!==n.length||!b.every(x=>ni.has(x.id))||!b.filter(x=>x.id!==c.target).every(x=>same(x,ni.get(x.id))))return "await_review";
 if(g.before.sharedDigest!==g.after.sharedDigest||g.changes.globalDefinitions!==0)return "await_review";
 const old=bi.get(c.target),now=ni.get(c.target),delta=d=>d.added.length-d.deleted.length;
 if(old.enabled!==now.enabled||old.name!==now.name||now.nodes-old.nodes!==delta(c.cardDiff)||now.edges-old.edges!==delta(c.edgeDiff)||now.localDefinitions-old.localDefinitions!==delta(c.variableDiff))return "await_review";
 const used=[c.cardDiff,c.edgeDiff,c.variableDiff].some(d=>d.added.length+d.deleted.length+d.modified.length>0);
 if(!used||old.digest===now.digest)return "await_review";
 return "synthetic_gate_passed_natural_acceptance_pending";
}
const report={source:"synthetic_readback_fixture",approval:{ownerExplicit:true,candidateDigest:"synthetic candidate",baselineDigest:"synthetic baseline",consumedOnce:true,attempts:1,target:"DemoGraph"},change:{target:"DemoGraph",cardDiff:{added:[{id:"C"}],deleted:[],modified:[]},edgeDiff:{added:[{id:"AB"},{id:"BC"}],deleted:[{id:"AC"}],modified:[]},variableDiff:{added:[],deleted:[],modified:[]},beforeAfter:{before:"synthetic baseline",after:"synthetic candidate"},cases:{passed:2,total:2},vendorValidation:"simulated_pass",version:{before:"fictional old",after:"fictional new"},backup:{before:"fictional backup A",after:"fictional backup B"},rollback:"fictional rollback",receipt:"confirmed",unknowns:[]},global:{before:{graphs:[{id:"DemoGraph",name:"Fictional A",enabled:true,nodes:2,edges:1,localDefinitions:1,digest:"synthetic old"},{id:"OtherGraph",name:"Fictional B",enabled:true,nodes:3,edges:2,localDefinitions:1,digest:"same other"}],totals:{nodes:5,edges:3,globalDefinitions:1,localDefinitions:2},sharedDigest:"same shared"},after:{graphs:[{id:"DemoGraph",name:"Fictional A",enabled:true,nodes:3,edges:2,localDefinitions:1,digest:"synthetic new"},{id:"OtherGraph",name:"Fictional B",enabled:true,nodes:3,edges:2,localDefinitions:1,digest:"same other"}],totals:{nodes:6,edges:4,globalDefinitions:1,localDefinitions:2},sharedDigest:"same shared"},changes:{nodes:1,edges:1,globalDefinitions:0,localDefinitions:0},unexpectedOtherDiff:false,unexpectedSharedDependencyDiff:false},physicalExecution:"not_proven"};
function tests(){
 assert.equal(verify(report),"synthetic_gate_passed_natural_acceptance_pending");let passed=1;
 for(const mutate of [
 x=>delete x.change.cardDiff,x=>x.change.cardDiff={},x=>delete x.change.variableDiff,x=>delete x.change.rollback,x=>delete x.global.before.graphs,x=>delete x.global.after.totals.localDefinitions,x=>x.global.unexpectedOtherDiff=true,x=>x.global.unexpectedSharedDependencyDiff=true,x=>x.approval.ownerExplicit=false,x=>x.approval.consumedOnce=false,x=>x.approval.attempts=2,x=>x.change.receipt="unknown",x=>x.change.unknowns=["uncertain"],x=>x.physicalExecution="proven",x=>x.source="official_readback",x=>x.global.after.totals.nodes=-9,x=>x.global.after.totals.edges=999,x=>delete x.global.after.graphs[0].id,x=>x.global.after.graphs[1].id="DemoGraph",x=>x.global.after.graphs[1].name="Fictional A",x=>x.global.after.graphs[1].digest="changed other",x=>x.global.after.sharedDigest="changed shared",x=>x.global.changes.nodes=0,x=>x.change.cardDiff.added=[],x=>x.change.cardDiff.modified=[{id:"X",fields:[]}],x=>x.change.beforeAfter.before="wrong",x=>x.change.cases.passed=1,x=>x.global.after.graphs[0].nodes=4
 ]){const x=structuredClone(report);mutate(x);assert.equal(verify(x),"await_review");passed++}return {mode:"synthetic_two_layer_report_gate",passed,liveReadback:false}
}
if(require.main===module){try{const [mode,file]=process.argv.slice(2);if(!mode)console.log(JSON.stringify(tests()));else if(mode==="--fixture"&&!file)console.log(JSON.stringify(report,null,2));else if(mode==="--input"&&file){const status=verify(JSON.parse(fs.readFileSync(file,"utf8")));console.log(JSON.stringify({mode:"offline_report_schema_gate",status,liveReadback:false,mayReplay:false}));if(status==="await_review")process.exitCode=1}else throw Error("usage: --input <synthetic JSON>")}catch{console.error("offline input or validation failed");process.exitCode=1}}
module.exports={verify};

