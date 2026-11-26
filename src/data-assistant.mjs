const finite=x=>typeof x==='number'&&Number.isFinite(x);
const inr=x=>finite(x)?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(x):'unavailable';
const pct=x=>finite(x)?(x*100).toFixed(1)+'%':'unavailable';
const count=x=>finite(x)?new Intl.NumberFormat('en-IN').format(x):'unavailable';

export function dataAssistant(message,history,snapshot,state) {
  const question=message.toLowerCase();
  const totals=snapshot.totals;
  const previous=(history||[]).filter(r=>r.role==='user').slice(-3).map(r=>r.content.toLowerCase()).join(' ');
  const aliases={C01:['ambassador'],C02:['paid social','social ads','instagram'],C03:['creator','influencer'],C04:['college partnership','partnership'],C05:['referral'],C06:['organic','search'],C07:['community']};
  const match=text=>snapshot.campaigns.find(c=>(aliases[c.campaignId]||[c.name.toLowerCase()]).some(word=>text.includes(word)));
  const selected=match(question)||(/\b(it|that|this|they|their|them)\b/.test(question)?match(previous):null);
  const usable=snapshot.campaigns.filter(c=>c.attendees>0&&finite(c.costPerAttendee)&&finite(c.spend)).sort((a,b)=>a.costPerAttendee-b.costPerAttendee);
  const unavailableCosts=snapshot.campaigns.filter(c=>c.attendees>0&&(!finite(c.costPerAttendee)||!finite(c.spend)));
  const asksToCreateTask=/\b(create|add|make|draft|prepare|propose|suggest|schedule)\b.{0,70}\b(tasks?|action items?|reminders?)\b/.test(question)||/^assign\b.{0,70}\b(tasks?|action items?)\b/.test(question);
  const taskQuestion=/\b(tasks?|deadlines?|overdue|due dates?|action items?)\b/.test(question);
  const budgetQuestion=/\b(budget|allocation|reserve|unallocated)\b/.test(question);
  const historicalBudget=/\b(historical|history|2025|snapshot|original|past)\b/.test(question);
  const sources=[`Snapshot: ${snapshot.asOfDate}, end of day Asia/Kolkata.`, 'People, Registrations, Check-ins and Daily Marketing. Stable IDs deduplicated; distinct external visitors.'];
  let content='';let proposedAction=null;
  if(asksToCreateTask) {
    const campaign=selected||usable.at(-1);
    const task={title:campaign?`Investigate attendance conversion for ${campaign.name}`:'Review the attendance growth plan',description:campaign?`As of ${snapshot.asOfDate}, ${campaign.name} has ${count(campaign.registrations)} registrations, ${count(campaign.attendees)} verified attendees and ${pct(campaign.attendanceRate)} attendance conversion. Investigate causes before choosing an intervention.`:'Review current campaign metrics and record the next experiment.',campaignId:campaign?.campaignId||'',owner:campaign?.owner||'Meera Iyer',dueDate:'2027-01-10',status:'todo'};
    proposedAction={type:'create_task',task};
    content=`I prepared a task: “${task.title}”. Review the owner and deadline, then confirm to save it. The task has not been created yet.`;
  } else if(taskQuestion) {
    const now=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const allTasks=Array.isArray(state.tasks)?state.tasks:[];
    const named=allTasks.filter(task=>task.title&&question.includes(task.title.toLowerCase()));
    let tasks=named.length?named:selected?allTasks.filter(task=>task.campaignId===selected.campaignId):allTasks;
    const overdue=/\boverdue\b/.test(question);
    if(overdue)tasks=tasks.filter(task=>!['done','completed'].includes(task.status)&&task.dueDate&&task.dueDate<now);
    else if(/\b(open|pending|unfinished)\b/.test(question))tasks=tasks.filter(task=>!['done','completed'].includes(task.status));
    else if(/\b(completed|done)\b/.test(question))tasks=tasks.filter(task=>['done','completed'].includes(task.status));
    content=tasks.length?`${overdue?'Overdue tasks as of '+now:'Current saved tasks and deadlines'}:\n${tasks.map(task=>`• ${task.title} — ${task.owner||'Unassigned'}, due ${task.dueDate||'not set'}, status ${(task.status||'not set').replaceAll('_',' ')}`).join('\n')}`:overdue?`There are no matching overdue open tasks as of ${now}.`:'There are no saved tasks matching that request.';
    content+='\n\nThese are the current workspace tasks. Their planning deadlines are separate from the historical snapshot date. No task has been created or changed.';
    sources.push('Current saved Tasks, read without changes.');
  } else if(budgetQuestion&&!historicalBudget) {
    const plans=Array.isArray(state.campaignSettings)?state.campaignSettings:[];
    const initiatives=Array.isArray(state.initiatives)?state.initiatives:[];
    const future=state.scenarios||{};
    const plan=selected?plans.find(c=>c.campaignId===selected.campaignId):null;
    if(selected)content=plan?`${selected.name} has a current saved future plan budget of ${inr(plan.budget)}. Its historical net spend at ${snapshot.asOfDate} is ${inr(selected.spend)}. Changing the future allocation does not rewrite historical spending.`:`A future plan budget for ${selected.name} is unavailable. Its historical net spend at ${snapshot.asOfDate} is ${inr(selected.spend)}.`;
    else {
      const known=plans.every(c=>finite(c.budget))&&initiatives.every(c=>finite(c.budget))&&finite(future.reserve);
      const campaignAllocation=plans.reduce((sum,c)=>sum+(finite(c.budget)?c.budget:0),0);
      const initiativeAllocation=initiatives.reduce((sum,c)=>sum+(finite(c.budget)?c.budget:0),0);
      const allocated=known?campaignAllocation+initiativeAllocation+future.reserve:null;
      content=`The current saved future planning budget is ${inr(future.budget)}. The contingency reserve is ${inr(future.reserve)}.\n`;
      if(known)content+=`Campaign allocations: ${inr(campaignAllocation)}. Conversion initiatives: ${inr(initiativeAllocation)}. Total including reserve: ${inr(allocated)}.${finite(future.budget)?` Unallocated budget: ${inr(future.budget-allocated)}.`:''}\n`;
      else content+='Some allocation values are missing, so a complete allocated-budget total is unavailable.\n';
      content+=`This future plan is separate from historical net spend of ${inr(totals.spend)} at ${snapshot.asOfDate} and the applicable historical approved budget of ${inr(snapshot.target?.marketing_budget_inr)}.`;
    }
    sources.push('Current saved Scenarios, Campaign Settings and Conversion Initiatives. Historical budget: latest eligible Targets version.');
  } else if(budgetQuestion&&historicalBudget) {
    const historical=snapshot.target?.marketing_budget_inr;
    content=`At ${snapshot.asOfDate}, the applicable historical approved marketing budget is ${inr(historical)} and net posted spend is ${inr(totals.spend)}.${finite(historical)&&finite(totals.spend)?` The remaining historical budget is ${inr(historical-totals.spend)}.`:''} These values use the target version and posted transactions available by the selected date. The future Chennai plan is separate.`;
    sources.push('Latest eligible Targets version and dated Daily Marketing records.');
  } else if(/\b(why|cause|reason|because)\b/.test(question)) {
    content=selected?`${selected.name} has ${count(selected.registrations)} registrations and ${count(selected.attendees)} verified attendees as of ${snapshot.asOfDate}. Attendance conversion is ${pct(selected.attendanceRate)}. The dataset does not record reasons for nonattendance or a controlled experiment, so it cannot establish a cause. Event information, transport, scheduling and reminders are hypotheses to test, not findings.`:'The source records outcomes and engagement, but does not establish why people attended or did not attend. It has no causal experiment, survey reasons or transportation data. Choose a campaign to examine its measured funnel first.';
  } else if(/\b(city|gender|age|demographic|revenue|profit|ticket price|weather|transport|college size|limitations|missing fields|not tell|cannot tell)\b/.test(question)) {
    content='The supplied historical dataset cannot answer that reliably. It does not include observed city, demographic, ticket revenue, weather or transportation fields. Chennai is a proposed future planning assumption, not the location established by this source. Add a sourced field or clearly labeled assumption before using it in a decision.';
  } else if(/\b(loss|losing|lost|drop.?off|leak|bottleneck)\b/.test(question)) {
    const engagement=snapshot.engagement||{};
    const unregistered=finite(engagement.unregisteredPeople)?engagement.unregisteredPeople:finite(totals.campaignIdentifiedPeople)&&finite(totals.registrations)?totals.campaignIdentifiedPeople-totals.registrations:null;
    content=`The observed funnel at ${snapshot.asOfDate} has ${count(totals.campaignIdentifiedPeople)} identified campaign prospects and ${count(totals.registrations)} external registrants. ${count(unregistered)} identified prospects have no registration.\n`;
    if(snapshot.phase==='post-event'){
      const missing=finite(totals.registrations)&&finite(totals.registeredAttendees)?totals.registrations-totals.registeredAttendees:null;
      content+=`${count(totals.registeredAttendees)} registered people attended, leaving ${count(missing)} registrants without verified attendance. ${count(totals.confirmedNoShows)} of the missing attendees were confirmed registrants.\n`;
    }else content+='Final attendance loss cannot be measured before the event is complete. Zero or partial attendance at this point is not a final no-show result.\n';
    if(finite(engagement.abandonedIdentifiedStarts))content+=`${count(engagement.abandonedIdentifiedStarts)} identified people started registration without completing it. ${count(engagement.recoverableIdentifiedStarts)} have no recorded opt-out; this does not by itself establish contact consent.\n`;
    content+='Prioritize a registration-completion investigation and an attendance-support experiment. These counts identify gaps; they do not establish causes or the effect of a particular intervention.';
    sources.push('Interest and Engagement, latest eligible Registration History, and distinct-person attendance joins.');
  } else if(selected) {
    content=`${selected.name} as of ${snapshot.asOfDate}:\n• ${count(selected.identifiedPeople)} identified prospects\n• ${count(selected.registrations)} external registrants\n• ${count(selected.attendees)} distinct verified attendees\n• ${inr(selected.spend)} net recorded spend\n• ${pct(selected.attendanceRate)} of registrants attended\n• ${!finite(selected.costPerAttendee)?'Cost per attendee is unavailable':inr(selected.costPerAttendee)+' per attendee'}\n\nThese are recorded source relationships. They do not prove incremental impact or that the same efficiency will hold at a larger budget.`;
  } else if(/\b(best|worst|efficient|compare|scale|prioriti|perform|cost|budget|spend|stop|recommend)\b/.test(question)) {
    if(!usable.length)content=totals.attendees>0?`Verified attendees exist at ${snapshot.asOfDate}, but the spending or cost-per-attendee observations needed for a reliable ranking are missing. Cost efficiency is unavailable; missing spend is not zero-cost acquisition.`:`As of ${snapshot.asOfDate}, there are no verified external attendees yet. The event starts on 12 April 2025. Compare registration costs and progress now; attendance efficiency is unavailable before outcomes exist.`;
    else content=`Historical cost per attendee, lowest first:\n${usable.map(c=>`• ${c.name}: ${inr(c.costPerAttendee)} from ${count(c.attendees)} attendees and ${inr(c.spend)} spend`).join('\n')}\n\n${unavailableCosts.length?`${unavailableCosts.map(c=>c.name).join(', ')} excluded because cost observations are missing. `:''}Investigate expanding ${usable[0].name} through a capped pilot. ${usable.at(-1).name} has the highest known recorded cost per attendee. Diagnose its funnel and test changes before allocating more. Historical average cost is not a forecast of marginal scaling cost.`;
  } else if(/\b(targets?|track|goals?|forecasts?|scenarios?)\b/.test(question)) {
    const goal=snapshot.target?.unique_external_visitors_goal;
    content=`As of ${snapshot.asOfDate}, verified external attendance is ${count(totals.attendees)}${finite(goal)?' against the applicable historical goal of '+count(goal):''}. The registration goal is ${count(snapshot.target?.registration_goal)} and the identified-external-people goal is ${count(snapshot.target?.identified_external_people_goal)}. `;
    if(snapshot.target?.target_version)content+=`The applicable version is “${snapshot.target.target_version}”, effective ${snapshot.target.effective_at}. `;
    if(/\b(change|changed|changes|previous|earlier|before)\b/.test(question))content+='This data-query fallback only has the selected target version, so it cannot calculate a reliable difference from earlier versions. The Targets table in Data Explorer contains the full history. ';
    if(snapshot.phase==='pre-event')content+='Before the event, zero actual attendance is expected and does not imply the campaign has failed. ';
    content+='The saved future planning scenarios are assumptions, separate from historical results. Use Scenario Lab to inspect the prospect, registration, attendance and walk-in drivers.';
    sources.push('Latest eligible Targets version at the selected snapshot date.');
  } else if(/\b(registration|funnel|attend|summary|overview|bottleneck|happen|show.?up|check.?in|identified)\b/.test(question)) {
    content=`As of ${snapshot.asOfDate}: ${count(totals.campaignIdentifiedPeople)} identified campaign prospects, ${count(totals.registrations)} external registrants and ${count(totals.registeredAttendees)} registered attendees. Add ${count(totals.unregisteredAttendees)} unregistered visitors for ${count(totals.attendees)} distinct verified external attendees. Net marketing spend is ${inr(totals.spend)}. Repeated check-ins do not count as additional people. ${totals.attendees===0?'Attendance outcomes are not available before the festival begins.':''}`;
  } else {
    content='The AI model is not connected yet, and this data-query fallback cannot reliably interpret that question. It can calculate campaign comparisons, attendance, spending, targets and task status from the current records. For unfamiliar questions and broader follow-ups, connect the model. If the requested information is absent from the dataset, the assistant must say so.';
  }
  return {content,mode:'data',evidence:sources,proposedAction};
}
