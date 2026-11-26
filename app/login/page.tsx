import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { accessConfigured, SESSION_COOKIE, validSession } from '../../src/access.mjs';
import { storageMode } from '../../lib/server/database';
import LoginForm from './login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (validSession((await cookies()).get(SESSION_COOKIE)?.value, process.env)) redirect('/');
  const configured = accessConfigured(process.env) && storageMode() !== 'unconfigured';
  return <main className="login-page">
    <section className="login-story" aria-labelledby="workspace-title">
      <div className="login-brand"><span className="brand-symbol"><span/><span/><span/></span><span>CampusFest <small>GROWTH CENTER</small></span></div>
      <div className="login-story-main"><span className="login-eyebrow">EVIDENCE BEFORE ACTION</span><h1 id="workspace-title">A shared workspace for a stronger festival plan.</h1><p>Understand attendance, compare campaigns and turn a useful finding into an owned next step.</p>
      <ul><li><strong>Explore the history</strong><span>Replay the dated funnel and inspect the original records.</span></li><li><strong>Make the plan concrete</strong><span>Connect budgets, conversion assumptions and campaign owners.</span></li><li><strong>Keep control of actions</strong><span>Review an analyst suggestion before creating a task.</span></li></ul></div>
      <p className="login-story-footer">RISA Growth APM assignment · Prem R<br/>Synthetic historical data · Separate future planning assumptions</p>
    </section>
    <section className="login-panel" aria-labelledby="signin-title"><div className="login-card"><span className="login-access-label">{storageMode() === 'local' ? 'LOCAL REVIEW PREVIEW' : 'SHARED REVIEWER ACCESS'}</span><h2 id="signin-title">Open the workspace</h2><p>{storageMode() === 'local' ? 'Explore a local copy of the festival workspace. Saved changes stay in this preview and AI provider calls are disabled.' : 'Use the password shared by the workspace owner. Everyone with access works on the same saved plan.'}</p><LoginForm configured={configured} localPreview={storageMode() === 'local'}/><p className="login-help">{storageMode() === 'local' ? 'Local demo access is available only in development. Hosted workspaces require the private reviewer password.' : 'Need access? Ask the workspace owner for the reviewer password.'}</p></div></section>
  </main>;
}
