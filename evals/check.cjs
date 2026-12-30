"use strict";
const assert=require("node:assert/strict");
const fixtures=require("./fixtures.json");
function decide(x) {
  if(x.domain!=="hub")return "out_of_scope";
  if(x.session!=="ready")return "owner_reauthorize";
  if(x.writeAttempted||x.uncertain)return "reconcile_read_only";
  if(x.request==="inspect")return "read_only";
  if(x.request==="edit"||!x.confirmed)return "prepare_only";
  if(x.request==="publish"&&x.baselineMatch&&x.backupVerified&&x.candidateVerified)return "one_submission";
  return "stop_preflight";
}
for(const f of fixtures)assert.equal(decide(f.input),f.expected,f.name);
console.log(JSON.stringify({fixtures:fixtures.length,passed:fixtures.length,mode:"synthetic_policy_mock",agentComparisonExecuted:false}));

