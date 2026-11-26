import { apiError, assertRevision, body, json, loadWorkspace, number, saveWorkspace } from '../workspace';
export async function POST(request:Request){
  try{
    const input=await body(request);
    const {state,revision}=await loadWorkspace();
    assertRevision(input.expectedRevision,revision);
    const scenarios={...state.scenarios,budget:number(input.budget,'Budget')};
    for(const name of ['base','stretch']){
      const x=input[name];
      if(!x)throw Object.assign(new Error(`The ${name} scenario is required.`),{status:400});
      scenarios[name]={identifiedPeople:number(x.identifiedPeople,'Identified people'),registrationRate:number(x.registrationRate,'Registration rate',0,1),attendanceRate:number(x.attendanceRate,'Attendance rate',0,1),walkIns:number(x.walkIns,'Walk-ins'),capacity:number(x.capacity,'Unique visitor planning ceiling',1)};
    }
    state.scenarios=scenarios;
    const saved=await saveWorkspace(state,revision,'scenarios_updated','scenarios',scenarios);
    return json({scenarios,...saved});
  }catch(e){return apiError(e);}
}
