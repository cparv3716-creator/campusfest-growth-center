import { apiError, assertRevision, body, effectiveSource, json, loadWorkspace, saveWorkspace, tableKeys } from '../workspace';
import { parseSourceTimestamp } from '../../../src/analytics.mjs';
export async function GET(request:Request){
  try{
    const url=new URL(request.url);const table=url.searchParams.get('table')||'Daily Marketing';
    const key=tableKeys[table];if(!key)throw Object.assign(new Error('Choose an available source table.'),{status:400});
    const {state}=await loadWorkspace();
    const map=new Map(effectiveSource(state)[table].map(r=>[r[key],r]));
    let rows=[...map.values()];
    const campaignId=url.searchParams.get('campaignId');const search=url.searchParams.get('search')?.toLowerCase();
    if(campaignId)rows=rows.filter(r=>r.campaign_id===campaignId||r.first_campaign_id===campaignId);
    if(search)rows=rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search));
    const total=rows.length;const offset=Math.max(0,Number(url.searchParams.get('offset'))||0);const limit=Math.min(100,Math.max(1,Number(url.searchParams.get('limit'))||30));
    return json({table,idField:key,total,rows:rows.slice(offset,offset+limit),offset,limit,fields:Object.keys(rows[0]||{})});
  }catch(e){return apiError(e);}
}
export async function PATCH(request:Request){
  try{
    const {table,id,changes,expectedRevision}=await body(request);const key=tableKeys[table];
    if(!key||!changes||typeof changes!=='object'||Array.isArray(changes))throw Object.assign(new Error('Provide a source table, record ID, and changes.'),{status:400});
    const {state,revision}=await loadWorkspace();assertRevision(expectedRevision,revision);const row=effectiveSource(state)[table].find(r=>String(r[key])===String(id));
    if(!row)throw Object.assign(new Error('Source record not found.'),{status:404});
    const patch:Record<string,any>={};
    for(const [field,value]of Object.entries(changes)){
      if(!(field in row))throw Object.assign(new Error(`Unknown field: ${field}`),{status:400});
      if(field.endsWith('_id')||field===key){if(value!==row[field])throw Object.assign(new Error('Stable record IDs cannot be changed.'),{status:400});continue;}
      if(typeof row[field]==='number'){
        if(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>1e9||(value<0&&field!=='marketing_spend_inr'))throw Object.assign(new Error(`${field} must contain a valid numeric value.`),{status:400});
      }else if(value!==null&&typeof value!=='string'&&typeof value!=='boolean')throw Object.assign(new Error(`${field} must be a simple value.`),{status:400});
      if(typeof value==='string'&&value.length>2500)throw Object.assign(new Error(`${field} is too long.`),{status:400});
      const choices:Record<string,string[]>={result:['admitted','denied','pending'],verification:['verified','unverified'],status:['interested','confirmed','cancelled','waitlisted'],person_type:['external','internal','staff','test']};
      if(choices[field]&&!choices[field].includes(String(value)))throw Object.assign(new Error(`Invalid ${field}.`),{status:400});
      if(/(_at|_date)$/.test(field)&&parseSourceTimestamp(value)===null)throw Object.assign(new Error(`${field} must contain a valid calendar date or timestamp. Source timestamps use Asia/Kolkata.`),{status:400});
      patch[field]=value;
    }
    state.overrides[`${table}:${id}`]={...(state.overrides[`${table}:${id}`]||{}),...patch};
    const saved=await saveWorkspace(state,revision,'source_record_updated',`${table}:${id}`,patch);
    return json({record:{...row,...patch},...saved});
  }catch(e){return apiError(e);}
}
