import { apiError, assertRevision, body, cleanText, json, loadWorkspace, saveWorkspace, validateDate } from '../workspace';
async function write(request: Request, patch: boolean) {
  try {
    const {expectedRevision,...input}=await body(request);
    const {state,revision}=await loadWorkspace();
    assertRevision(expectedRevision,revision);
    const id=new URL(request.url).searchParams.get('id') || input.id || `task-${crypto.randomUUID()}`;
    const old=state.tasks.find((r:any)=>r.id===id);
    if(patch&&!old)throw Object.assign(new Error('Task not found.'),{status:404});
    const task={...old,...input,id};
    task.title=cleanText(task.title,'Title',180,true);
    task.description=cleanText(task.description,'Description',2500);
    task.owner=cleanText(task.owner,'Owner',100,true);
    task.campaignId=cleanText(task.campaignId,'Campaign ID',60);
    task.status=task.status||'todo';
    if(!['todo','in_progress','done','blocked'].includes(task.status))throw Object.assign(new Error('Choose a valid task status.'),{status:400});
    validateDate(task.dueDate);
    task.createdAt=old?.createdAt||new Date().toISOString();
    state.tasks=[...state.tasks.filter((r:any)=>r.id!==id),task];
    const saved=await saveWorkspace(state,revision,old?'task_updated':'task_created',id,task);
    return json({task,...saved});
  } catch(e){return apiError(e);}
}
export async function POST(request:Request){return write(request,false);}
export async function PATCH(request:Request){return write(request,true);}
