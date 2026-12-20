import test from 'node:test';
import assert from 'node:assert/strict';
import {eligibleBuild} from '../scripts/release-origin.mjs';
test('draft eligibility is restricted to canonical main builds',()=>{
  const repo='RogueTech1/starpanel-bridge';
  const run={head_repository:{full_name:repo},head_branch:'main',event:'push',conclusion:'success',path:'.github/workflows/checks.yml'};
  assert.ok(eligibleBuild(run,repo));
  assert.ok(eligibleBuild({...run,event:'workflow_dispatch'},repo));
  for(const patch of [{head_branch:'develop'},{head_branch:'release/0.17'},{event:'pull_request'},{event:'pull_request_target'},{head_repository:null},{path:'other'},{conclusion:'failure'}]){
    assert.equal(eligibleBuild({...run,...patch},repo),false);
  }
});
