import { apiError, json, stateResponse } from '../workspace';
export async function GET(request: Request) { try { return json(await stateResponse(request)); } catch(e) { return apiError(e); } }
