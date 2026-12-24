/* প্যাকেজ: ফ্রি, বেসিক, প্রিমিয়াম। দেখা, ছাপানো ও ব্যাকআপ কখনও বন্ধ হয় না, শুধু নতুন কাজ ও বাড়তি রিপোর্টে প্যাকেজ লাগে */
const LIM = [60, 400, Infinity]; // মাসে কয়টা বিক্রির মেমো
const FREE = { parties: 30, accts: 3 }, TRIAL = 14;
const PN = ['ফ্রি', 'বেসিক', 'প্রিমিয়াম'], PID = ['', 'basic', 'premium'], PER = [['monthly', '১ মাস', 1], ['halfyear', '৬ মাস', 6], ['yearly', '১ বছর', 12]];
const RLV = { vat: 1, move: 1, stock: 2, cust: 2, margin: 2, pl: 2, mon: 2, bs: 2, tb: 2, gl: 2, jr: 2, clo: 2, void: 2 }; // রিপোর্ট খুলতে কোন প্যাকেজ
const play = () => { try { return JSON.parse(NA.plans()); } catch (e) { return {}; } }; // Google Play যা জানায়: কেনা প্যাকেজ ও দাম
const tStart = () => { let l = ''; try { l = localStorage.getItem('trial') || ''; } catch (e) { } return [S && S.trial, l].filter(Boolean).sort()[0] || ''; };
const tLeft = () => { if (WEB && S && S.cid) return CL && S.role === 'owner' ? Math.max(0, Math.ceil((CL.trial - Date.now()) / 864e5)) : 0; const s = tStart(); if (!s) return 0; const n = Math.round((new Date(s + 'T12:00') - new Date(today() + 'T12:00')) / 864e5) + TRIAL; return n > TRIAL ? 0 : Math.max(0, n); };
const paidLv = () => S && S.cid && (WEB || S.role !== 'owner') ? S.role === 'owner' && CL ? CL.plan || 0 : (curB() || {}).lvl || 0 : NA && NA.plans ? Math.max(0, PID.indexOf(play().own || '')) : 0;
const lvl = () => S.demo || tLeft() ? 2 : Math.max(paidLv(), S.cid && CL && S.role === 'owner' ? CL.plan || 0 : 0);
const usedDocs = () => { const k = today().slice(0, 7); return S.docs.filter(d => !d.void && d.t === 'sale' && d.date.startsWith(k)).length; };
const planName = () => S.demo ? 'নমুনা' : paidLv() ? PN[paidLv()] : tLeft() ? `ট্রায়াল ${q(tLeft())} দিন` : 'ফ্রি';

/* কোনো কাজে কোন প্যাকেজ লাগবে: 0 হলে খোলা */
function need(v, p = {}, f) {
  if (!S) return 0; const L = lvl(); let n = 0, w = '';
  if (S.role === 'staff' && ['staff', 'staffform', 'acctform', 'settings', 'plans', 'books'].includes(v)) return { n: 9 };
  if (S.cid && (WEB || S.role !== 'owner') && L < 2 && [...FORMS, 'note'].includes(v)) return { n: 2, w: WEB ? 'ওয়েবে হিসাব লিখতে প্রিমিয়াম প্যাকেজ লাগে। দেখা ও ব্যাকআপ নেওয়া খোলা আছে।' : 'একাধিক জন মিলে লিখতে মালিকের প্রিমিয়াম প্যাকেজ লাগে।' };
  if (v === 'report') n = RLV[p.id] || 0;
  else if (p.id || (f && f.id)) n = 0;
  else if (v === 'docform') { const t = p.t || (f && f.t); if (t === 'quote' || t === 'po') n = 2; else if (t === 'sale' && usedDocs() >= LIM[L]) { n = L + 1; w = `এই মাসে ${q(LIM[L])}টা বিক্রির মেমো লেখা হয়ে গেছে। ${PN[L]} প্যাকেজে মাসে এর বেশি লেখা যায় না।`; } }
  else if (v === 'mform' && (p.t === 'salary' || p.t === 'staffpay')) n = 2;
  else if (v === 'staffform') n = 2;
  else if (v === 'partyform' && !L && S.parties.length >= FREE.parties) { n = 1; w = `ফ্রি প্যাকেজে ${q(FREE.parties)} জন কাস্টমার ও সরবরাহকারী রাখা যায়।`; }
  else if (v === 'dun') n = 1;
  else if (v === 'acctform' && !L && S.accts.length >= FREE.accts) { n = 1; w = `ফ্রি প্যাকেজে ${q(FREE.accts)}টা হিসাব রাখা যায়: ক্যাশ, ব্যাংক ও মোবাইল ব্যাংকিং।`; }
  return n > L ? { n, w } : 0;
}
const gate = (v, p, f) => { const x = need(v, p, f); if (x && x.n === 9) return toast('এটা মালিক দেখেন ও করেন', 1), true; if (x) upsell(x.n, x.w); return !!x; };
const allow = (n, w) => lvl() >= n || (upsell(n, w), false);
const crown = n => lvl() < n ? `<span class="cr">${ic('crown')}</span>` : '';
const pf = s => bd(String(s).replace(/^BDT\s*/, '৳').replace(/[.]00$/, '')); // দাম বাংলায়
const trialBtn = () => tStart() || (WEB && S.cid) || S.demo || paidLv() > 1 ? '' : `<button class="btn gold w" data-a="trial">${q(TRIAL)} দিন ফ্রি ব্যবহার করুন (কার্ড লাগবে না)</button>`;
function upsell(n, w) {
  if (isStaff()) return void sheet('প্রিমিয়াম ফিচার', '<p>এই অংশ খুলতে প্যাকেজ লাগে। মালিককে জানান।</p>');
  const B1 = [['receipt', `মাসে ${q(LIM[1])}টা বিক্রির মেমো`, `ফ্রিতে মাসে ${q(LIM[0])}টা`, 'sell'], ['p', 'কাস্টমার ও সরবরাহকারী যত খুশি', 'সবার আলাদা খাতা', 'users'], ['o', 'নিজে থেকে অনলাইন ব্যাকআপ', 'ফোন হারালেও হিসাব থাকবে', 'save'], ['r', 'একসাথে অনেককে তাগাদা', 'যাদের বাকি আছে, একে একে মেসেজ', 'bell']], B2 = [['r', 'সব আর্থিক রিপোর্ট খুলুন', 'লাভ-ক্ষতি, স্টক, সম্পদ ও দায়', 'chart'], ['s', 'কম্পিউটারে ও একসাথে ৫ জন', 'ওয়েব ভার্সন, সবার আলাদা লগইন', 'users'], ['q', 'দরপত্র ও মালের অর্ডার', 'এক চাপে বিক্রি বা কেনা বানান', 'quote'], ['l', 'বিক্রির মেমোতে কোনো সীমা নেই', 'এক্সেল রিপোর্ট ও বেসিকের সব সুবিধাসহ', 'sell']];
  void sheet(PN[n] + ' ফিচার', `<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><span class="av" style="background:var(--ausoft);color:var(--au)">${ic('crown')}</span><p style="flex:1">${w || `এটা খুলতে ${PN[n]} প্যাকেজ লাগে।`} আপনার আগের সব হিসাব আগের মতোই দেখা যাবে।</p></div><div class="list" style="margin-bottom:14px">${(n > 1 ? B2 : B1).map(x => `<div class="row"><span class="av">${ic(x[3])}</span><div><b>${x[1]}</b><small>${x[2]}</small></div></div>`).join('')}</div>${trialBtn()}<button class="btn p w" style="margin-top:10px" data-a="toplans" data-x="${n}">প্যাকেজ ও দাম দেখুন</button><button class="btn w" style="margin-top:10px" data-a="shx">পরে করবো</button>`);
}
A.toplans = d => { closeSheet(); go('plans', { n: d.x }); };
A.trial = () => { if (tStart()) return toast('ফ্রি ট্রায়াল আগেই নেওয়া হয়েছে', 1); S.trial = today(); try { localStorage.setItem('trial', S.trial); } catch (e) { } store(); closeSheet(); render(); toast(`${q(TRIAL)} দিনের জন্য সব খুলে গেছে`); };

/* প্যাকেজের পাতা */
const FT = [['মাসে বিক্রির মেমো', 'sell', `${q(LIM[0])}টা`, `${q(LIM[1])}টা`, 'সীমাহীন'], ['কেনা ও ফেরত লেখা', 'buy', 1, 1, 1], ['কাস্টমার ও সরবরাহকারী', 'users', `${q(FREE.parties)} জন`, 'সীমাহীন', 'সীমাহীন'], ['ক্যাশ, ব্যাংক ও মোবাইল হিসাব', 'bank', `${q(FREE.accts)}টা`, 'সীমাহীন', 'সীমাহীন'], ['বাকি আদায় ও পাওনা শোধ', 'in', 1, 1, 1], ['স্টক ও মালের তালিকা', 'box', 1, 1, 1], ['খরচ, আয় ও ধার', 'exp', 1, 1, 1], ['দিন শেষে ক্যাশ মেলানো', 'sun', 1, 1, 1], ['ক্যাশ বই ও দৈনিক খাতা', 'cash', 1, 1, 1], ['কে কত বাকি, কে কত পাবে', 'book', 1, 1, 1], ['খরচ, আদায় ও লেনদেনের রিপোর্ট', 'chart', 1, 1, 1], ['ব্যাকআপ ফাইল, প্রিন্ট ও PDF', 'save', 1, 1, 1], ['নিজে থেকে অনলাইন ব্যাকআপ', 'save', 0, 1, 1], ['কম্পিউটারে, ওয়েব ভার্সনে', 'chart', 0, 0, 1], ['একসাথে ৫ জন, আলাদা লগইনে', 'users', 0, 0, 1], ['এক্সেল রিপোর্ট', 'chart', 0, 0, 1], ['মালের আসা-যাওয়া ও ভ্যাট রিপোর্ট', 'swap', 0, 1, 1], ['মেমোতে দোকানের লোগো', 'img', 0, 1, 1], ['লাভ-ক্ষতি ও মাসের তুলনা', 'chart', 0, 0, 1], ['স্টক রিপোর্ট ও কোন মালে কত লাভ', 'box', 0, 0, 1], ['সম্পদ ও দায়, রেওয়ামিল, খতিয়ান', 'book', 0, 0, 1], ['নোট ও ফর্দ, পেমেন্ট কিউআর', 'note', 1, 1, 1], ['একসাথে অনেককে তাগাদা', 'bell', 0, 1, 1], ['একাধিক দোকান (৫টা পর্যন্ত)', 'shop', 0, 0, 1], ['দরপত্র ও মালের অর্ডার', 'quote', 0, 0, 1], ['কর্মচারী, হাজিরা ও বেতন', 'staff', 0, 0, 1], ['কর্মচারী মোড (পিন দিয়ে)', 'lock', 0, 0, 1], ['কে কবে টাকা দেবে, মনে করানো', 'cal', 0, 0, 1], ['বিলের ছবি জমা রাখা', 'clip', 0, 0, 1]];
V.plans = (p, c) => {
  if (isStaff()) return { t: 'প্যাকেজ', h: '<div class="empty">প্যাকেজ শুধু মালিকের জন্য।</div>' };
  if (!c.f) c.f = { n: +(p.n || 2), per: 'yearly' }; const f = c.f, n = +f.n, store$ = NA && NA.plans, P = store$ ? play() : {}, own = paidLv(), pr = (i, per) => (P.prices || {})[PID[i] + ':' + per], mon = pr(n, 'monthly'), now = pr(n, f.per), M = PER.find(x => x[0] === f.per);
  const sv = n && mon && now && M[2] > 1 ? Math.round((1 - now.u / (mon.u * M[2])) * 100) : 0;
  const st = S.demo ? 'এটা নমুনা দোকান, তাই সব খোলা। নিজের দোকানে নিচের প্যাকেজগুলো থাকবে।' : own ? `আপনার প্যাকেজ: ${PN[own]}।${own === 1 ? ` এই মাসে ${q(usedDocs())}টা বিক্রির মেমো লিখেছেন, সীমা ${q(LIM[1])}টা।` : ''}` : tLeft() ? `ফ্রি ট্রায়াল চলছে, আর ${q(tLeft())} দিন বাকি। শেষ হলে নিজে থেকে টাকা কাটবে না, ফ্রি প্যাকেজে চলে যাবে।` : `আপনি ফ্রি প্যাকেজে আছেন। এই মাসে ${q(usedDocs())}টা বিক্রির মেমো লিখেছেন, সীমা ${q(LIM[0])}টা।`;
  return { t: 'প্যাকেজ', g: 'plan', h: `<div style="max-width:640px;margin:auto"><div class="say">${st}</div>${WEB ? payNote() : ''}${trialBtn() ? `<div style="margin-bottom:14px">${trialBtn()}</div>` : ''}<div class="chips">${PER.map(x => `<button data-a="fset" data-k="per" data-x="${x[0]}" class="${f.per === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
  <div class="pk">${PN.map((x, i) => { const y = pr(i, f.per); return `<button data-a="fset" data-k="n" data-x="${i}" class="${n === i ? 'on' : ''}" aria-pressed="${n === i}"><b>${x}</b><span>${i ? `<strong>${y ? esc(pf(y.p)) : WEB && CL && CL.bkash ? m(WP[i][f.per]) : 'Play Store এ'}</strong>${M[1]}` : '<strong>৳০</strong>সব সময়'}${own === i && !S.demo ? '<br>চলছে' : ''}</span></button>`; }).join('')}</div>${sv > 0 ? `<p class="g b" style="margin:-2px 0 12px">মাসে মাসে কেনার চেয়ে ${q(sv)}% কম পড়ে।</p>` : ''}
  <div class="card"><h2>${PN[n]} প্যাকেজে যা আছে</h2>${FT.map(x => { const v = x[2 + n]; return `<div class="ft ${v ? '' : 'no'}"><span>${x[0]}</span><span>${v === 1 ? 'আছে' : v || 'নেই'}</span></div>`; }).join('')}</div>
  <p class="dim sm">${WEB ? 'ফোনের অ্যাপ থেকে কিনলে সেই একাউন্টে ওয়েবেও চালু হয়ে যায়।' : 'টাকা Google Play এর মাধ্যমে কাটে। সময় শেষ হলে নিজে থেকে আবার চালু হয়, যেকোনো সময় Google Play থেকে বন্ধ করা যায়।'} প্যাকেজ শেষ হলেও আপনার কোনো হিসাব মুছবে না।</p>${store$ ? `<div class="btns"><button class="btn" data-a="plre">কেনা প্যাকেজ আবার খুঁজুন</button>${own ? '<button class="btn" data-a="plman">প্যাকেজ বদলান বা বন্ধ করুন</button>' : ''}</div>` : ''}</div>`,
    foot: WEB ? n && CL && CL.bkash && (!S.cid || S.role === 'owner') ? `<button class="btn p w" data-a="webbuy">বিকাশে কিনুন ${m(WP[n][f.per])}</button>` : '' : n && n !== own ? `<button class="btn p w" data-a="plbuy">${PN[n]} প্যাকেজ কিনুন${now ? ' ' + esc(pf(now.p)) : ''}</button>` : '' };
};
A.plbuy = () => { const f = F(), k = PID[f.n] + ':' + f.per; if (S.demo) return toast('আগে নিজের দোকানের খাতা খুলুন, তারপর প্যাকেজ কিনুন', 1); if (!(NA && NA.buy)) return toast('প্যাকেজ কেনা যায় Play Store থেকে নামানো অ্যাপে', 1); if (!(play().prices || {})[k]) { NA.plansRefresh(); return toast('Google Play থেকে দাম আসেনি। ইন্টারনেট দেখে একটু পরে চেষ্টা করুন', 1); } NA.buy(PID[f.n], f.per); };
A.plre = () => { NA.plansRefresh(); toast('Google Play এ দেখা হচ্ছে'); }; A.plman = () => NA.plansManage();
let ownWas = null; function onPlan(msg) { if (!S) return; sendPlan(); const n = paidLv(); if (ownWas !== null && n > ownWas) { closeSheet(); toast(PN[n] + ' প্যাকেজ চালু হয়েছে। ধন্যবাদ'); } else if (msg) toast({ pending: 'টাকা এখনও নিশ্চিত হয়নি। হলে প্যাকেজ নিজে চালু হবে', fail: 'কেনা হয়নি, আবার চেষ্টা করুন' }[msg] || '', 1); ownWas = n; if (['home', 'plans', 'reports', 'more'].includes(cur().v) && !$('#sheet').classList.contains('on')) render(); }

/* বিলের ছবি ও দোকানের লোগো */
const shrink = (file, max, type, ql) => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k)); const g = c.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL(type, ql)); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
const kv = async (md, fn) => { const db = await idb(); return new Promise((ok, no) => { const t = db.transaction('kv', md), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r && r.result); t.onerror = no; }); };
const picPut = async (n, u) => NA ? NA.putPic(n, u.split(',')[1]) : (await kv('readwrite', s => s.put(u, 'pic:' + n)), true), picGet = async n => { if (NA) { const x = NA.pic(n); return x ? 'data:image/jpeg;base64,' + x : ''; } try { return await kv('readonly', s => s.get('pic:' + n)) || ''; } catch (e) { return ''; } }, picDel = n => NA ? NA.delPic(n) : kv('readwrite', s => s.delete('pic:' + n));
const picBox = d => `<div class="card np"><h2>ছবি ও কাগজ</h2>${(d.pics || []).length ? `<div class="att" style="margin-bottom:12px">${d.pics.map(n => `<button data-a="pic" data-id="${esc(d.id)}" data-n="${esc(n)}" aria-label="ছবি খুলুন"><img data-pic="${esc(n)}" alt=""></button>`).join('')}</div>` : ''}${(d.pics || []).length < 6 ? lvl() >= 2 ? `<label class="btn w" style="cursor:pointer">${ic('cam')}বিল বা রসিদের ছবি রাখুন<input type="file" accept="image/*" data-g="doc" data-id="${esc(d.id)}" hidden></label>` : `<button class="btn w" data-a="up2">${ic('crown')}বিল বা রসিদের ছবি রাখুন</button>` : ''}<p class="dim sm" style="margin-top:8px">ছবি শুধু এই ফোনে থাকে, ব্যাকআপ ফাইলে বা অনলাইনে যায় না।</p></div>`;
const picLoad = () => document.querySelectorAll('img[data-pic]').forEach(async i => { const u = await picGet(i.dataset.pic); if (u) i.src = u; else if (i.parentElement.classList.contains('av')) i.remove(); else i.parentElement.textContent = 'ছবি নেই'; });
A.up2 = () => upsell(2); A.up1 = () => upsell(1);
A.pic = async d => { const u = await picGet(d.n), v = await sheet('ছবি', `${u ? `<img src="${u}" alt="" style="width:100%;border-radius:10px;display:block;margin-bottom:12px">` : '<p>এই ফোনে ছবিটা নেই।</p>'}${isStaff() ? '' : '<div class="btns"><button class="btn" data-a="shv" data-x="del">ছবি মুছুন</button></div>'}`); if (v !== 'del' || !await ask('ছবি মুছবেন?', 'ছবিটা আর ফেরানো যাবে না।', 'হ্যাঁ, মুছুন')) return; const x = docu(d.id); x.pics = x.pics.filter(n => n !== d.n); store(); picDel(d.n); render(); };
A.logox = () => { S.biz.logo = ''; F().logo = ''; store(); render(); };
document.addEventListener('change', async e => {
  const g = e.target.dataset.g; if (!g) return; const file = e.target.files[0], id = e.target.dataset.id; e.target.value = ''; if (!file) return;
  try {
    if (g === 'qr') return await qrAdd(file); if (g === 'party') { const u = await shrink(file, 420, 'image/jpeg', .8), n = uid('f'), x = party(id); if (!await picPut(n, u)) throw 0; if (x.pic) picDel(x.pic); x.pic = n; } else if (g === 'logo') { const u = await shrink(file, 360, 'image/png'); S.biz.logo = u; F().logo = u; }
    else { const u = await shrink(file, 1400, 'image/jpeg', .72), n = uid('f'), x = docu(id); if (!await picPut(n, u)) throw 0; x.pics = [...(x.pics || []), n]; }
    store(); toast('ছবি রাখা হয়েছে'); render();
  } catch (x) { toast('এই ছবি নেওয়া যাচ্ছে না', 1); }
});

/* কে কবে টাকা দেবে */
const dueSoon = () => S.parties.filter(x => x.type === 'c' && x.fu && x.fu.d <= today() && due(x) > 0).sort((a, b) => a.fu.d < b.fu.d ? -1 : 1);
A.fu = async d => { const x = party(d.id), o = x.fu || {}; if (!allow(2)) return; const v = await sheet('কবে টাকা দেবে?', `<label class="f"><span>তারিখ</span><input id="fd" type="date" value="${o.d || addDays(today(), 7)}"></label><label class="f"><span>কী কথা হলো (ইচ্ছা হলে)</span><input id="fn" value="${esc(o.n || '')}" placeholder="যেমন: বেতন পেলে দেবে"></label><p class="dim" style="margin-bottom:12px">ওই দিন হোম পাতায় নামটা দেখাবে।</p><div class="btns">${o.d ? '<button class="btn" data-a="fux">মুছুন</button>' : ''}<button class="btn p" data-a="fuok">সেভ করুন</button></div>`); if (!v) return; if (v.d) x.fu = v; else delete x.fu; store(); render(); };
A.fuok = () => { const d = $('#fd').value; if (!d) return toast('তারিখ দিন', 1); closeSheet({ d, n: $('#fn').value.trim() }); }; A.fux = () => closeSheet({});
