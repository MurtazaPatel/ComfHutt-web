async (page) => {
  const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
  const now = Date.now(), out = { calls: [], screens: [], log: [] };
  const ctx = await page.context().browser().newContext(); const p = await ctx.newPage();
  const BASE = globalThis.__LOCAL || null;
  const jwt = () => { const t = Math.floor(Date.now()/1000); return `${b64({alg:'RS256',kid:'ins_x',typ:'JWT'})}.${b64({azp:'https://crux.comfhutt.com',exp:t+60,iat:t,iss:'https://clerk.comfhutt.com',nbf:t-10,sid:'sess_demo',sub:'user_demo',v:2,sts:'active'})}.${b64('x')}`; };
  const user = { object:'user', id:'user_demo', username:'demo_abcde', first_name:'Demo', last_name:null, primary_email_address_id:'e1', email_addresses:[{id:'e1',object:'email_address',email_address:'demo@example.com',verification:{status:'verified',strategy:'from_oauth_google'},linked_to:[]}], phone_numbers:[], external_accounts:[], web3_wallets:[], passkeys:[], enterprise_accounts:[], organization_memberships:[], public_metadata:{}, unsafe_metadata:{}, created_at:now, updated_at:now };
  const session = () => ({ object:'session', id:'sess_demo', status:'active', expire_at:now+6e8, abandon_at:now+9e8, last_active_at:Date.now(), last_active_organization_id:null, actor:null, tasks:null, user, public_user_data:{user_id:'user_demo',identifier:'demo@example.com'}, factor_verification_age:[0,-1], created_at:now, updated_at:now, last_active_token:{object:'token',jwt:jwt()} });
  const su = (done) => ({ object:'sign_up_attempt', id:'sua_demo', status: done?'complete':'missing_requirements', required_fields:['email_address','username'], optional_fields:[], missing_fields: done?[]:['username'], unverified_fields:[], verifications:{ email_address:{status:'verified',strategy:'from_oauth_google'}, phone_number:null, web3_wallet:null, external_account:{status:'verified',strategy:'oauth_google'} }, username: done?'demo_abcde':null, email_address:'demo@example.com', phone_number:null, web3_wallet:null, password_enabled:false, first_name:'Demo', last_name:null, unsafe_metadata:{}, public_metadata:{}, created_session_id: done?'sess_demo':null, created_user_id: done?'user_demo':null, abandon_at: now+8e7, legal_accepted_at:null });
  let done = false;
  const client = () => ({ object:'client', id:'client_demo', sessions: done?[session()]:[], sign_in:null, sign_up: done?null:su(false), last_active_session_id: done?'sess_demo':null, captcha_bypass:false, cookie_expires_at:null, last_authentication_strategy:null, created_at:now, updated_at:Date.now() });
  await p.route('https://clerk.comfhutt.com/v1/**', async (r) => {
    const q = r.request(), u = new URL(q.url()), m = u.searchParams.get('_method') || q.method();
    const h = { 'access-control-allow-origin':'https://crux.comfhutt.com', 'access-control-allow-credentials':'true', 'content-type':'application/json' };
    if (u.pathname === '/v1/environment') return r.continue();
    out.calls.push(`${Date.now()-now} ${m} ${u.pathname}`);
    const send = (response, c=true) => r.fulfill({ status:200, headers:h, body: JSON.stringify(c ? { response, client: client() } : response) });
    if (u.pathname.includes('/tokens')) return send({ object:'token', jwt: jwt() }, false);
    if (u.pathname.includes('/touch')) return send(session());
    if (u.pathname.includes('/sign_ups/')) { done = true; return send(su(true)); }
    if (u.pathname === '/v1/client') return r.fulfill({ status:200, headers:h, body: JSON.stringify({ response: client(), client:null }) });
    return send({});
  });
  await p.route('**/npm/@clerk/clerk-js@6/dist/clerk.browser.js', (r) => r.fulfill({ status:200, headers:{'content-type':'application/javascript','access-control-allow-origin':'*'}, path:'/Users/onlymac/Desktop/cgm21-work/launch/signin-replay/js/clerk.js' }));
  if (BASE) await p.route('https://crux.comfhutt.com/**', async (r) => { const u = new URL(r.request().url()); if (u.pathname.startsWith('/api')) return r.continue(); const res = await r.fetch({ url: BASE + u.pathname + u.search, maxRedirects: 0, headers: { ...r.request().headers(), 'x-forwarded-host':'crux.comfhutt.com','x-forwarded-proto':'https' } }).catch((e)=>null); return res ? r.fulfill({ response: res }) : r.abort(); });
  p.on('request', (r) => { if (r.url().includes('clerk')) out.log.push(`${Date.now()-now} REQ ${r.method()} ${r.url().slice(0,110)}`); });
  p.on('requestfailed', (r) => { if (r.url().includes('clerk')) out.log.push(`FAILED ${r.url().slice(0,90)} ${r.failure()?.errorText}`); });
  p.on('pageerror', (e) => out.log.push('ERR ' + e.message.slice(0,300)));
  p.on('console', (m) => { if (['error','warning'].includes(m.type())) out.log.push(m.text().slice(0,300)); });
  p.on('response', (r) => { if (r.status() >= 300 && r.url().includes('crux.comfhutt')) out.log.push(r.status()+' '+r.request().method()+' '+r.url().slice(0,120)); });
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) out.screens.push(`${Date.now()-now} NAV ${f.url().slice(0,110)}`); });
  await p.addInitScript(() => { window.addEventListener('unhandledrejection', (e) => console.error('UNHANDLED ' + (e.reason && e.reason.stack || e.reason))); });
  await p.goto('https://crux.comfhutt.com/signin/google?step=finish&return_to=%2Fask', { waitUntil: 'domcontentloaded' });
  let last = ''; for (let i=0;i<200;i++) { const h = await p.evaluate(() => document.querySelector('h1')?.textContent + ' | ' + location.pathname).catch(()=>'...'); if (h !== last) { out.screens.push(`${Date.now()-now} ${h}`); last = h; } await p.waitForTimeout(150); }
  out.clerk = await p.evaluate(() => ({ loaded: window.Clerk?.loaded, v: window.Clerk?.version, status: window.Clerk?.status })).catch(()=>null); await ctx.close(); return out;
}
