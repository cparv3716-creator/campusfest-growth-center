import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {queryRecords,calculate} from '../src/queries.mjs';
import {dataAssistant} from '../src/data-assistant.mjs';
import {getSnapshot} from '../src/analytics.mjs';
const raw=JSON.parse(fs.readFileSync(new URL('../public/data/source-data.json',import.meta.url),'utf8'));

test('raw query counts distinct verified external attendees rather than admission events',()=>{
  const result=queryRecords(raw,{table:'Check-ins',filters:[{field:'result',op:'eq',value:'admitted'},{field:'verification',op:'eq',value:'verified'}],aggregate:{op:'count_distinct',field:'person_id'}});
  assert.equal(result.value,2050);
});
test('status filters apply after latest registration version, not before',()=>{
  const result=queryRecords(raw,{table:'Registration History',filters:[{field:'status',op:'eq',value:'confirmed'}],aggregate:{op:'count_distinct',field:'person_id'}});
  assert.equal(result.value,2500);
});
test('raw query respects pre-event snapshot and target revision',()=>{
  assert.equal(queryRecords(raw,{table:'Check-ins',asOf:'2025-04-11',aggregate:{op:'count_distinct',field:'person_id'}}).value,0);
  assert.equal(queryRecords(raw,{table:'Targets',asOf:'2025-03-14'}).rows[0].marketing_budget_inr,240000);
});
test('net spend query includes credits only after their posting date and deduplicates imports',()=>{
  assert.equal(queryRecords(raw,{table:'Daily Marketing',asOf:'2025-04-13',aggregate:{op:'sum',field:'marketing_spend_inr'}}).value,276500);
  assert.equal(queryRecords(raw,{table:'Daily Marketing',asOf:'2025-04-20',aggregate:{op:'sum',field:'marketing_spend_inr'}}).value,274000);
});
test('raw query rejects unknown data fields instead of inventing values',()=>{
  assert.throws(()=>queryRecords(raw,{table:'People',select:['income']}),/missing/);
});
test('calculator handles ratios and undefined arithmetic explicitly',()=>{
  assert.equal(calculate({operation:'divide',values:[1925,2800]}).result,.6875);
  assert.equal(calculate({operation:'divide',values:[0,0]}).result,null);
});
test('fallback labels itself honestly and proposed task requires confirmation without mutation',()=>{
  const state={tasks:[],campaignSettings:[],scenarios:{}};const snapshot=getSnapshot(raw);
  const result=dataAssistant('Create a task to investigate Paid Social',[],snapshot,state);
  assert.equal(result.mode,'data');assert.equal(result.proposedAction.type,'create_task');assert.equal(result.proposedAction.task.campaignId,'C02');assert.equal(state.tasks.length,0);
});
test('fallback acknowledges missing causal and demographic evidence',()=>{
  const snapshot=getSnapshot(raw);const state={tasks:[]};
  assert.match(dataAssistant('Why did paid social attendees fail to show up?',[],snapshot,state).content,/cannot establish a cause/);
  assert.match(dataAssistant('What is the gender split?',[],snapshot,state).content,/cannot answer/);
});
