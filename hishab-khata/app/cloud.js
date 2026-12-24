/* অনলাইন খাতা: একাউন্ট, ব্যাকআপ, একাধিক ব্যবহারকারী, ওয়েব। খাতা সব সময় ফোনে থাকে, ইন্টারনেট পেলে সার্ভারের সাথে মেলে */
const SRV = window.HK_API || 'https://hishab-khata.moniirr.workers.dev', SITE = 'https://moniirr11011.github.io/hishab-khata/app/';
const WEB = !NA && !inClaude(), HASC = !inClaude() && !!(window.crypto && crypto.subtle);
const ROLE = { owner: 'মালিক', mgr: 'ম্যানেজার', staff: 'কর্মচারী' };
let CL = null, Y = null, dirty = true, syB = false, syE = '', syT = 0, syLast = 0, lf = null; // CL: লগইন, Y: শেষবার মেলানো অবস্থা, lf: লগইনের ফর্ম
const devId = () => { let d = ''; try { d = localStorage.getItem('dev') || ''; if (!d) localStorage.setItem('dev', d = hexOf(crypto.getRandomValues(new Uint8Array(12)))); } catch (e) { d = d || uid('dev'); } return d; };
const hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const cbook = id => CL && CL.books.find(b => b.b === id), curB = () => S && S.cid ? cbook(S.cid) : null;
const EM = { taken: 'এই নম্বর বা ইমেইলে আগে থেকেই একাউন্ট আছে। “লগইন” চাপুন', bad: 'নম্বর বা পাসওয়ার্ড মেলেনি', login: 'মোবাইল নম্বর (01XXXXXXXXX) বা ইমেইল ঠিক করে লিখুন', slow: 'অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন', code: 'কোডটা ঠিক নয় বা মেয়াদ শেষ', seats: 'মালিকসহ ৫ জন পর্যন্ত রাখা যায়', many: 'এক একাউন্টে ৫টা দোকান রাখা যায়', plan: 'এর জন্য প্যাকেজ লাগবে', role: 'এটা শুধু মালিক করতে পারেন', gone: 'এই দোকানে আপনার অনুমতি নেই', net: 'ইন্টারনেট পাওয়া যাচ্ছে না', used: 'এই Google Play প্যাকেজ অন্য একাউন্টে চালু আছে', trx: 'ট্রানজেকশন নম্বর ঠিক করে লিখুন', trxused: 'এই ট্রানজেকশন নম্বর আগেই দেওয়া হয়েছে' };
const emsg = e => EM[(e && e.c) || ''] || 'এখন হচ্ছে না, একটু পরে আবার চেষ্টা করুন';
async function api(p, b = {}) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30000); let r, j;
  try { r = await fetch(SRV + '/api/' + p, { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json', ...(CL ? { Authorization: 'Bearer ' + CL.token } : {}) }, body: JSON.stringify(b) }); j = await r.json(); } catch (e) { throw { c: 'net' }; } finally { clearTimeout(t); }
  if (!r.ok) throw { c: j.e || 'server', s: r.status }; return j;
}
/* পাসওয়ার্ড ফোনেই গুলিয়ে ফেলা হয়, আসলটা কোথাও যায় না */
const stretch = async (id, pw) => hexOf(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('hishab-khata:' + id), iterations: 150000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']), 256));
const lid = s => { s = String(s || '').trim().toLowerCase().replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)); return s.includes('@') ? s : s.replace(/[\s-]/g, '').replace(/^\+?88(?=01)/, ''); };
const clSave = () => CL ? bkPut('cloudsess', CL) : bkDel('cloudsess');
const useMe = m => { Object.assign(CL, m); clSave(); const b = curB(); if (b && S.role !== b.role) { S.role = b.role; store0(); } };

/* ---------- খাতাকে লাইনে ভাঙা ও জোড়া ---------- */
const COL = ['accts', 'parties', 'items', 'staff', 'docs', 'notes'], LOCB = ['staffMode', 'pin'];
function recs(s) {
  const o = {}; for (const c of COL) for (const r of s[c] || []) o[c + ':' + r.id] = JSON.stringify(r);
  const b = { ...s.biz }; LOCB.forEach(k => delete b[k]); o['x:biz'] = JSON.stringify(b); o['x:cats'] = JSON.stringify({ v: s.cats });
  for (const k in s.att) if (Object.keys(s.att[k]).length) o['att:' + k] = JSON.stringify({ v: s.att[k] }); return o;
}
const SOFT = ['pics', 'done', 'note', 'edited', 'by'];
function merge(k, base, mine, theirs) { // দুজনে একই জিনিস বদলালে
  const b = base ? JSON.parse(base) : {}, a = JSON.parse(mine), t = JSON.parse(theirs), ch = (x, f) => JSON.stringify(x[f]) !== JSON.stringify(b[f]), o = { ...t };
  if (k === 'x:cats') return JSON.stringify({ v: [...new Set([...t.v, ...a.v])] });
  if (k.startsWith('att:')) return JSON.stringify({ v: { ...t.v, ...Object.fromEntries(Object.entries(a.v).filter(([f, v]) => v !== (b.v || {})[f])) } });
  const F = new Set([...Object.keys(a), ...Object.keys(b)]);
  if (k.startsWith('docs:') && base) { const hard = [...F].filter(f => !SOFT.includes(f)); if (hard.some(f => ch(a, f)) && [...new Set([...hard, ...Object.keys(t)])].some(f => !SOFT.includes(f) && ch(t, f))) { if (a.void) { o.void = true; o.why = a.why; } else toast('একটা এন্ট্রি অন্য ফোন থেকেও বদলানো হয়েছে, সেটাই রাখা হলো। “সব লেনদেন” দেখে নিন', 1); return JSON.stringify(o); } }
  if (!base) return theirs; for (const f of F) if (ch(a, f)) { if (f in a) o[f] = a[f]; else delete o[f]; } return JSON.stringify(o);
}
function apply(s, y, rows, force) { // সার্ভারের লাইন বসানো; নতুন খাতা ফেরত দেয়
  const now = recs(s), set = {}; let n = 0;
  for (const [k, rev, del, j] of rows) {
    const str = del ? null : JSON.stringify(j), cur = now[k] ?? null, sh = y.s[k], base = sh ? sh[1] : null; let v;
    if (force || cur === base) v = str; else if (str === null) v = cur; else if (cur === null) v = str; else v = cur === str ? cur : merge(k, base, cur, str);
    if (rev) y.s[k] = [rev, str]; else delete y.s[k]; if (v !== cur) { set[k] = v; now[k] = v; n++; }
  }
  if (!n) return null; const o = { ...s, att: { ...s.att } };
  for (const c of COL) { const m = {}; let any = 0; for (const k in set) if (k.startsWith(c + ':')) { m[k.slice(c.length + 1)] = set[k]; any = 1; } if (!any) continue; const l = []; for (const r of s[c] || []) if (r.id in m) { if (m[r.id] !== null) l.push(JSON.parse(m[r.id])); delete m[r.id]; } else l.push(r); for (const i in m) if (m[i] !== null) l.push(JSON.parse(m[i])); o[c] = l; }
  if (set['x:biz']) o.biz = { ...JSON.parse(set['x:biz']), staffMode: s.biz.staffMode, pin: s.biz.pin }; if (set['x:cats']) o.cats = JSON.parse(set['x:cats']).v;
  for (const k in set) if (k.startsWith('att:')) { if (set[k]) o.att[k.slice(4)] = JSON.parse(set[k]).v; else delete o.att[k.slice(4)]; }
  return counters(o);
}
/* প্রতিটা ফোন ও কম্পিউটারের নিজের নম্বরের সারি আছে, তাই অফলাইনে লিখলেও দুই মেমোর এক নম্বর হয় না */
function counters(o) { o.seq = o.docs.reduce((a, d) => Math.max(a, d.seq || 0), 0); o.nos = {}; for (const d of o.docs) if ((d.dv || 0) === (o.dv || 0)) o.nos[d.t] = Math.max(o.nos[d.t] || 0, d.no || 0); return o; }

/* ---------- মেলানো ---------- */
let store0 = store;
store = async function () { dirty = true; const r = await store0(); if (S && S.cid && CL) { clearTimeout(syT); syT = setTimeout(sync, 1500); syUI(); } return r; };
const yGet = async s => { const y = await bkGet('sync' + s.cid); return y && y.c >= 0 && y.t === s.yt ? y : { c: 0, k: null, s: {}, t: '' }; };
const ySave = async () => { S.yt = Y.t = uid('t'); await store0(); await bkPut('sync' + S.cid, Y); }; // খাতা আর মেলানোর তথ্য একই সময়ের কি না, চিহ্ন দিয়ে বোঝা যায়
const calm = () => !FORMS.includes(cur().v) && cur().v !== 'note' && !$('#sheet').classList.contains('on') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
async function pullAll(id, y, on) { for (let i = 0; i < 400; i++) { const r = await api('pull', { b: id, rev: y.c, k: y.k }); on(r); if (r.next) [y.c, y.k] = r.next; else { y.c = r.rev; y.k = null; return r; } } }
function patch(rows, force) { if (!rows.length) return; const n = apply(S, Y, rows, force); if (n) { S = n; R = K.replay(S); if (calm()) { const y = scrollY; render(); scrollTo(0, y); } } }
async function sync() {
  if (!CL || !S || !S.cid || syB || !cbook(S.cid)) return; syB = true; clearTimeout(syT); const id = S.cid; let more = false; syUI();
  try {
    if (!Y || Y.id !== id) { const y = await yGet(S); if (!S || S.cid !== id) return; Y = y; Y.id = id; }
    for (let i = 0; i < 8; i++) {
      let got = 0, stop = false; const r = await pullAll(id, Y, x => { if (!S || S.cid !== id) { stop = true; throw { c: 'switch' }; } got += x.rows.length; patch(x.rows); }); if (stop || !S || S.cid !== id) return;
      const b = cbook(id); if (b.lvl !== r.lvl || b.role !== r.role) { b.lvl = r.lvl; b.role = S.role = r.role; clSave(); got++; } if (got) await ySave();
      dirty = false; const now = recs(S), out = []; for (const k in now) if (!Y.s[k] || Y.s[k][1] !== now[k]) out.push([k, Y.s[k] ? Y.s[k][0] : 0, 0, now[k]]); for (const k in Y.s) if (Y.s[k][1] !== null && !(k in now)) out.push([k, Y.s[k][0], 1, Y.s[k][1]]);
      if (!out.length) { syE = ''; break; } if (r.lvl < (r.role === 'owner' ? 1 : 2)) { syE = 'plan'; break; }
      const part = []; let z = 0; for (const x of out) { if (part.length >= 300 || (z += x[3].length * 2) > 12e5 && part.length) break; part.push(x); }
      const p = await api('push', { b: id, rows: part }); if (!S || S.cid !== id) return; const ok = new Set(p.ok); for (const [k, , d, j] of part) if (ok.has(k)) Y.s[k] = [p.rev, d ? null : j]; if (Y.c === p.was) Y.c = p.rev;
      if (p.deny.length) { patch(p.deny, true); toast('এই বদল মালিক ছাড়া করা যায় না, তাই আগের মতো রাখা হলো', 1); } await ySave(); syE = ''; more = i === 7;
    }
  } catch (e) {
    if (!e || !e.c) { console.error(e); syE = 'server'; } else if (e.c !== 'switch') syE = e.c;
    if (syE === 'login') { CL = null; clSave(); toast('আবার লগইন করতে হবে', 1); } if (syE === 'gone') await lost(id);
  } finally { syB = false; syLast = Date.now(); syUI(); if (dirty && !syE || more) { clearTimeout(syT); syT = setTimeout(sync, 1500); } }
}
async function lost(id) { try { useMe(await api('me')); } catch (e) { return; } if (cbook(id) || !S || S.cid !== id) return; const w = S.role; if (w === 'owner') { unlink(); store0(); toast('অনলাইন কপি মোছা হয়েছে। এই ফোনের খাতা থেকে গেছে', 1); render(); } else { await leave(); toast('এই দোকানে আপনার অনুমতি আর নেই', 1); } }
const unlink = () => { bkDel('sync' + S.cid); delete S.cid; delete S.role; delete S.yt; Y = null; };
async function leave() { // এই ফোন থেকে চলতি দোকান সরানো
  if (S.cid) bkDel('sync' + S.cid); const o = S.bid, l = await bkIdx(); Y = null; syE = ''; if (o) bkDel(o); await bkPut('index', l);
  for (const b of l) { const x = await bkGet(b.id); if (x && x.v === 1) return openBook(x); } S = null; ST = []; if (NA && NA.setBook) NA.setBook(''); await store0(); render(); scrollTo(0, 0);
}
const pend = () => { if (!S || !S.cid || !Y) return 0; const now = recs(S); let n = 0; for (const k in now) if (!Y.s[k] || Y.s[k][1] !== now[k]) n++; return n; };
const syTxt = () => !S || !S.cid ? '' : !CL ? 'অনলাইনে যাচ্ছে না, লগইন করুন' : syB || (dirty && !syE) ? 'অনলাইনে সেভ হচ্ছে…' : syE === 'net' ? 'ইন্টারনেট নেই, পেলে নিজে যাবে' : syE === 'plan' ? 'অনলাইনে সেভ বন্ধ, প্যাকেজ লাগবে' : syE ? 'অনলাইনে যায়নি, আবার চেষ্টা হবে' : 'অনলাইনে সেভ আছে';
const syBad = () => S && S.cid && (!CL || syE);
function syUI() { document.querySelectorAll('[data-sy]').forEach(e => { e.textContent = syTxt(); e.className = syBad() ? 'o' : ''; }); }
setInterval(() => { if (document.hidden || !CL || !S || !S.cid) return; const w = Date.now() - syLast; if (w > (syE ? 30000 : Date.now() - lastAct < 120000 ? 12000 : 60000)) sync(); }, 3000);
let lastAct = Date.now(); ['click', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); addEventListener('online', () => sync());
if (WEB) addEventListener('beforeunload', e => { if (S && S.cid && (syB || dirty || syE)) { if (pend()) e.preventDefault(); } });

/* ---------- একাউন্ট ---------- */
const lInp = (k, n, o = {}) => `<label class="f"><span>${n}</span><input data-i="lgn" data-k="${k}" type="${o.t || 'text'}" value="${esc(lf[k] || '')}" placeholder="${o.ph || ''}" autocomplete="${o.ac || 'off'}" ${o.t === 'password' ? 'maxlength="100"' : ''} autocapitalize="none"></label>`;
const authH = () => {
  const m = lf.m, idF = lInp('id', 'মোবাইল নম্বর বা ইমেইল', { ph: '01XXXXXXXXX', ac: 'username' }), pwF = n => lInp('pw', n, { t: 'password', ac: m === 'login' ? 'current-password' : 'new-password' }), lk = (x, t) => `<button class="btn w" style="margin-top:10px" data-a="lmode" data-x="${x}">${t}</button>`, agree = `<p class="dim sm" style="margin-top:12px">একাউন্ট খুললে দোকানের হিসাব আমাদের অনলাইন সার্ভারে জমা থাকবে। <a href="https://moniirr11011.github.io/hishab-khata/privacy.html" target="_blank" rel="noopener" style="color:var(--redtx);font-weight:600">গোপনীয়তা নীতি</a></p>`;
  if (m === 'login') return `<div class="card">${idF}${pwF('পাসওয়ার্ড')}<button class="btn p w" data-a="lgo">লগইন</button></div>${lk('signup', 'নতুন একাউন্ট খুলি')}${lk('join', 'মালিক আমাকে কোড দিয়েছেন')}${lk('forgot', 'পাসওয়ার্ড ভুলে গেছি')}`;
  if (m === 'signup') return `<div class="card">${lInp('name', 'আপনার নাম', { ac: 'name' })}${idF}${pwF('নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}<button class="btn p w" data-a="lgo">একাউন্ট খুলুন</button>${agree}</div>${lk('login', 'আগে থেকেই একাউন্ট আছে')}${lk('join', 'মালিক আমাকে কোড দিয়েছেন')}`;
  if (m === 'join') return `<div class="card">${lInp('code', 'মালিকের দেওয়া ৮ অক্ষরের কোড', { ph: 'যেমন: ABCD2345' })}${CL ? '' : `${lInp('name', 'আপনার নাম', { ac: 'name' })}${idF}${pwF('পাসওয়ার্ড (নতুন হলে কমপক্ষে ৬ অক্ষর)')}`}<button class="btn p w" data-a="lgo">দোকানে ঢুকুন</button>${CL ? '' : '<p class="dim sm" style="margin-top:12px">আগে একাউন্ট থাকলে সেই নম্বর ও পাসওয়ার্ড দিন। না থাকলে নতুন একাউন্ট খুলে যাবে।</p>' + agree}</div>${CL ? '' : lk('login', 'লগইন')}`;
  return `<div class="card"><p style="margin-bottom:12px">একাউন্ট খোলার সময় যে ১২ অক্ষরের উদ্ধার কোড দেওয়া হয়েছিল, সেটা লাগবে।</p>${idF}${lInp('rc', 'উদ্ধার কোড')}${pwF('নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}<button class="btn p w" data-a="lgo">পাসওয়ার্ড বদলান</button></div>${lk('login', 'লগইন')}`;
};
const LT = { login: 'লগইন', signup: 'নতুন একাউন্ট', join: 'কোড দিয়ে যোগ দিন', forgot: 'পাসওয়ার্ড ভুলে গেছি' };
I.lgn = (v, d) => { lf[d.k] = v; }; A.lmode = d => { lf = { ...(lf || {}), m: d.x, pw: '' }; render(); scrollTo(0, 0); }; A.lx = () => { lf = null; if (S) back(); else render(); };
V.auth = p => { if (!lf) lf = { m: p.m || 'login' }; return { t: LT[lf.m], h: `<div style="max-width:560px;margin:auto">${authH()}</div>` }; };
A.auth = d => { if (!HASC) return toast('এই ফোনে অনলাইন খাতা চলে না। Android System WebView আপডেট করুন', 1); lf = { m: d.x || 'login' }; if (S) go('auth', { m: lf.m }); else { render(); scrollTo(0, 0); } };
const working = async (el, f) => { if (working.on) return; working.on = true; const t = el && el.innerHTML; if (el) { el.disabled = true; el.textContent = 'একটু অপেক্ষা করুন…'; } try { return await f(); } catch (e) { if (e && !e.c) console.error(e); toast(emsg(e), 1); } finally { working.on = false; if (el && el.isConnected) { el.disabled = false; el.innerHTML = t; } } };
A.lgo = (d, el) => working(el, async () => {
  const f = lf, id = lid(f.id), m = f.m; let r, j;
  if (!(m === 'join' && CL)) {
    if (!/^01\d{9}$/.test(id) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) throw { c: 'login' }; if ((f.pw || '').length < 6) return toast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', 1); if ((m === 'signup' || m === 'join') && !(f.name || '').trim()) return toast('আপনার নাম লিখুন', 1); if (m === 'join' && String(f.code || '').replace(/[^a-z0-9]/gi, '').length !== 8) throw { c: 'code' };
    const pw = await stretch(id, f.pw); if (m === 'login') r = await api('login', { id, pw }); else if (m === 'forgot') r = await api('forgot', { id, pw, rc: f.rc }); else try { r = await api('signup', { id, pw, name: f.name.trim(), t0: tStart() }); } catch (e) { if (m === 'join' && e.c === 'taken') r = await api('login', { id, pw }); else throw e; }
    CL = { token: r.token, ...r.me }; await clSave(); if (m === 'signup' && !tStart()) { try { localStorage.setItem('trial', today()); } catch (e) { } if (S) S.trial = today(); }
  }
  if (m === 'join') { j = await api('join', { code: f.code }); useMe(j.me); }
  if (r && r.rc) await rcShow(r.rc); lf = null; if (S && S.cid && !cbook(S.cid)) { if (S.role === 'owner') unlink(); else await leave(); } sendPlan(); await after(j && j.b);
});
const rcShow = rc => sheet('উদ্ধার কোড লিখে রাখুন', `<p style="margin-bottom:10px">পাসওয়ার্ড ভুলে গেলে এই কোড ছাড়া একাউন্ট ফেরানো যাবে না। খাতায় লিখে রাখুন বা নিজেকে WhatsApp এ পাঠান।</p><p style="font-size:26px;font-weight:700;letter-spacing:2px;text-align:center;padding:14px 0;user-select:all" id="rcv">${esc(rc.replace(/(.{4})(?=.)/g, '$1-'))}</p><div class="btns"><button class="btn" data-a="rccp">কপি করুন</button><button class="btn p" data-a="shx">লিখে রেখেছি</button></div>`);
A.rccp = () => copy('হিসাব খাতা উদ্ধার কোড: ' + $('#rcv').textContent);
async function after(b) { // লগইনের পর কোথায় যাবে
  if (b) return openCloud(b);
  if (S) { if (cur().v === 'auth') ST.pop(); if (!ST.length) ST = [{ v: 'home', p: {} }]; if (S.cid) { root('home'); const o = await api('book.open', { b: S.cid, dev: devId() }); if ((S.dv || 0) !== o.n) { S.dv = o.n; counters(S); await store0(); } return sync(); } if (cur().v === 'cloud') return render(); return go('cloud'); }
  if (CL.books.length === 1) return openCloud(CL.books[0].b); if (!CL.books.length) sf = {}; ST = []; render(); scrollTo(0, 0);
}

/* ---------- দোকান খোলা ---------- */
A.copen = (d, el) => working(el, () => openCloud(d.id));
async function openCloud(id) {
  const b = cbook(id); if (!b) throw { c: 'gone' }; if (S && S.cid === id) return root('home');
  const have = S || (await bkIdx0()).length ? (await bkIdx0()).find(x => x.cid === id) : null;
  if (have) { const x = await bkGet(have.id); if (x && x.v === 1) { if (S && !await park()) return toast('সেভ হচ্ছে না। জায়গা আছে কি না দেখুন', 1); openBook(x); return sync(); } }
  void sheet(esc(b.name), '<p id="dlp">অনলাইন থেকে খাতা আনা হচ্ছে…</p>');
  try {
    const o = await api('book.open', { b: id, dev: devId() }), y = { id, c: 0, k: null, s: {}, t: '' }; let x = blank({ name: b.name }), n = 0; x.cats = []; x.cid = id; x.role = o.role; if (o.n) x.dv = o.n; x.bid = uid('b');
    await pullAll(id, y, r => { n += r.rows.length; x = apply(x, y, r.rows, true) || x; const e = $('#dlp'); if (e) e.textContent = `অনলাইন থেকে ${q(n)}টা লেখা এসেছে…`; });
    counters(x); if (S && !await park()) return toast('সেভ হচ্ছে না। জায়গা আছে কি না দেখুন', 1); S = x; Y = y; await ySave(); closeSheet(); if (NA && NA.setBook) NA.setBook(S.bid); R = K.replay(S); dirty = false; syE = ''; root('home'); toast(b.name + ' খোলা হয়েছে');
  } finally { if ($('#dlp')) closeSheet(); }
}
const bkIdx0 = async () => { const l = await bkGet('index'); return Array.isArray(l) ? l : []; };
async function linkUp() { // এই খাতা অনলাইনে তোলা
  if (S.demo) return toast('নমুনা দোকান অনলাইনে রাখা যায় না। নিজের দোকান খুলুন', 1); if (lvl() < 1) return upsell(1); const r = await api('book.new', { name: S.biz.name }), o = await api('book.open', { b: r.b, dev: devId() }); S.cid = r.b; S.role = 'owner'; if (o.n) S.dv = o.n; if (!S.bid) { S.bid = uid('b'); if (NA && NA.setBook) NA.setBook(S.bid); } Y = { id: r.b, c: 0, k: null, s: {}, t: '' }; useMe(await api('me')); await ySave(); syE = ''; dirty = true; if (calm()) render(); sync();
}
A.clink = (d, el) => working(el, async () => { await linkUp(); if (cur().v === 'cloud') render(); });

/* ---------- অনলাইন খাতার পাতা ---------- */
let MB = null;
V.cloud = () => {
  const b = curB(), own = !S.cid || S.role === 'owner'; if (!CL) return { t: 'অনলাইন খাতা', g: 'cloud', h: `<div style="max-width:640px;margin:auto"><div class="card"><h2>ফোন হারালেও হিসাব থাকবে</h2><ol class="ol"><li><div><b>নিজে থেকে ব্যাকআপ</b><br>ইন্টারনেট পেলেই হিসাব অনলাইনে জমা হয়</div></li><li><div><b>কম্পিউটারেও চলবে</b><br>ব্রাউজারে লগইন করলে একই খাতা</div></li><li><div><b>৫ জন পর্যন্ত একসাথে</b><br>কর্মচারীর নিজের ফোনে, তার নিজের লগইনে</div></li></ol></div><button class="btn p w" data-a="auth" data-x="signup">নতুন একাউন্ট খুলি</button><button class="btn w" style="margin-top:10px" data-a="auth" data-x="login">লগইন</button><p class="dim sm" style="margin-top:12px">একাউন্ট না খুললে আপনার হিসাব আগের মতো শুধু এই ফোনেই থাকবে।</p></div>` };
  const oth = CL.books.filter(x => x.b !== S.cid);
  return { t: 'অনলাইন খাতা', g: 'cloud', h: `<div style="max-width:640px;margin:auto"><div class="card"><h2>${esc(S.biz.name)}</h2>${b ? `<p style="margin-bottom:10px"><b data-sy class="${syBad() ? 'o' : ''}">${syTxt()}</b></p><p class="dim sm">আপনি এই দোকানের ${ROLE[S.role]}।</p>${syE === 'plan' && own ? `<button class="btn p w" style="margin-top:10px" data-a="toplans" data-x="1">${ic('crown')}প্যাকেজ দেখুন</button>` : `<button class="btn w" style="margin-top:10px" data-a="synow">এখনই মেলান</button>`}` : S.demo ? '<p>এটা নমুনা দোকান, অনলাইনে রাখা যায় না।</p>' : `<p style="margin-bottom:10px">এই দোকানের হিসাব এখনও শুধু এই ফোনে আছে।</p><button class="btn p w" data-a="clink">${ic('save')}এই খাতা অনলাইনে রাখুন</button>`}</div>
  ${b && own ? `<div class="card"><h2>কারা এই খাতা চালায়</h2><div id="mb"><p class="dim">দেখা হচ্ছে…</p></div></div><div class="card"><h2>কম্পিউটারে খুলুন</h2><p style="margin-bottom:10px">ব্রাউজারে এই ঠিকানায় গিয়ে একই নম্বর ও পাসওয়ার্ড দিন।</p><p class="b" style="word-break:break-all;user-select:all">${SITE.replace('https://', '')}</p><div class="btns" style="margin-top:10px"><button class="btn" data-a="sitecp">ঠিকানা কপি করুন</button></div></div>` : ''}
  ${oth.length ? `<div class="card"><h2>আপনার অন্য অনলাইন দোকান</h2>${oth.map(x => `<button class="row" style="padding-inline:0" data-a="copen" data-id="${esc(x.b)}"><span class="av">${ic('shop')}</span><div><b>${esc(x.name)}</b><small>${ROLE[x.role]}${x.role === 'owner' ? '' : ', মালিক ' + esc(x.owner)}</small></div>${ic('right')}</button>`).join('')}</div>` : ''}
  <div class="card"><h2>একাউন্ট</h2><p>${esc(CL.name)}<br><span class="dim">${esc(bd(CL.login))}</span></p><div class="btns" style="margin-top:10px"><button class="btn" data-a="auth" data-x="join">কোড দিয়ে যোগ দিন</button><button class="btn" data-a="pwch">পাসওয়ার্ড বদলান</button><button class="btn" data-a="logout">লগআউট</button></div>${CL.admin && WEB ? '<button class="btn w" style="margin-top:10px" data-a="go" data-v="pays">বিকাশ পেমেন্ট অনুমোদন</button>' : ''}</div>
  <div class="card"><h2>অনলাইন থেকে মোছা</h2><div class="btns" style="margin:0">${b && own ? '<button class="btn" data-a="bdel">এই দোকানের অনলাইন কপি মুছুন</button>' : ''}<button class="btn" data-a="udel">একাউন্ট মুছুন</button></div></div></div>`, after: () => { if (b && own) mbLoad(); } };
};
A.synow = async () => { await sync(); if (!syE) toast('সব মিলে গেছে'); else toast(EM[syE] || 'এখন হচ্ছে না', 1); if (S && cur().v === 'cloud') render(); }; A.sitecp = () => copy(SITE);
async function mbLoad() {
  try { MB = await api('members', { b: S.cid }); } catch (e) { const x = $('#mb'); if (x) x.innerHTML = `<p class="dim">${emsg(e)}</p>`; return; } const e = $('#mb'); if (!e) return;
  e.innerHTML = `<div>${MB.m.map(x => `<div class="row" style="padding-inline:0"><span class="av">${esc(x.name[0])}</span><div><b>${esc(x.name)}</b><small>${ROLE[x.role]}, ${esc(bd(x.login))}</small></div>${x.role === 'owner' ? '' : `<button class="r b" style="min-height:44px;padding:0 8px" data-a="mdel" data-id="${esc(x.uid)}">বাদ দিন</button>`}</div>`).join('')}${MB.inv.map(x => `<div class="row" style="padding-inline:0"><span class="av">${ic('mail')}</span><div><b>${esc(x.name)}</b><small>কোড দেওয়া হয়েছে, এখনও ঢোকেনি</small></div><button class="r b" style="min-height:44px;padding:0 8px" data-a="invx" data-id="${esc(x.ch)}">বাতিল</button></div>`).join('')}</div>${MB.m.length + MB.inv.length < MB.seats ? `<button class="btn w" style="margin-top:10px" data-a="inv">${ic('plus')}নতুন কাউকে যোগ করুন${MB.lvl < 2 ? ' ' + ic('crown') : ''}</button>` : `<p class="dim sm">মালিকসহ ${q(MB.seats)} জন হয়ে গেছে।</p>`}`;
}
let ivR = 'staff'; const ivH = () => `<label class="f"><span>নাম</span><input id="ivn" placeholder="যেমন: সুমন"></label><span class="lb">সে কী করতে পারবে?</span>${[['staff', 'কর্মচারী', 'বিক্রি, কেনা, আদায় ও খরচ লিখতে পারবে। লাভ দেখবে না, পুরনো এন্ট্রি বদলাতে বা বাতিল করতে পারবে না।'], ['mgr', 'ম্যানেজার', 'মালিকের মতো সব পারবে, শুধু লোক যোগ-বাদ ও খাতা মোছা ছাড়া।']].map(x => `<label class="row" style="padding-inline:0;cursor:pointer"><input type="radio" name="ivr" value="${x[0]}" ${ivR === x[0] ? 'checked' : ''} style="width:22px;height:22px;flex:none"><div><b>${x[1]}</b><small style="white-space:normal">${x[2]}</small></div></label>`).join('')}<button class="btn p w" style="margin-top:12px" data-a="ivok">কোড বানান</button>`;
A.inv = async () => { if ((curB() || {}).lvl < 2) return upsell(2); const v = await sheet('নতুন কাউকে যোগ করুন', ivH()); if (!v) return; await working(null, async () => { const r = await api('invite', { b: S.cid, role: v.r, name: v.n }), c = r.code.replace(/(.{4})(?=.)/, '$1-'); mbLoad(); shT = `${v.n}, ${S.biz.name} এর হিসাব খাতায় যোগ দিন।\n\n১. হিসাব খাতা অ্যাপ খুলুন, অথবা এই ঠিকানায় যান:\n${SITE}?join=${r.code}\n২. “মালিক আমাকে কোড দিয়েছেন” চাপুন\n৩. কোড: ${c}\n\nকোড ৭ দিন চলবে, একবারই কাজ করবে।`; void sheet('কোড তৈরি হয়েছে', `<p style="font-size:30px;font-weight:700;letter-spacing:3px;text-align:center;padding:12px 0;user-select:all">${c}</p><p class="dim" style="margin-bottom:12px">${esc(v.n)} কে এই কোড দিন। ৭ দিন চলবে, একবারই কাজ করবে।</p><div class="btns">${NA ? '<button class="btn p" data-a="snd" data-x="any" data-p="">পাঠান</button>' : `<a class="btn p" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shT)}">WhatsApp</a>`}<button class="btn" data-a="cpy">কপি করুন</button></div>`); }); };
A.ivok = () => { const n = $('#ivn').value.trim(), r = document.querySelector('[name=ivr]:checked').value; if (!n) return toast('নাম লিখুন', 1); ivR = r; closeSheet({ n, r }); };
A.mdel = async d => { const x = MB.m.find(y => y.uid === d.id); if (await ask('বাদ দেবেন?', `${x.name} আর এই খাতা খুলতে পারবে না। তার লেখা এন্ট্রি থেকে যাবে।`, 'হ্যাঁ, বাদ দিন')) working(null, async () => { await api('member.del', { b: S.cid, uid: d.id }); mbLoad(); }); };
A.invx = d => working(null, async () => { await api('uninvite', { b: S.cid, ch: d.id }); mbLoad(); });
const askPw = (t, p, yes) => sheet(t, `<p style="margin-bottom:12px">${p}</p><input id="apw" type="password" autocomplete="current-password" placeholder="আপনার পাসওয়ার্ড" aria-label="পাসওয়ার্ড"><div class="btns"><button class="btn" data-a="shx">না, থাক</button><button class="btn p" data-a="apok">${yes}</button></div>`); A.apok = () => closeSheet($('#apw').value);
A.bdel = async () => { const v = await askPw('অনলাইন কপি মুছবেন?', 'অনলাইনের হিসাব চিরতরে মুছে যাবে, আর যারা যোগ দিয়েছে তারা আর খুলতে পারবে না। এই ফোনের খাতা থেকে যাবে।', 'মুছুন'); if (v) working(null, async () => { await api('book.del', { b: S.cid, pw: await stretch(CL.login, v) }); unlink(); await store0(); useMe(await api('me')); toast('অনলাইন কপি মোছা হয়েছে'); render(); }); };
A.udel = async () => { const v = await askPw('একাউন্ট মুছবেন?', 'আপনার একাউন্ট ও আপনার সব অনলাইন দোকান চিরতরে মুছে যাবে। আগে ব্যাকআপ ফাইল নিন।' + (NA ? ' Google Play এর প্যাকেজ আলাদা করে বন্ধ করতে হবে।' : ''), 'চিরতরে মুছুন'); if (v) working(null, async () => { await api('del', { pw: await stretch(CL.login, v) }); await out(); toast('একাউন্ট মোছা হয়েছে'); }); };
A.pwch = async () => { const v = await sheet('পাসওয়ার্ড বদলান', '<label class="f"><span>এখনকার পাসওয়ার্ড</span><input id="po" type="password" autocomplete="current-password"></label><label class="f"><span>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</span><input id="pn" type="password" autocomplete="new-password"></label><p class="dim sm" style="margin-bottom:12px">অন্য সব ফোন ও কম্পিউটার থেকে লগআউট হয়ে যাবে।</p><button class="btn p w" data-a="pwok">বদলান</button>'); if (v) working(null, async () => { const r = await api('pass', { old: await stretch(CL.login, v.o), pw: await stretch(CL.login, v.n) }); await rcShow(r.rc); toast('পাসওয়ার্ড বদলেছে'); }); };
A.pwok = () => { const o = $('#po').value, n = $('#pn').value; if (n.length < 6) return toast('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', 1); closeSheet({ o, n }); };
async function out() { // এই যন্ত্র থেকে বেরোনো: ওয়েবে সব মুছে যায়, ফোনে নিজের দোকান থাকে, অন্যের দোকান মুছে যায়
  CL = null; syE = ''; await clSave(); const l = await bkIdx0(); for (const b of l) if (!S || b.id !== S.bid) { const x = await bkGet(b.id); if (x && x.cid && (WEB || x.role !== 'owner')) { bkDel(b.id); bkDel('sync' + x.cid); l.splice(l.indexOf(b), 1, null); } } await bkPut('index', l.filter(Boolean));
  if (S && S.cid && (WEB || S.role !== 'owner')) await leave(); else if (S) root('home'); else { ST = []; render(); }
}
A.logout = async () => { const n = pend(); if (n) await sync(); const k = pend(); if (!await ask('লগআউট করবেন?', k ? `${q(k)}টা লেখা এখনও অনলাইনে যায়নি।${WEB || (S.cid && S.role !== 'owner') ? ' লগআউট করলে সেগুলো হারিয়ে যাবে।' : ''}` : WEB ? 'এই কম্পিউটার থেকে খাতা সরে যাবে। আবার লগইন করলে ফিরে আসবে।' : 'আবার লগইন করলে অনলাইনে সেভ চালু হবে।', 'লগআউট')) return; try { await api('logout'); } catch (e) { } await out(); };
/* Google Play এ কেনা প্যাকেজ একাউন্টে জানানো, যাতে ওয়েব ও কর্মচারীর ফোনেও চলে */
let planAt = 0; async function sendPlan() { if (!NA || !CL) return; const p = play(); if (!p.j || !p.s || Date.now() - planAt < 36e5) return; planAt = Date.now(); try { useMe(await api('plan', { j: p.j, s: p.s })); sync(); } catch (e) { if (e.c === 'used') toast(EM.used, 1); else planAt = 0; } }

/* ওয়েবে বিকাশে প্যাকেজ: নম্বর বসানো থাকলেই দেখায়। অ্যাপে দেখায় না, কারণ Play Store এর নিয়মে সেখানে Google Play দিয়েই কিনতে হয় */
const WP = { 1: { monthly: 287, halfyear: 1630, yearly: 3064 }, 2: { monthly: 575, halfyear: 3260, yearly: 6136 } };
A.webbuy = () => { if (!CL) return A.auth({ x: 'login' }); const f = F(); go('paybk', { n: +f.n, per: f.per }); };
V.paybk = (p, c) => { if (!c.f) c.f = { trx: '', phone: /^01\d{9}$/.test(CL.login) ? CL.login : '' }; const a = WP[p.n][p.per]; return { t: 'বিকাশে পেমেন্ট', h: `<div style="max-width:560px;margin:auto"><div class="card"><div class="sumr"><span>${PN[p.n]}, ${PER.find(x => x[0] === p.per)[1]}</span><b>${m(a)}</b></div></div><div class="card"><ol class="ol"><li><div>বিকাশ অ্যাপে <b>পেমেন্ট</b> চাপুন</div></li><li><div>এই নম্বর দিন: <b style="user-select:all">${esc(CL.bkash)}</b></div></li><li><div>টাকার পরিমাণ <b>${m(a)}</b></div></li><li><div>পেমেন্ট শেষে যে <b>ট্রানজেকশন নম্বর</b> (TrxID) আসে, নিচে লিখুন</div></li></ol></div><div class="card">${inp('trx', 'ট্রানজেকশন নম্বর', { ph: 'যেমন: BLK7XXXXXX' })}${inp('phone', 'যে নম্বর থেকে টাকা দিয়েছেন', { type: 'tel' })}</div><p class="dim sm">টাকা মিলিয়ে সাধারণত এক দিনের মধ্যে প্যাকেজ চালু হয়। নিজে থেকে আবার টাকা কাটে না।</p></div>`, foot: '<button class="btn p w" data-a="paygo">জমা দিন</button>' }; };
A.paygo = (d, el) => working(el, async () => { const f = F(), p = cur().p; useMe(await api('pay', { plan: p.n, months: PER.find(x => x[0] === p.per)[2], trx: f.trx, phone: lid(f.phone) })); toast('জমা হয়েছে। মিলিয়ে প্যাকেজ চালু করা হবে'); back(); });
const payNote = () => { const p = CL && (CL.pays || [])[0]; return !p ? '' : p.st === 'wait' ? `<div class="say">বিকাশ পেমেন্ট ${m(p.amount)} (${esc(p.trx)}) মেলানো হচ্ছে।</div>` : p.st === 'no' ? `<div class="say warn">বিকাশ পেমেন্ট ${esc(p.trx)} মেলেনি। ভুল হলে ইমেইল করুন: ${MAIL}</div>` : ''; };
let PL = null; V.pays = () => ({ t: 'বিকাশ পেমেন্ট', h: `<div style="max-width:640px;margin:auto"><p class="dim" style="margin-bottom:12px">নিজের বিকাশ স্টেটমেন্টে ট্রানজেকশন নম্বর ও টাকা মিলিয়ে তারপর অনুমোদন দিন।</p><div id="py"></div></div>`, after: async () => { try { PL = (await api('pay.list')).l; } catch (e) { return toast(emsg(e), 1); } const e = $('#py'); if (e) e.innerHTML = PL.length ? PL.map(x => `<div class="card"><div class="sumr"><b style="user-select:all">${esc(x.trx)}</b><b>${m(x.amount)}</b></div><p class="dim sm">${esc(x.name)}, ${esc(bd(x.login))}<br>পাঠিয়েছে ${esc(bd(x.phone))}, ${PN[x.plan]} ${q(x.months)} মাস, ${ds(iso(new Date(x.at)))}</p>${x.st === 'wait' ? `<div class="btns"><button class="btn" data-a="payset" data-id="${esc(x.trx)}" data-x="">মেলেনি</button><button class="btn p" data-a="payset" data-id="${esc(x.trx)}" data-x="1">টাকা পেয়েছি, চালু করুন</button></div>` : `<p class="b">${x.st === 'ok' ? 'চালু করা হয়েছে' : 'বাতিল'}</p>`}</div>`).join('') : '<div class="empty">কোনো পেমেন্ট নেই।</div>'; } });
A.payset = async d => { if (await ask(d.x ? 'টাকা পেয়েছেন?' : 'মেলেনি?', d.x ? 'প্যাকেজ সাথে সাথে চালু হয়ে যাবে।' : 'এই পেমেন্ট বাতিল দেখাবে।')) working(null, async () => { await api('pay.set', { trx: d.id, ok: d.x ? 1 : 0 }); render(); }); };

/* শুরু: আগের লগইন ফেরানো */
async function cloudStart() {
  if (!HASC) return; CL = await bkGet('cloudsess'); if (!CL || !CL.token || !Array.isArray(CL.books)) CL = null;
  if (CL && S && S.cid) dirty = true; const jc = WEB && (location.search.match(/[?&]join=([A-Za-z0-9]{8})\b/) || [])[1]; if (jc) { history.replaceState(null, '', location.pathname); lf = { m: 'join', code: jc }; if (S) ST = [{ v: 'home', p: {} }, { v: 'auth', p: { m: 'join' } }]; }
}
async function cloudGo() { if (!CL) return; try { useMe(await api('me')); } catch (e) { if (e.c === 'login') { CL = null; clSave(); } else return void (syE = e.c, syUI()); } if (!CL) return; sendPlan(); if (S && S.cid) { if (cbook(S.cid)) await sync(); else await lost(S.cid); } if (S && calm() && cur().v === 'home') render(); if (!S && !lf && !sf) render(); }
