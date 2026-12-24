/* মূল অংশ: ডেটা রাখা, স্ক্রিন বদলানো, সংখ্যা ও তারিখ */
const K = Khata, r2 = K.r2, $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf0 = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 3 }), nf2 = new Intl.NumberFormat('bn-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const bd = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const q = n => nf0.format(n || 0);
const m = n => { n = r2(n || 0); return (n < 0 ? '−' : '') + '৳' + (Number.isInteger(n) ? nf0 : nf2).format(Math.abs(n)); };
const num = s => { const t = String(s ?? '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[,৳\s]/g, ''); if (t === '') return 0; const n = Number(t); return Number.isFinite(n) ? n : NaN; };
const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => iso(new Date()), addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
const MON = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'], DAY = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const dl = s => { if (!s) return ''; const [y, mo, d] = s.split('-'); return bd(+d) + ' ' + MON[mo - 1] + ' ' + bd(y); };
const ds = s => { if (!s) return ''; const [y, mo, d] = s.split('-'); return bd(d + '/' + mo + '/' + y.slice(2)); };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);


const LOGO = `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 55c11-4 23-3 32 4v23c-9-6-21-7-32-3z" fill="#fff"/><path d="M82 55c-11-4-23-3-32 4v23c9-6 21-7 32-3z" fill="#c9dcf0"/><rect x="29" y="36" width="10" height="13" rx="2.500" fill="#7fb4e8"/><rect x="45" y="27" width="10" height="23" rx="2.500" fill="#b7d6f5"/><rect x="61" y="17" width="10" height="32" rx="2.500" fill="#f2b233"/></svg>`;

/* ---------- ডেটা ---------- */
let S = null, R = null, ST = [], hide = false;
const DBN = 'hishabkhata', KEY = 'state';
const idb = () => new Promise((ok, no) => { const o = indexedDB.open(DBN, 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onsuccess = () => ok(o.result); o.onerror = () => no(o.error); });
const NA = window.Native || null; // ফোনের অ্যাপে চললে
async function load() { if (NA) { const s = NA.load(); return s ? JSON.parse(s) : null; } try { const db = await idb(); return await new Promise((ok, no) => { const r = db.transaction('kv').objectStore('kv').get(KEY); r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch (e) { try { return JSON.parse(localStorage.getItem(DBN)); } catch (e) { return null; } } }
async function store() { if (NA) { if (S ? !NA.save(JSON.stringify(S)) : !NA.clear()) toast('সেভ হচ্ছে না। ফোনে জায়গা আছে কি না দেখুন', 1); return; } try { const db = await idb(); await new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(JSON.parse(JSON.stringify(S)), KEY); t.oncomplete = ok; t.onerror = no; }); } catch (e) { try { localStorage.setItem(DBN, JSON.stringify(S)); } catch (e) { toast('এই ব্রাউজারে সেভ হচ্ছে না। ব্যাকআপ নিয়ে রাখুন', 1); } } }
const commit = () => { R = K.replay(S); store(); };
const EXP = ['দোকান ভাড়া', 'বিদ্যুৎ বিল', 'মোবাইল ও ইন্টারনেট', 'গাড়ি ভাড়া', 'চা নাস্তা', 'প্যাকেট ও ব্যাগ', 'মেরামত', 'সমিতি ও চাঁদা', 'লোনের সুদ', 'ট্যাক্স ও লাইসেন্স', 'অন্যান্য খরচ'];
const INC = ['কমিশন', 'পুরনো মাল বা কার্টন বিক্রি', 'ভাড়া পেলাম', 'অন্যান্য আয়'];
const blank = biz => ({ v: 1, biz: { vat: false, vatRate: 0, lock: '', pin: '', staffMode: false, ...biz }, accts: [], parties: [], items: [], staff: [], cats: [...EXP], docs: [], att: {}, seq: 0, nos: {}, bk: '' });

const acct = id => S.accts.find(a => a.id === id) || { name: '' }, party = id => S.parties.find(a => a.id === id), item = id => S.items.find(a => a.id === id) || { name: 'মুছে ফেলা মাল', unit: '' }, staffer = id => S.staff.find(a => a.id === id) || { name: '' }, docu = id => S.docs.find(d => d.id === id);
const B = a => R.bal[a] || 0, due = p => p.type === 'c' ? B('ar:' + p.id) : -B('ap:' + p.id), kindBal = k => r2(S.accts.filter(a => a.kind === k).reduce((s, a) => s + B('ac:' + a.id), 0));
const KIND = { cash: 'ক্যাশ', bank: 'ব্যাংক', mfs: 'মোবাইল ব্যাংকিং' };
const T = { // এন্ট্রির ধরন: নাম, আইকন, দিক, নম্বরের অক্ষর
  sale: ['বিক্রি', 'sell', 'in', 'বি'], purchase: ['কেনা', 'buy', 'out', 'কে'], sret: ['বিক্রি ফেরত', 'back', 'out', 'বিফ'], pret: ['কেনা ফেরত', 'back2', 'in', 'কেফ'], receipt: ['বাকি আদায়', 'in', 'in', 'আ'], payment: ['পাওনা শোধ', 'out', 'out', 'শো'], expense: ['খরচ', 'exp', 'out', 'খ'], income: ['অন্য আয়', 'in', 'in', 'আয়'], transfer: ['টাকা সরানো', 'swap', '', 'স'], capital: ['মালিক টাকা দিলেন', 'owner', 'in', 'মা'], draw: ['মালিক টাকা নিলেন', 'owner', 'out', 'মা'], loanin: ['ধারের টাকা এলো', 'loan', 'in', 'ধা'], loanout: ['ধারের টাকা গেল', 'loan', 'out', 'ধা'], asset: ['আসবাব ও যন্ত্রপাতি কেনা', 'asset', 'out', 'সম্প'], dep: ['সম্পদের ক্ষয়', 'asset', '', 'ক্ষ'], salary: ['বেতন', 'staff', 'out', 'বে'], staffpay: ['কর্মচারীকে টাকা', 'staff', 'out', 'বে'], close: ['দিন শেষ', 'sun', '', 'দি'], adjust: ['স্টক ঠিক করা', 'adj', '', 'স্ট'], quote: ['দরপত্র', 'quote', '', 'দ'], po: ['মালের অর্ডার', 'quote', '', 'অ'], open: ['শুরুর জের', 'book', '', '']
};
const dno = d => d.no ? T[d.t][3] + '-' + (d.dv ? bd(d.dv) + '-' : '') + bd(String(d.no).padStart(4, '0')) : ''; // dv: অনলাইন খাতায় কোন ফোনের সারি
const dname = d => d.t === 'open' ? 'শুরুর জের: ' + d.note : d.party ? (party(d.party) || {}).name : (d.t === 'sret' || d.t === 'pret') && docu(d.ref) ? dname(docu(d.ref)) : d.t === 'sale' ? (d.cname || 'নগদ কাস্টমার') : d.t === 'purchase' ? 'নগদ কেনা' : d.cat || d.who || (d.staff && staffer(d.staff).name) || (d.item && item(d.item).name) || (d.t === 'transfer' ? acct(d.acct).name + ' থেকে ' + acct(d.to).name : '') || d.note || T[d.t][0];
const damt = d => (R.info[d.id] || {}).total ?? d.amount ?? 0;
const anm = a => { const [k, ...x] = a.split(':'), v = x.join(':'); return { ac: () => acct(v).name, ar: () => 'কাস্টমার: ' + (party(v) || {}).name, ap: () => 'সরবরাহকারী: ' + (party(v) || {}).name, st: () => 'কর্মচারী: ' + staffer(v).name, ln: () => 'ধার: ' + v, ex: () => 'খরচ: ' + v, oi: () => 'আয়: ' + v, inv: () => 'মালের স্টক', fa: () => 'আসবাব ও যন্ত্রপাতি', ad: () => 'জমা হওয়া ক্ষয়', vo: () => 'ভ্যাট (বিক্রি)', vi: () => 'ভ্যাট (কেনা)', cap: () => 'মূলধন', drw: () => 'মালিকের উত্তোলন', sal: () => 'বিক্রি', srt: () => 'বিক্রি ফেরত', sds: () => 'দেওয়া ছাড়', dlv: () => 'ডেলিভারি আয়', pds: () => 'পাওয়া ছাড়', cg: () => 'বিক্রি হওয়া মালের দাম', ls: () => 'মাল নষ্ট, ঘাটতি বা বাড়তি', dp: () => 'সম্পদের ক্ষয় (খরচ)', cs: () => 'ক্যাশ কম-বেশি' }[k]?.() ?? a; };

/* আগে থেকেই থাকা গরমিল (যেমন দুই ফোনে একসাথে শেষ মালটা বিক্রি) নতুন কাজ আটকায় না, শুধু নতুন গরমিল আটকায় */
const ek = e => e.k + ':' + (e.d && e.d.id) + ':' + (e.item || ''), newErr = r => { const o = {}; R.errs.forEach(e => { o[ek(e)] = Math.max(o[ek(e)] || 0, e.short || 0); }); return r.errs.find(e => !(ek(e) in o) || (e.short || 0) > o[ek(e)] + 1e-6); };
/* নতুন/বদলানো এন্ট্রি জমা: আগে পুরো হিসাব চালিয়ে দেখে, ভুল হলে সেভ করে না */
function tryDoc(d) {
  if (d.date > today()) return 'সামনের তারিখে এন্ট্রি দেওয়া যায় না';
  const old = docu(d.id), lk = S.biz.lock;
  if (lk && (d.date <= lk || (old && old.date <= lk))) return dl(lk) + ' পর্যন্ত হিসাব বন্ধ করা আছে। সেটিংস থেকে খুলে নিন';
  const n = { ...S, docs: old ? S.docs.map(x => x.id === d.id ? d : x) : [...S.docs, d] }, e = newErr(K.replay(n));
  if (e) return e.k === 'stock' ? (e.d.id === d.id ? `“${item(e.item).name}” স্টকে কম আছে, ${q(e.short)} ${item(e.item).unit} কম পড়ছে। আগে মাল কেনা লিখুন, অথবা স্টক গুনে ঠিক করুন` : `এটা করলে ${ds(e.d.date)} তারিখের ${dno(e.d)} এন্ট্রিতে “${item(e.item).name}” কম পড়ে যায়`) : e.k === 'over' ? 'যত মাল ছিল তার চেয়ে বেশি ফেরত হচ্ছে' : e.k === 'noref' ? 'এর ফেরত এন্ট্রি আছে। ফেরতের তারিখ মূল এন্ট্রির পরে হতে হবে, আর বাতিল করতে হলে আগে ফেরত বাতিল করুন' : 'হিসাব মিলছে না, আবার দেখুন';
  S = n; return '';
}
function saveDoc(d) {
  const isNew = !docu(d.id);
  if (!d.id) d.id = uid('d'); if (isNew) { d.seq = S.seq + 1; d.no = (S.nos[d.t] || 0) + 1; d.ts = Date.now(); if (S.dv) d.dv = S.dv; if (S.cid && CL) d.by = CL.name; }
  const o = docu(d.id); if (o) ['pics', 'done', 'dv', 'by'].forEach(k => { if (o[k] && !d[k]) d[k] = o[k]; });
  const e = tryDoc(d); if (e) { if (isNew) d.id = ''; toast(e, 1); return null; }
  if (isNew) { S.seq = d.seq; S.nos[d.t] = d.no; } else d.edited = Date.now();
  commit(); return d;
}

/* ---------- স্ক্রিন ---------- */
const V = {}, A = {}, I = {};
const cur = () => ST[ST.length - 1];
const TABS = [['home', 'হোম', 'home'], ['parties', 'বাকি খাতা', 'book'], ['items', 'মালপত্র', 'box'], ['reports', 'রিপোর্ট', 'chart'], ['more', 'আরও', 'more']];
const SIDE = [['home', 'হোম', 'home'], ['txns', 'সব লেনদেন', 'book'], ['parties', 'বাকি খাতা', 'users'], ['items', 'মালপত্র ও স্টক', 'box'], ['accts', 'ক্যাশ ও ব্যাংক', 'bank'], ['loans', 'ধার', 'loan'], ['dun', 'গ্রুপ তাগাদা', 'bell'], ['notes', 'নোট ও ফর্দ', 'note'], ['staff', 'কর্মচারী', 'staff'], ['close', 'দিন শেষ', 'sun'], ['reports', 'রিপোর্ট', 'chart'], ['books', 'আমার দোকানগুলো', 'shop'], ['help', 'সাহায্য', 'help'], ['plans', 'প্যাকেজ', 'crown'], ['cloud', 'অনলাইন খাতা', 'swap'], ['settings', 'সেটিংস', 'gear']];
let depth = 0;
function go(v, p = {}, f) { if (gate(v, p, f)) return; if (cur()) cur().y = scrollY; ST.push({ v, p, f }); depth++; if (!NA) try { location.hash = 'p' + depth; } catch (e) { } render(); scrollTo(0, 0); }
function root(v) { ST = [{ v, p: {} }]; render(); scrollTo(0, 0); }
function back() { if (ST.length > 1) { ST.pop(); render(); scrollTo(0, cur().y || 0); } else if (cur().v !== 'home') root('home'); }
function swap(v, p = {}, f) { ST.pop(); ST.push({ v, p, f }); render(); scrollTo(0, 0); }
addEventListener('hashchange', () => { const n = +(location.hash.match(/^#p(\d+)$/) || [0, 0])[1]; if (n < depth) { depth = n; if ($('#sheet').classList.contains('on')) closeSheet(); back(); } });
function render() {
  if (!S) { $('#app').innerHTML = V.start(); return; }
  const c = cur(), o = V[c.v](c.p, c), tabs = ST.length === 1, tv = ST[0].v;
  $('#app').innerHTML = `<nav class="side"><b>${LOGO}হিসাব খাতা</b>${SIDE.map(s => `<button data-a="root" data-v="${s[0]}" class="${tv === s[0] ? 'on' : ''}">${ic(s[2])}${s[1]}</button>`).join('')}</nav>` +
    (o.raw ? '' : `<header class="bar cover">${tabs && TABS.some(t => t[0] === c.v) ? '' : `<button data-a="back" aria-label="পেছনে">${ic('left')}</button>`}<h1>${esc(o.t)}</h1>${o.g ? `<button data-a="go" data-v="guide" data-id="${o.g}" aria-label="কীভাবে করবেন">${ic('help')}</button>` : ''}${o.r || ''}</header>`) +
    `${o.raw ? '' : '<main class="wrap">'}${o.h}${o.raw ? '' : '</main>'}` +
    (o.foot ? `<div class="foot"><div>${o.foot}</div></div>` : tabs ? `<nav class="tab">${TABS.map(t => `<button data-a="root" data-v="${t[0]}" class="${tv === t[0] ? 'on' : ''}">${ic(t[2])}${t[1]}</button>`).join('')}</nav>` : '');
  if (o.after) o.after();
  draft();
}
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && A[el.dataset.a]) { e.preventDefault(); A[el.dataset.a](el.dataset, el); } });
document.addEventListener('input', e => { const el = e.target; if (el.dataset.i && I[el.dataset.i]) { I[el.dataset.i](el.value, el.dataset, el); draft(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet').classList.contains('on')) closeSheet(); });
A.back = back; A.root = d => gate(d.v) || root(d.v); A.go = d => go(d.v, { ...d });
let tt; function toast(s, bad) { const t = $('#toast'); t.className = bad ? 'bad' : ''; t.innerHTML = '<div></div>'; t.firstChild.textContent = s; t.style.display = 'flex'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', bad ? 5500 : 2600); }

/* নিচ থেকে ওঠা পাতা */
let shDone; function sheet(t, h) { const s = $('#sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(t)}"><h2><span>${esc(t)}</span><button data-a="shx" aria-label="বন্ধ">${ic('x')}</button></h2>${h}</div>`; s.classList.add('on'); document.body.style.overflow = 'hidden'; return new Promise(ok => shDone = ok); }
function closeSheet(v) { $('#sheet').classList.remove('on'); $('#sheet').innerHTML = ''; document.body.style.overflow = ''; const f = shDone; shDone = null; f && f(v); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
A.shx = () => closeSheet(); A.shv = d => closeSheet(d.x);
const ask = (t, body, yes = 'হ্যাঁ, করুন', no = 'না') => sheet(t, `<p style="font-size:18px;margin-bottom:14px">${esc(body)}</p><div class="btns"><button class="btn" data-a="shx">${no}</button><button class="btn p" data-a="shv" data-x="1">${yes}</button></div>`).then(v => v === '1');
let pkL = [], pkR; const pkDraw = s => { s = s.toLowerCase(); $('#pk').innerHTML = pkL.filter(x => (x.b + ' ' + (x.s || '')).toLowerCase().includes(s)).slice(0, 200).map(x => pkR ? pkR(x) : `<button class="row" data-a="shv" data-x="${esc(x.id)}"><span class="av">${esc(x.b[0] || '')}</span><div><b>${esc(x.b)}</b><small>${esc(x.s || '')}</small></div><span class="amt">${x.r || ''}</span></button>`).join('') || '<p class="dim" style="padding:16px;text-align:center">কিছু পাওয়া যায়নি</p>'; };
I.pk = v => pkDraw(v);
function pick(t, list, add, rowf, foot = '') { pkL = list; pkR = rowf; const p = sheet(t, `<input data-i="pk" placeholder="নাম লিখে খুঁজুন" aria-label="খুঁজুন"><div class="sl" id="pk"></div>${add ? `<button class="btn w" data-a="shv" data-x="+">${ic('plus')}${add}</button>` : ''}${foot}`); pkDraw(''); return p; }

/* ফাইল নামানো */
let dlns; const inClaude = () => !!window.claude?.use; if (inClaude()) claude.use('downloads').then(x => { dlns = x; }).catch(() => { });
const b64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.readAsDataURL(b); });
async function saveFile(name, data, type, share) {
  if (NA) { const b = data instanceof Blob ? data : new Blob([data], { type }); NA[share ? 'shareFile' : 'saveFile'](name, b.type.split(';')[0] || 'application/octet-stream', await b64(b)); return; }
  if (inClaude()) { if (!dlns) return toast('এখানে ফাইল নামানো যাচ্ছে না', 1); try { await dlns.save({ filename: name, data }); toast('ফাইল সেভ হয়েছে'); } catch (e) { toast('ফাইল সেভ হয়নি', 1); } return; }
  const b = data instanceof Blob ? data : new Blob([data], { type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function copy(s) { try { await navigator.clipboard.writeText(s); toast('কপি হয়েছে'); } catch (e) { toast('কপি হয়নি', 1); } }
function onSaved(ok) { toast(ok ? 'ফোনের Download ফোল্ডারে HishabKhata তে সেভ হয়েছে' : 'ফাইল সেভ হয়নি', !ok); }
function nativeBack() { if ($('#sheet').classList.contains('on')) { closeSheet(); return 'ok'; } if (!S) { if (sf) { A.sb(); return 'ok'; } if (lf) { A.lx(); return 'ok'; } return 'exit'; } if (ST.length > 1 || cur().v !== 'home') { back(); return 'ok'; } return 'exit'; }
function openClose() { if (S) { closeSheet(); root('home'); go('close'); } }
function theme() { let t = ''; try { t = localStorage.getItem('theme') || ''; } catch (e) { } if (t) document.documentElement.dataset.theme = t; else if (NA) document.documentElement.dataset.theme = NA.night() ? 'dark' : 'light'; if (NA) NA.dark(document.documentElement.dataset.theme === 'dark'); return t; }
function onNight() { theme(); } A.theme = d => { try { localStorage.setItem('theme', d.x); } catch (e) { } if (!d.x) delete document.documentElement.dataset.theme; theme(); render(); };
/* অর্ধেক লেখা ফর্ম: ফোন এলে বা অ্যাপ বন্ধ হয়ে গেলেও হারায় না */
const FORMS = ['docform', 'retform', 'mform', 'adjform', 'partyform', 'itemform', 'acctform', 'staffform', 'close']; let dt;
function draft() { clearTimeout(dt); dt = setTimeout(draftNow, 300); }
function draftNow() { if (!NA) return; try { if (S && FORMS.includes(cur().v)) localStorage.setItem('draft', JSON.stringify({ t: Date.now(), st: ST })); else localStorage.removeItem('draft'); } catch (e) { } }
function draftGet() { if (!NA || !S) return null; try { const d = JSON.parse(localStorage.getItem('draft')); return d && Date.now() - d.t < 72e5 && d.st.every(x => V[x.v]) ? d : null; } catch (e) { return null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) draftNow(); });
const isStaff = () => S.biz.staffMode || S.role === 'staff';
