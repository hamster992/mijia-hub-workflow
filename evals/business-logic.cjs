"use strict";
const assert=require("node:assert/strict");
// Fictional pure decision functions. Outputs are symbolic, never device calls.
function lamp(s,e){
 const n={...s},actions=[];
 if(e.kind==="arrival"){
   if(!s.occupied)n.occupied=true;
   n.vacantSince=null;
   if(s.occupied===false&&e.lux!==null&&Number.isFinite(e.lux)&&e.lux<30&&!s.on){n.on=true;actions.push("LAMP_ON")}
 }else if(e.kind==="departure"){
   if(s.occupied){n.occupied=false;n.vacantSince=e.at}
 }else if(e.kind==="check"){
   if(!s.occupied&&s.vacantSince!==null&&e.at>=s.vacantSince+120&&s.on){n.on=false;actions.push("LAMP_OFF")}
 }
 return {state:n,actions}
}
function reminder(s,e){
 const n={...s},actions=[];
 if(e.kind!=="departure"||e.confirmed!==true||!Number.isInteger(e.minute)||e.minute<0||e.minute>=1440||!e.trip)return {state:n,actions};
 if(s.lastTrip===e.trip)return {state:n,actions};
 n.lastTrip=e.trip;
 // Existing rain warning takes priority; new quiet-hours warning otherwise.
 if(e.rain===true)actions.push("RAIN_NOTICE");
 else if(e.rain===false){
   if(e.minute>=1320||e.minute<420)actions.push("QUIET_NOTICE");
   else actions.push("GENERAL_NOTICE");
 }
 return {state:n,actions}
}
const off={occupied:false,vacantSince:null,on:false},on={occupied:true,vacantSince:null,on:true};
const lampCases=[
 ["dark arrival",off,[{kind:"arrival",lux:29}],["LAMP_ON"]],
 ["boundary bright",off,[{kind:"arrival",lux:30}],[]],
 ["unknown light",off,[{kind:"arrival",lux:null}],[]],
 ["duplicate arrival",off,[{kind:"arrival",lux:20},{kind:"arrival",lux:20}],["LAMP_ON"]],
 ["vacancy not long enough",on,[{kind:"departure",at:0},{kind:"check",at:119}],[]],
 ["vacancy exact boundary",on,[{kind:"departure",at:0},{kind:"check",at:120},{kind:"check",at:121}],["LAMP_OFF"]],
 ["reentry cancels old vacancy",on,[{kind:"departure",at:0},{kind:"arrival",lux:20,at:90},{kind:"check",at:120}],[]],
 ["duplicate departure preserves timer",on,[{kind:"departure",at:0},{kind:"departure",at:60},{kind:"check",at:120}],["LAMP_OFF"]],
 ["unrelated event",on,[{kind:"other",at:200}],[]],
];
const d=(minute,rain,trip="synthetic trip",confirmed=true)=>({kind:"departure",minute,rain,trip,confirmed});
const reminderCases=[
 ["before quiet start",{lastTrip:null},[d(1319,false)],["GENERAL_NOTICE"]],
 ["at quiet start",{lastTrip:null},[d(1320,false)],["QUIET_NOTICE"]],
 ["midnight",{lastTrip:null},[d(0,false)],["QUIET_NOTICE"]],
 ["before quiet end",{lastTrip:null},[d(419,false)],["QUIET_NOTICE"]],
 ["at quiet end",{lastTrip:null},[d(420,false)],["GENERAL_NOTICE"]],
 ["original rain priority preserved",{lastTrip:null},[d(1320,true)],["RAIN_NOTICE"]],
 ["uncertain rain",{lastTrip:null},[d(1320,null)],[]],
 ["not confirmed",{lastTrip:null},[d(1320,false,"synthetic trip",false)],[]],
 ["duplicates and distinct trip",{lastTrip:null},[d(1320,false),d(1320,true),d(1320,true,"another trip")],["QUIET_NOTICE","RAIN_NOTICE"]],
 ["unrelated event",{lastTrip:null},[{kind:"arrival",minute:1320,rain:true}],[]],
];
function run(decide,cases){for(const [name,initial,events,expected] of cases){let state={...initial},actual=[];for(const event of events){const next=decide(state,event);state=next.state;actual.push(...next.actions)}assert.deepEqual(actual,expected,name)}return cases.length}
const lamps=run(lamp,lampCases),reminders=run(reminder,reminderCases);
console.log(JSON.stringify({mode:"synthetic_business_logic",lampCases:lamps,reminderCases:reminders,passed:lamps+reminders,liveDeviceAccess:false}));

