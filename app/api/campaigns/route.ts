import { apiError, assertRevision, body, cleanText, json, loadWorkspace, number, saveWorkspace, validateDate } from '../workspace';
export async function POST(request: Request) {
  try {
    const input = await body(request);
    const { state, revision } = await loadWorkspace();
    assertRevision(input.expectedRevision, revision);
    let id = cleanText(input.campaignId, 'Campaign ID', 60);
    let old = state.campaignSettings.find((r: any) => r.campaignId === id);
    const name = cleanText(input.name ?? old?.name, 'Campaign name', 100, true);
    if (!id) id = `CUSTOM-${crypto.randomUUID().slice(0,8)}`;
    const status = cleanText(input.status ?? old?.status ?? 'planned', 'Status', 40);
    if (!['planned','testing','active','paused','completed','draft'].includes(status)) throw Object.assign(new Error('Choose a valid campaign status.'), {status:400});
    const startDate = input.startDate ?? old?.startDate ?? '2026-12-30';
    const endDate = input.endDate ?? old?.endDate ?? '2027-02-12';
    validateDate(startDate); validateDate(endDate);
    if (endDate < startDate) throw Object.assign(new Error('End date must be on or after the start date.'), {status:400});
    const campaign = { campaignId:id,name,budget:number(input.budget ?? old?.budget ?? 0,'Budget'),status,owner:cleanText(input.owner ?? old?.owner,'Owner',100,true),startDate,endDate,notes:cleanText(input.notes ?? old?.notes,'Notes',1500) };
    state.campaignSettings = [...state.campaignSettings.filter((r:any) => r.campaignId !== id), campaign];
    const saved = await saveWorkspace(state,revision,old ? 'campaign_updated' : 'campaign_created',id,campaign);
    return json({ campaign, ...saved });
  } catch(e) { return apiError(e); }
}
