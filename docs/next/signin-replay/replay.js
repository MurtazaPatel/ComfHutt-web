// Real clerk-js 6 in a real browser, every answer of the sign-in service invented here. Nothing leaves this machine.
const { chromium } = require('playwright'); const crypto = require('crypto'); const fs = require('fs'); const path = require('path');
const [,, BASE = 'http://localhost:4100', only] = process.argv; const DIST = process.env.CLERK_DIST, KEY = fs.readFileSync(process.env.JWT_KEY);
const HOST = 'https://crux.comfhutt.com', API = 'https://clerk.comfhutt.com';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = () => { const t = Math.floor(Date.now()/1000), h = `${b64({alg:'RS256',kid:'ins_x',typ:'JWT'})}.${b64({azp:HOST,exp:t+60,iat:t+1,iss:API,nbf:t-10,sid:'sess_demo',sub:'user_demo',v:2,sts:'active'})}`; return `${h}.${crypto.sign('sha256',Buffer.from(h),KEY).toString('base64url')}`; };
const attr = (o={}) => ({enabled:false,required:false,used_for_first_factor:false,first_factors:[],used_for_second_factor:false,second_factors:[],verifications:[],verify_at_sign_up:false,...o});
const ENV = { object:'environment', id:'env', auth_config:{object:'auth_config',id:'a',single_session_mode:true,claimed_at:null,reverification:true}, maintenance_mode:false, client_debug_mode:false,
  display_config:{object:'display_config',id:'d',instance_environment_type:'production',application_name:'CRUX',theme:{},preferred_sign_in_strategy:'password',home_url:HOST,sign_in_url:HOST+'/signin',sign_up_url:HOST+'/signup',after_sign_in_url:HOST,after_sign_up_url:HOST,after_sign_out_all_url:HOST,after_sign_out_one_url:HOST,after_switch_session_url:HOST,captcha_public_key:null,captcha_widget_type:null,captcha_provider:'turnstile',branded:false},
  user_settings:{attributes:{email_address:attr({enabled:true,required:true}),username:attr({enabled:true,required:true}),phone_number:attr(),web3_wallet:attr(),first_name:attr(),last_name:attr(),password:attr({enabled:true})},social:{oauth_google:{enabled:true,required:false,authenticatable:true,strategy:'oauth_google',name:'Google'}},sign_in:{second_factor:{required:false,enabled:false}},sign_up:{captcha_enabled:false,progressive:true,mode:'public',legal_consent_enabled:false,custom_action_required:false},password_settings:{},passkey_settings:{},actions:{},enterprise_sso:{enabled:false},username_settings:{}},
  organization_settings:{enabled:false,domains:{}}, commerce_settings:{billing:{user:{enabled:false},organization:{enabled:false}}}, api_keys_settings:{} };
async function run(browser, name, o) {
  const t0 = Date.now(), calls = [], screens = [], log = []; const ms = () => String(Date.now()-t0).padStart(5);
  const ctx = await browser.newContext(); const p = await ctx.newPage(); const now = Date.now();
  const st = { made: o.start === 'missing', done: false, google: o.start === 'google' };
  const user = { object:'user',id:'user_demo',username:'demo_abcde',first_name:'Demo',last_name:null,primary_email_address_id:'e1',email_addresses:[{id:'e1',object:'email_address',email_address:'demo@example.com',verification:{status:'verified',strategy:'from_oauth_google'},linked_to:[]}],phone_numbers:[],external_accounts:[],web3_wallets:[],passkeys:[],enterprise_accounts:[],organization_memberships:[],public_metadata:{},unsafe_metadata:{},created_at:now,updated_at:now };
  const session = () => ({ object:'session',id:'sess_demo',status:'active',expire_at:now+6e8,abandon_at:now+9e8,last_active_at:Date.now(),last_active_organization_id:null,actor:null,tasks:null,user,public_user_data:{user_id:'user_demo',identifier:'demo@example.com'},factor_verification_age:[0,-1],created_at:now,updated_at:now,last_active_token:o.noToken?null:{object:'token',jwt:jwt()} });
  const su = () => ({ object:'sign_up_attempt',id:'sua_demo',status:st.done?'complete':'missing_requirements',required_fields:['email_address','username'],optional_fields:[],missing_fields:st.done?[]:['username'],unverified_fields:[],verifications:{email_address:{status:'verified',strategy:'from_oauth_google'},phone_number:null,web3_wallet:null,external_account:{status:'verified',strategy:'oauth_google'}},username:null,email_address:'demo@example.com',phone_number:null,web3_wallet:null,password_enabled:false,first_name:'Demo',last_name:null,unsafe_metadata:{},public_metadata:{},created_session_id:st.done?'sess_demo':null,created_user_id:st.done?'user_demo':null,abandon_at:now+8e7,legal_accepted_at:null });
  const si = () => ({ object:'sign_in_attempt',id:'sia_demo',status:'needs_identifier',supported_identifiers:['email_address'],supported_first_factors:null,supported_second_factors:null,first_factor_verification:o.cancel?{status:'unverified',strategy:'oauth_google',error:{code:'oauth_access_denied',message:'DEMO cancelled'}}:{status:'transferable',strategy:'oauth_google',error:{code:'external_account_not_found',message:'DEMO'}},second_factor_verification:null,identifier:null,user_data:null,created_session_id:null });
  const client = () => ({ object:'client',id:'client_demo',sessions:st.done&&!(o.lag&&Date.now()<st.doneAt+o.lag)?[session()]:[],sign_in:st.google&&!st.made?si():null,sign_up:st.made&&!st.done?su():null,last_active_session_id:st.done?'sess_demo':null,captcha_bypass:false,cookie_expires_at:null,last_authentication_strategy:null,created_at:now,updated_at:Date.now() });
  await p.route('**/*', async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.origin === API && u.pathname.startsWith('/npm/')) { const f = path.join(DIST, path.basename(u.pathname)); return fs.existsSync(f) ? r.fulfill({ status:200, headers:{'content-type':'application/javascript','access-control-allow-origin':'*'}, path:f }) : r.abort(); }
    if (u.origin === API) {
      const m = u.searchParams.get('_method') || q.method(), h = {'access-control-allow-origin':HOST,'access-control-allow-credentials':'true','content-type':'application/json'};
      const say = (b, s=200) => r.fulfill({status:s,headers:h,body:JSON.stringify(b)}), bad = (s, code) => { calls.push(`${ms()}   -> ${s} ${code}`); return say({errors:[{code,message:code,long_message:code}]}, s); };
      if (u.pathname === '/v1/environment') return say(ENV);
      calls.push(`${ms()} ${m} ${u.pathname}`);
      if (u.pathname === '/v1/client/handshake') { // What the real one does: hands the server fresh cookies and sends the browser back.
        const t = Math.floor(Date.now()/1000), x = 'Path=/; Domain=.comfhutt.com; Secure; SameSite=Lax', sfx = crypto.createHash('sha1').update(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY).digest('base64').replaceAll('+','-').replaceAll('/','_').slice(0,8);
        const j = jwt(), h = `${b64({alg:'RS256',kid:'ins_x',typ:'JWT'})}.${b64({handshake:['',`_${sfx}`].flatMap((e)=>[`__client_uat${e}=${t}; ${x}`,`__session${e}=${j}; Path=/; Secure; SameSite=Lax`])})}`;
        const to = new URL(u.searchParams.get('redirect_url')); await ctx.addCookies([{name:'__clerk_handshake',value:`${h}.${crypto.sign('sha256',Buffer.from(h),KEY).toString('base64url')}`,domain:'.comfhutt.com',path:'/',secure:true,sameSite:'Lax',expires:t+30}]);
        return r.fulfill({status:200,headers:{'content-type':'text/html'},body:`<script>location.replace(${JSON.stringify(to.href)})</script>`});
      }
      if (o.slow) await new Promise((x) => setTimeout(x, o.slow));
      if (u.pathname.includes('/tokens')) return o.tokens ? bad(o.tokens,'demo_tokens') : say({object:'token',jwt:jwt()});
      if (u.pathname.includes('/touch')) return o.touch === 'drop' ? r.abort() : o.touch ? bad(o.touch, 'demo_touch') : say({response:session(),client:client()});
      if (u.pathname === '/v1/client/sign_ups') { st.made = true; return say({response:su(),client:client()}); }
      if (u.pathname.includes('/sign_ups/')) { if (o.taken && !st.done) return bad(422,'demo_refused'); if (st.done) return bad(400,'demo_sign_up_finished'); st.done = true; st.doneAt = Date.now(); if (!o.noUat) await ctx.addCookies(['__client_uat','__client_uat_'+crypto.createHash('sha1').update(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY).digest('base64').replaceAll('+','-').replaceAll('/','_').slice(0,8)].map((name)=>({name,value:String(Math.floor(Date.now()/1000)),domain:'.comfhutt.com',path:'/',secure:true,sameSite:'Lax'}))); if (o.lost) return r.abort(); return say({response:su(),client:client()}); }
      if (u.pathname === '/v1/client') return say({response:client(),client:null});
      return say({response:null,client:client()});
    }
    if (u.origin === HOST) {
      if (u.pathname.startsWith('/_vercel')) return r.fulfill({status:204});
      if (q.headers()['next-action']) { calls.push(`${ms()} ACTION ${u.pathname}${u.search}`); if (o.action === 'fail') return r.fulfill({status:500,body:'x'}); }
      if (q.headers()['rsc'] && u.pathname==='/signin/google') { if (o.rsc) await new Promise((x)=>setTimeout(x,o.rsc)); if (o.rscfail && st.done) return r.fulfill({status:500,body:'x'}); }
      if (q.headers()['rsc'] && !/^\/(signin|signup|forgot-password)$/.test(u.pathname)) calls.push(`${ms()} RSC ${u.pathname}${u.search}`);
      const cookie = (await ctx.cookies(HOST+u.pathname)).map((c)=>c.name+'='+c.value).join('; '); const res = await r.fetch({url:BASE+u.pathname+u.search,maxRedirects:0,headers:{...q.headers(),cookie,host:'crux.comfhutt.com','x-forwarded-host':'crux.comfhutt.com','x-forwarded-proto':'https'}}).catch(() => null);
      if (res && res.status() >= 300) log.push((`${res.status()} ${u.pathname}${u.search} ${(res.headers().location ?? '').slice(0,60)}`+' reason='+(res.headers()['x-clerk-auth-reason']??'')).slice(-260));
      // Playwright does not see the request after a redirect, so a page redirect is played as a page that goes on by itself.
      if (res && res.status()>=300 && res.status()<400 && res.headers().location && q.resourceType()==='document') {
        const set = res.headersArray().filter((x)=>x.name.toLowerCase()==='set-cookie').map((x)=>x.value.split(';')[0]).map((v)=>({name:v.slice(0,v.indexOf('=')),value:v.slice(v.indexOf('=')+1),url:HOST})).filter((c)=>c.value);
        if (set.length) await ctx.addCookies(set);
        const to = new URL(res.headers().location, HOST).href.replace(BASE, HOST);
        return r.fulfill({status:200,headers:{'content-type':'text/html'},body:`<script>location.replace(${JSON.stringify(to)})</script>`});
      }
      return res ? r.fulfill({response:res}) : r.abort();
    }
    return r.abort();
  });
  p.on('pageerror', (e) => log.push('ERR '+e.message.slice(0,200)));
  p.on('framenavigated', (f) => { if (f===p.mainFrame()) screens.push(`${ms()} NAV ${f.url().replace(HOST,'')}`); });
  await p.addInitScript(() => { window.addEventListener('unhandledrejection', (e) => console.log('UNHANDLED '+(e.reason?.stack||e.reason))); });
  p.on('console', (m) => { if (m.text().startsWith('UNHANDLED')||m.text().includes('Clerk')) log.push(m.text().slice(0,300)); });
  const start = o.start === 'missing' ? '/signin/google?step=finish&return_to=%2Fask' : '/signin/google?return_to=%2Fask';
  await p.goto(HOST+start,{waitUntil:'domcontentloaded'}).catch((e)=>log.push(e.message));
  if (o.back) o.wait=22000;
  let last='', reloaded=false; const until = Date.now()+(o.wait??9000);
  while (Date.now()<until) { const h = await p.evaluate(()=>`${document.querySelector('h1')?.textContent} | ${location.pathname}`).catch(()=>last); if (h!==last){screens.push(`${ms()} ${h}`);last=h;} if (o.reload && st.done && !reloaded){reloaded=true;await p.waitForTimeout(o.reload);await p.goto(HOST+'/signin/google?step=finish&return_to=%2Fask').catch(()=>{});} if (o.back && last.endsWith('| /ask') && !reloaded) { reloaded=true; await p.goBack().catch(()=>{}); await p.waitForTimeout(600); last=''; continue; }
    if (last.endsWith('| /ask')||/not ready|did not/.test(last)) break; await p.waitForTimeout(60); }
  await p.screenshot({path:`${process.env.OUT||'/tmp'}/${name}.png`}).catch(()=>{}); await ctx.close();
  console.log(`\n### ${name}: ${last}\n`+[...screens,'--',...calls,'--',...log].join('\n'));
}
const ALL = { google404:{start:'missing',tokens:404,noToken:true,wait:12000}, touch404:{start:'missing',touch:404}, touch429:{start:'missing',touch:429,wait:12000}, twice:{start:'missing',twice:true}, back:{start:'google',back:true}, rscslow:{start:'google',rsc:900,wait:15000}, rscfail:{start:'google',rscfail:true,wait:12000}, plain:{start:'missing'}, whole:{start:'google'}, cancel:{start:'google',cancel:true}, slow:{start:'google',slow:1200,wait:20000}, reload:{start:'missing',reload:0}, late_reload:{start:'missing',reload:400,action:'fail'},
  lost:{start:'missing',lost:true}, touch500:{start:'missing',touch:500,wait:15000}, touchdrop:{start:'missing',touch:'drop',wait:15000}, touch401:{start:'missing',touch:401}, tokens500:{start:'missing',tokens:500,noToken:true,wait:15000}, action500:{start:'missing',action:'fail',wait:15000}, lag:{start:'missing',lag:2500,wait:15000}, refused:{start:'missing',taken:true} };
(async()=>{ const b = await chromium.launch(); const names = only?only.split(','):Object.keys(ALL); await Promise.all(names.map((n)=>run(b,n,ALL[n]))); await b.close(); })();
