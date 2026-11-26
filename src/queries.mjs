import { parseSourceTimestamp, TABLE_KEYS } from './analytics.mjs';
const ids = { ...TABLE_KEYS, Targets:'effective_at' };
const dates = { Campaigns:'created_at','Daily Marketing':'activity_date',People:'first_seen_at','Interest and Engagement':'occurred_at',Registrations:'registered_at','Registration History':'effective_at','Check-ins':'occurred_at',Targets:'effective_at' };
const identityTables = new Set(['People','Interest and Engagement','Registrations','Registration History','Check-ins']);
const operators = new Set(['eq','neq','gt','gte','lt','lte','in','contains']);
const numericValue = value => typeof value === 'number' && Number.isFinite(value) ? value
  : typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : null;
const canonical = row => JSON.stringify(Object.keys(row).sort().map(field => [field,row[field]]));

function datedSort(rows, field, idField) {
  return rows.map(row=>({row,time:parseSourceTimestamp(row[field])}))
    .sort((a,b)=>a.time-b.time||String(a.row[idField]||'').localeCompare(String(b.row[idField]||'')))
    .map(({row})=>row);
}

function compare(a,b,op) {
  if(op==='eq')return a===b;
  if(op==='neq')return a!==b;
  if(op==='gt')return a>b;
  if(op==='gte')return a>=b;
  if(op==='lt')return a<b;
  if(op==='lte')return a<=b;
  if(op==='in')return Array.isArray(b)&&b.includes(a);
  if(op==='contains')return String(a??'').toLowerCase().includes(String(b).toLowerCase());
  throw new Error('Unknown comparison operator.');
}

export function queryRecords(raw, query, defaultDate='2025-04-20') {
  const {table,filters=[],select=[],aggregate=null,groupBy=null,externalOnly=true,latestOnly=true}=query;
  if(!Object.hasOwn(ids,table)||!Array.isArray(raw?.[table]))throw new Error('Use one of the available source tables.');
  if(!Array.isArray(filters)||!Array.isArray(select))throw new Error('Filters and selected fields must be arrays.');
  const asOf=query.asOf||defaultDate;
  const midnight=typeof asOf==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(asOf)?parseSourceTimestamp(asOf):null;
  if(midnight===null)throw new Error('Invalid snapshot date. Use a real calendar date in YYYY-MM-DD format.');
  const cutoff=midnight+86400000;
  const dataQuality={duplicateCounts:{},conflictingIds:{},invalidDates:{},missingIds:{},danglingReferences:{},invalidNumbers:{}};
  const issue=(category,name,count=1)=>{dataQuality[category][name]=(dataQuality[category][name]||0)+count;};
  const cache=new Map();
  // Match analytics.mjs: filter dates first, count exact import copies once,
  // and exclude every version of a conflicting stable ID rather than choosing one.
  const eligible=name=>{
    if(cache.has(name))return cache.get(name);
    if(!Array.isArray(raw[name]))throw new Error(`The ${name} source is missing; this query cannot establish its dependent values.`);
    const unique=new Map(),conflicts=new Set();
    for(const row of raw[name]){
      if(!row||typeof row!=='object'){issue('missingIds',name);continue;}
      const time=parseSourceTimestamp(row[dates[name]]);
      if(time===null){issue('invalidDates',name);continue;}
      if(time>=cutoff)continue;
      const id=row[ids[name]];
      if(typeof id!=='string'||!id.trim()){issue('missingIds',name);continue;}
      if(!unique.has(id))unique.set(id,row);
      else if(canonical(unique.get(id))===canonical(row))issue('duplicateCounts',name);
      else conflicts.add(id);
    }
    if(conflicts.size)issue('conflictingIds',name,conflicts.size);
    const result=[...unique].filter(([id])=>!conflicts.has(id)).map(([,row])=>row);
    cache.set(name,result);return result;
  };
  let rows=eligible(table);
  let people=null;
  if(identityTables.has(table)){
    people=new Map(eligible('People').map(row=>[row.person_id,row]));
    if(table!=='People')rows=rows.filter(row=>{
      if(people.has(row.person_id))return true;
      issue('danglingReferences',`${table}:person_id`);return false;
    });
    if(externalOnly)rows=rows.filter(row=>(table==='People'?row:people.get(row.person_id)).person_type==='external');
  }
  if(table==='Registration History'){
    const registrations=new Map(eligible('Registrations').filter(row=>people.has(row.person_id)).map(row=>[row.registration_id,row]));
    rows=rows.filter(row=>{
      const registration=registrations.get(row.registration_id);
      if(registration&&registration.person_id===row.person_id)return true;
      issue('danglingReferences','Registration History:registration_id');return false;
    });
  }
  if(latestOnly&&table==='Registration History'){
    const latest=new Map();for(const row of datedSort(rows,'effective_at','history_id'))latest.set(row.registration_id,row);rows=[...latest.values()];
  }
  if(latestOnly&&table==='Targets')rows=datedSort(rows,'effective_at','target_version').slice(-1);
  const fields=new Set(Object.keys(raw[table][0]||{}));
  for(const filter of filters){
    if(!fields.has(filter.field))throw new Error(`The source has no field ${filter.field}.`);
    if(!operators.has(filter.op||'eq'))throw new Error('Unknown comparison operator.');
    rows=rows.filter(r=>compare(r[filter.field],filter.value,filter.op||'eq'));
  }
  const evidence=()=>({source:table,asOf,recordCount:rows.length,dataQuality,
    definition:`Identical stable source IDs deduplicated; conflicting IDs excluded and disclosed. ${externalOnly?'External identities only where applicable. ':''}${table==='Registration History'?'History joins registrations that exist by the cutoff. ':''}${latestOnly&&table==='Registration History'?'Latest status per registration before filtering. ':''}All eligible source dates are on or before ${asOf}, end of day Asia/Kolkata.`,
    warnings:Object.entries(dataQuality).filter(([name])=>name!=='duplicateCounts').flatMap(([category,counts])=>Object.entries(counts).filter(([,count])=>count>0).map(([source,count])=>`${category}: ${count} affected ${source} record(s).`))});
  if(aggregate){
    const {op,field}=aggregate;
    if(!['count','count_distinct','sum','avg','min','max'].includes(op))throw new Error('Unsupported aggregate.');
    if(op!=='count'&&!fields.has(field))throw new Error('This aggregation needs an existing source field.');
    const apply=records=>{
      if(op==='count')return records.length;
      if(op==='count_distinct')return new Set(records.map(r=>r[field]).filter(v=>v!==null&&v!==undefined&&v!=='')).size;
      if(!records.length)return op==='sum'?0:null;
      const values=records.map(r=>numericValue(r[field]));
      const invalid=values.filter(value=>value===null||(table==='Daily Marketing'&&field!=='marketing_spend_inr'&&value<0)).length;
      if(invalid){issue('invalidNumbers',`${table}:${field}`,invalid);return null;}
      if(op==='sum')return values.reduce((a,b)=>a+b,0);
      if(op==='avg')return values.reduce((a,b)=>a+b,0)/values.length;
      if(op==='min')return Math.min(...values);
      if(op==='max')return Math.max(...values);
    };
    if(groupBy){
      if(!fields.has(groupBy))throw new Error('Group field is not present.');
      const groups=new Map();for(const row of rows){const value=row[groupBy]??'Unattributed';if(!groups.has(value))groups.set(value,[]);groups.get(value).push(row);}
      const results=[...groups].map(([group,list])=>({group,value:apply(list)}));
      return {...evidence(),aggregation:{op,field},groups:results};
    }
    const value=apply(rows);
    return {...evidence(),aggregation:{op,field},value};
  }
  for(const field of select)if(!fields.has(field))throw new Error('Requested field is missing: '+field);
  const limit=Math.min(40,Math.max(1,Number(query.limit)||15));
  return {...evidence(),rows:rows.slice(0,limit).map(r=>select.length?Object.fromEntries(select.map(k=>[k,r[k]])):r),truncated:rows.length>limit};
}

export function calculate({operation,values}) {
  if(!Array.isArray(values)||!values.length||values.length>30||values.some(v=>typeof v!=='number'||!Number.isFinite(v)))throw new Error('Provide finite numeric inputs.');
  let result;
  if(operation==='add')result=values.reduce((a,b)=>a+b,0);
  else if(operation==='subtract')result=values.slice(1).reduce((a,b)=>a-b,values[0]);
  else if(operation==='multiply')result=values.reduce((a,b)=>a*b,1);
  else if(operation==='divide'){if(values.length!==2||values[1]===0)return{result:null,reason:'A ratio requires two inputs and a nonzero denominator.'};result=values[0]/values[1];}
  else if(operation==='percent_change'){if(values.length!==2||values[1]===0)return{result:null,reason:'Change requires a nonzero baseline.'};result=(values[0]/values[1]-1)*100;}
  else throw new Error('Unknown arithmetic operation.');
  return{operation,values,result:Number.isFinite(result)?result:null};
}
