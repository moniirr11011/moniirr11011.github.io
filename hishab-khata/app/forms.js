/* এন্ট্রি ফর্ম */
const F = () => cur().f, acc0 = () => (S.accts.find(a => a.kind === 'cash') || S.accts[0]).id;
const accChips = (k = 'acct', skip) => `<div class="chips">${S.accts.filter(a => a.id !== skip).map(a => `<button type="button" data-a="fset" data-k="${k}" data-x="${esc(a.id)}" class="${F()[k] === a.id ? 'on' : ''}" aria-pressed="${F()[k] === a.id}">${esc(a.name)}</button>`).join('')}</div>`;
A.fset = d => { F()[d.k] = d.x; render(); };
I.f = (v, d) => { F()[d.k] = v; upd(); };
I.fr = (v, d) => { F()[d.k] = v; render(); };
const inp = (k, l, o = {}) => `<label class="f"><span>${l}</span><input data-i="${o.re ? 'fr' : 'f'}" data-k="${k}" id="f-${k}" value="${esc(F()[k] ?? '')}" ${o.n ? 'inputmode="decimal"' : ''} ${o.c ? `class="${o.c}"` : ''} ${o.type ? `type="${o.type}"` : ''} ${o.max ? `max="${o.max}"` : ''} ${o.list ? `list="${o.list}"` : ''} placeholder="${esc(o.ph || '')}" autocomplete="off">${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const dateNote = () => `<div class="fr">${inp('date', 'তারিখ', { type: 'date', max: today() })}${inp('note', 'নোট (ইচ্ছা হলে)', {})}</div>`;
function upd() { const c = cur(); if (V[c.v].upd) V[c.v].upd(c.f, c.p); }
const pBtn = (k, type) => { const p = party(F()[k]), c = type === 'c'; return `<button type="button" class="pick" data-a="pparty" data-k="${k}" data-t="${type}">${ic(c ? 'users' : 'truck')}<div><b>${p ? esc(p.name) : c ? 'কাস্টমার বাছুন' : 'সরবরাহকারী বাছুন'}</b><small>${p ? (c ? 'আগের বাকি ' : 'আগে পাবে ') + m(due(p)) : c ? 'যার কাছে বিক্রি বা পাওনা' : 'যার কাছ থেকে মাল আনেন'}</small></div>${ic('right')}</button>`; };
A.pparty = async d => {
  const c = d.t === 'c', e = cur(), dd = e.v === 'docform';
  const l = S.parties.filter(p => p.type === d.t).map(p => ({ id: p.id, b: p.name, s: p.phone, r: due(p) ? m(due(p)) : '' })); if (dd) l.unshift({ id: '-', b: c ? 'নগদ কাস্টমার' : 'নগদ কেনা', s: 'নাম লাগবে না, পুরো টাকা এখনই' });
  const v = await pick(c ? 'কাস্টমার বাছুন' : 'সরবরাহকারী বাছুন', l, c ? 'নতুন কাস্টমার' : 'নতুন সরবরাহকারী');
  if (v === '+') return go('partyform', { type: d.t, ret: d.k });
  if (v) { e.f[d.k] = v === '-' ? '' : v; if (dd) { if (v === '-' && e.f.pm !== 'full') e.f.pm = 'full'; } render(); }
};

/* ---- বিক্রি / কেনা / দরপত্র / অর্ডার ---- */
const isS = t => t === 'sale' || t === 'quote';
const docF = d => ({ id: d.id || '', t: d.t, date: d.date || today(), party: d.party || '', cname: d.cname || '', lines: d.lines.map(l => ({ item: l.item, qty: String(l.qty), price: String(l.price) })), disc: d.disc || '', carry: d.carry || '', vat: d.vat ?? '', pm: d.pm || 'full', paid: d.paid ?? '', acct: d.acct || acc0(), note: d.note || '', from: d.from || '' });
const docC = f => { const d = { ...f, lines: f.lines.map(l => ({ item: l.item, qty: num(l.qty), price: num(l.price) })), disc: num(f.disc), carry: num(f.carry), vat: num(f.vat) }; return { d, t: K.totals(d) }; };
V.docform = (p, c) => {
  if (!c.f) c.f = docF(p.id ? (() => { const d = docu(p.id), i = R.info[d.id]; return { ...d, pm: d.t === 'quote' || d.t === 'po' ? 'full' : !i.due ? 'full' : !i.paid ? 'due' : 'part', paid: d.paid }; })() : { t: p.t, lines: [], party: p.party, vat: S.biz.vat ? S.biz.vatRate : '' });
  const f = c.f, s = isS(f.t), pay = f.t === 'sale' || f.t === 'purchase', P0 = party(f.party);
  const h = `<div class="dk"><div><div class="card">${f.party || !s ? pBtn('party', s ? 'c' : 's') : `<button type="button" class="pick" data-a="pparty" data-k="party" data-t="c">${ic('users')}<div><b>নগদ কাস্টমার</b><small>বাকি দিলে এখানে চেপে নাম বাছুন</small></div>${ic('right')}</button>`}</div>
  <div class="card"><h2>কী ${s ? 'বেচলেন' : 'কিনলেন'}?</h2><div id="lns">${f.lines.map((l, i) => { const it = item(l.item); return `<div class="ln"><div class="h"><span>${esc(it.name)}${s && !it.svc ? ` <span class="dim sm">(আছে ${q(R.st[it.id]?.q)} ${esc(it.unit)})</span>` : ''}</span><button type="button" data-a="ldel" data-n="${i}" aria-label="বাদ দিন">${ic('x')}</button></div><div class="c"><div class="st"><button type="button" data-a="lq" data-n="${i}" data-x="-1" aria-label="কমান">−</button><input data-i="lf" data-n="${i}" data-k="qty" inputmode="decimal" value="${esc(l.qty)}" aria-label="পরিমাণ"><button type="button" data-a="lq" data-n="${i}" data-x="1" aria-label="বাড়ান">+</button></div><input data-i="lf" data-n="${i}" data-k="price" inputmode="decimal" value="${esc(l.price)}" aria-label="প্রতি ${esc(it.unit)} দাম" placeholder="দর"><span class="t" id="lt${i}"></span></div></div>`; }).join('')}</div>
  <button type="button" class="btn w" style="margin-top:12px" data-a="ladd">${ic('plus')}মাল যোগ করুন</button>${f.t === 'sale' && !f.lines.some(l => l.item === QS) ? `<button type="button" class="btn w" style="margin-top:8px" data-a="qs">${ic('fast')}শুধু টাকা লিখে বেচি</button>` : ''}</div></div>
  <div><div class="card"><div class="fr">${inp('disc', 'ছাড় (টাকা)', { n: 1, ph: '০' })}${inp('carry', s ? 'ডেলিভারি চার্জ' : 'গাড়ি ভাড়া', { n: 1, ph: '০' })}</div>${s ? '' : '<p class="dim sm" style="margin:-8px 0 10px">গাড়ি ভাড়া মালের দামের সাথে যোগ হবে, আর বিলের মধ্যে ধরা হবে।</p>'}${S.biz.vat ? inp('vat', 'ভ্যাট %', { n: 1 }) : ''}<div id="tot"></div></div>
  ${pay ? `<div class="card"><h2>${s ? 'টাকা পেয়েছেন?' : 'টাকা দিয়েছেন?'}</h2><div class="chips">${[['full', s ? 'পুরো টাকা' : 'পুরো দিলাম'], ['due', 'পুরো বাকি'], ['part', 'কিছু টাকা']].map(x => `<button type="button" data-a="pm" data-x="${x[0]}" class="${f.pm === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>${f.pm === 'part' ? inp('paid', s ? 'কত টাকা পেলেন' : 'কত টাকা দিলেন', { n: 1, c: 'money' }) : ''}${f.pm !== 'due' ? `<span class="lb">${s ? 'কোথায় রাখলেন' : 'কোথা থেকে দিলেন'}</span>` + accChips() : ''}</div>` : ''}
  <div class="card">${dateNote()}</div><div class="say" id="say"></div></div></div>`;
  return { t: (f.id ? 'বদলান: ' : 'নতুন ') + T[f.t][0], g: { sale: 'sale', purchase: 'purchase' }[f.t] || 'quote', h, foot: `<button class="btn p w" data-a="dsave">${ic('check')}<span id="sv">সেভ করুন</span></button>`, after: upd };
};
V.docform.upd = f => {
  const { d, t } = docC(f), s = isS(f.t); d.lines.forEach((l, i) => { const e = $('#lt' + i); if (e) e.textContent = m(t.amt[i]); });
  $('#tot').innerHTML = `<div class="sumr"><span>মালের দাম</span><span>${m(t.sub)}</span></div>${t.disc ? `<div class="sumr"><span>ছাড়</span><span>−${m(t.disc)}</span></div>` : ''}${t.vat ? `<div class="sumr"><span>ভ্যাট</span><span>${m(t.vat)}</span></div>` : ''}${t.carry ? `<div class="sumr"><span>${s ? 'ডেলিভারি' : 'গাড়ি ভাড়া'}</span><span>${m(t.carry)}</span></div>` : ''}<div class="sumr tot"><span>মোট</span><span>${m(t.total)}</span></div>`;
  $('#sv').textContent = 'সেভ করুন ' + m(t.total);
  const pay = f.t === 'sale' || f.t === 'purchase', pd = f.pm === 'full' ? t.total : f.pm === 'due' ? 0 : num(f.paid), p = party(f.party), say = $('#say'); say.className = 'say';
  if (!t.total) { say.textContent = ''; return; }
  if (!pay) say.textContent = 'এটা শুধু কাগজ। টাকা বা মাল কিছুই বদলাবে না, পরে এক চাপে ' + (s ? 'বিক্রি' : 'কেনা') + ' বানাতে পারবেন।';
  else if (!p && f.pm !== 'full') { say.className = 'say warn'; say.textContent = 'বাকি রাখতে হলে আগে নাম বাছুন, নইলে কার কাছে বাকি তা জানা যাবে না।'; }
  else { const a = acct(f.acct).name, od = p ? r2(due(p) - (f.id ? R.info[f.id].due : 0)) : 0, nd = r2(od + t.total - pd); say.textContent = (pd ? `${a}: ${m(pd)} ${s ? 'বাড়বে' : 'কমবে'}। ` : '') + (p ? `${p.name}: ${s ? 'বাকি' : 'পাওনা'} ${m(od)} থেকে ${m(nd)} হবে। ` : '') + (!s ? 'স্টক বাড়বে।' : (d.lines.some(l => !item(l.item).svc) ? 'স্টক কমবে। ' : '') + (d.lines.some(l => l.item === QS) ? '“মাল ছাড়া” লাইনে স্টক কমে না, তাই লাভ বেশি দেখায়। মাঝে মাঝে মাল গুনে স্টক ঠিক করলে আসল লাভ আসবে।' : '')); }
};
I.lf = (v, d) => { F().lines[d.n][d.k] = v; upd(); };
A.lq = d => { const l = F().lines[d.n]; l.qty = String(Math.max(0, r2((num(l.qty) || 0) + +d.x))); const e = document.querySelector(`[data-i=lf][data-n="${d.n}"][data-k=qty]`); e.value = l.qty; upd(); };
A.ldel = d => { F().lines.splice(d.n, 1); render(); };
A.pm = d => { const f = F(); f.pm = d.x; render(); if (d.x !== 'full' && !f.party) A.pparty({ k: 'party', t: isS(f.t) ? 'c' : 's' }); };
const lineFor = (it, s) => ({ item: it.id, qty: '1', price: String((s ? it.price : it.cost) || '') });
const pickRow = x => { const n = F().lines.find(l => l.item === x.id); return `<button class="row" data-a="padd" data-x="${esc(x.id)}"><span class="av ${n ? 'in' : ''}">${n ? q(num(n.qty)) : esc(x.b[0])}</span><div><b>${esc(x.b)}</b><small>${esc(x.s)}</small></div><span class="amt">${x.r}</span></button>`; };
A.ladd = async () => {
  const f = F(), s = isS(f.t), l = S.items.filter(i => i.id !== QS && (s || !i.svc)).map(i => ({ id: i.id, b: i.name, s: [i.svc ? 'সেবা' : `আছে ${q(R.st[i.id].q)} ${i.unit}`, i.code].filter(Boolean).join(' | '), r: m(s ? i.price : i.cost) }));
  const v = await pick('মাল বাছুন (চাপলেই যোগ হবে)', l, 'নতুন মাল', pickRow, `<button class="btn p w" style="margin-top:8px" data-a="shx">${ic('check')}হয়ে গেছে</button>`);
  if (v === '+') return go('itemform', { ret: 1 }); render();
};
A.padd = (d, el) => { const f = F(), l = f.lines.find(l => l.item === d.x); if (l) l.qty = String(r2((num(l.qty) || 0) + 1)); else f.lines.push(lineFor(item(d.x), isS(f.t))); const av = el.querySelector('.av'); av.className = 'av in'; av.textContent = q(num(f.lines.find(l => l.item === d.x).qty)); };
let busy = 0;
const once = fn => async (...a) => { if (busy) return; busy = 1; try { await fn(...a); } finally { busy = 0; } };
A.dsave = once(async () => {
  const f = F(), { d, t } = docC(f), s = isS(f.t), pay = f.t === 'sale' || f.t === 'purchase', bad = x => toast(x, 1);
  if (!d.lines.length) return bad('আগে মাল যোগ করুন');
  for (const l of d.lines) { if (!(l.qty > 0)) return bad(`“${item(l.item).name}” কতটা, লিখুন`); if (!(l.price >= 0) || (l.price === 0 && !await ask('দাম শূন্য', `“${item(l.item).name}” এর দাম শূন্য। ঠিক আছে?`, 'হ্যাঁ, ফ্রি'))) return bad('দাম ঠিক করে লিখুন'); }
  if ([d.disc, d.carry, d.vat].some(x => !(x >= 0))) return bad('ছাড় বা চার্জ ঠিক করে লিখুন'); if (t.net < 0) return bad('ছাড় মালের দামের চেয়ে বেশি');
  let paid = f.pm === 'full' ? t.total : f.pm === 'due' ? 0 : num(f.paid); if (pay && !(paid >= 0)) return bad('টাকার পরিমাণ ঠিক করে লিখুন');
  if (pay && !d.party && paid !== t.total) return bad(s ? 'বাকি দিলে কাস্টমারের নাম বাছুন' : 'বাকি রাখলে সরবরাহকারীর নাম বাছুন');
  if (!s && !d.party && f.t === 'po') return bad('সরবরাহকারীর নাম বাছুন');
  if (f.t === 'sale' && !d.id) { for (const l of d.lines) { const it = item(l.item), st = R.st[l.item]; if (!it.svc && st && st.q > 0 && l.price < st.v / st.q - .005 && !isStaff() && !await ask('লোকসান হচ্ছে', `“${it.name}” কেনা পড়েছে ${m(st.v / st.q)}, বেচছেন ${m(l.price)}। তবুও বেচবেন?`)) return; }
    const p = party(d.party); if (p && p.limit && due(p) + t.total - paid > p.limit && !await ask('বাকির সীমা পার', `${p.name} এর বাকির সীমা ${m(p.limit)}। এই বিক্রিতে বাকি হবে ${m(due(p) + t.total - paid)}।`)) return; }
  if (f.t === 'purchase' && !await cashOk(d.acct, paid, d.id)) return;
  const o = { id: d.id, t: d.t, date: d.date, party: d.party || null, lines: d.lines, disc: t.disc, carry: t.carry, vat: d.vat || 0, note: d.note, ...(pay ? { paid, acct: d.acct } : {}), ...(d.from ? { from: d.from } : {}) }, old = d.id && docu(d.id); if (old) Object.assign(o, { seq: old.seq, no: old.no, ts: old.ts });
  const r = saveDoc(o); if (!r) return; if (d.from) { const x = docu(d.from); if (x) { x.done = r.id; store(); } }
  toast(T[d.t][0] + ' সেভ হয়েছে'); if (old) back(); else swap('doc', { id: r.id });
});
async function cashOk(ac, amt, id) { const o = id && docu(id), b = B('ac:' + ac) + (o && o.acct === ac ? (R.J.find(j => j.d.id === id)?.es.filter(e => e.a === 'ac:' + ac).reduce((s, e) => s - e.x, 0) || 0) : 0); return !(amt > b + .004) || ask('টাকা কম আছে', `${acct(ac).name} এ আছে ${m(b)}, কিন্তু দিচ্ছেন ${m(amt)}। আগের কোনো টাকা লেখা বাদ পড়েছে কি?`, 'তবুও সেভ', 'দেখে নিই'); }

/* ---- ফেরত ---- */
A.ret = async d => {
  const s = d.t === 'sret', b = s ? 'sale' : 'purchase', l = S.docs.filter(x => x.t === b && !x.void && (!d.party || x.party === d.party)).sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.seq - a.seq).map(x => ({ id: x.id, b: dname(x), s: `${dno(x)} | ${ds(x.date)} | ${x.lines.map(l => item(l.item).name).join(', ')}`, r: m(damt(x)) }));
  if (!l.length) return toast(s ? 'আগে কোনো বিক্রি নেই' : 'আগে কোনো কেনা নেই', 1);
  const v = await pick(s ? 'কোন বিক্রির মাল ফেরত এলো?' : 'কোন কেনার মাল ফেরত দিলেন?', l); if (v) go('retform', { t: d.t, ref: v });
};
V.retform = (p, c) => {
  const o = docu(p.ref), h = R.hold[o.id], s = p.t === 'sret'; if (!c.f) c.f = { t: p.t, ref: p.ref, date: today(), acct: o.acct || acc0(), note: '', qty: o.lines.map(() => ''), pm: o.party && R.info[o.id].due > 0 ? 'due' : 'full' };
  const f = c.f;
  return { t: T[p.t][0], g: s ? 'sret' : 'pret', h: `<div class="card"><b>${esc(dname(o))}</b><p class="dim">${dno(o)}, ${dl(o.date)}, মোট ${m(damt(o))}</p></div><div class="card"><h2>কোনটা কতটা ফেরত?</h2>${o.lines.map((l, i) => { const left = r2(l.qty - h.rq[i]), it = item(l.item); return `<div class="ln"><div class="h"><span>${esc(it.name)}</span><span class="dim">${left > 0 ? `সর্বোচ্চ ${q(left)} ${esc(it.unit)}` : 'সব ফেরত হয়ে গেছে'}</span></div>${left > 0 ? `<div class="c"><input style="width:120px" inputmode="decimal" data-i="rq" data-n="${i}" value="${esc(f.qty[i])}" placeholder="০" aria-label="ফেরতের পরিমাণ"><span class="dim">দর ${m(l.price)}</span><button type="button" class="btn" data-a="rall" data-n="${i}" data-x="${left}">সব</button></div>` : ''}</div>`; }).join('')}<div id="tot"></div></div>
  <div class="card"><h2>${s ? 'টাকা কীভাবে ফেরত দেবেন?' : 'টাকা কীভাবে ফেরত পাবেন?'}</h2>${o.party ? `<div class="chips"><button data-a="fset" data-k="pm" data-x="due" class="${f.pm === 'due' ? 'on' : ''}">${s ? 'বাকি থেকে বাদ' : 'পাওনা থেকে বাদ'}</button><button data-a="fset" data-k="pm" data-x="full" class="${f.pm === 'full' ? 'on' : ''}">${s ? 'টাকা ফেরত দিলাম' : 'টাকা ফেরত পেলাম'}</button></div>` : ''}${f.pm === 'full' ? accChips() : ''}</div><div class="card">${dateNote()}</div><div class="say" id="say"></div>`, foot: `<button class="btn p w" data-a="rsave">${ic('check')}ফেরত সেভ করুন</button>`, after: upd };
};
const retCalc = f => { const o = docu(f.ref), h = R.hold[o.id], net = r2(f.qty.reduce((s, x, i) => s + (num(x) || 0) * o.lines[i].price * (h.t.sub ? h.t.net / h.t.sub : 0), 0)); return r2(net * (1 + (o.vat || 0) / 100)); };
V.retform.upd = f => { const t = retCalc(f), o = docu(f.ref), s = f.t === 'sret'; $('#tot').innerHTML = `<div class="sumr tot"><span>ফেরতের দাম</span><span>${m(t)}</span></div>`; $('#say').textContent = t ? `মাল স্টকে ${s ? 'বাড়বে' : 'কমবে'}। ` + (f.pm === 'full' ? `${acct(f.acct).name}: ${m(t)} ${s ? 'কমবে' : 'বাড়বে'}।` : `${dname(o)}: ${s ? 'বাকি' : 'পাওনা'} ${m(t)} কমবে।`) + (o.disc ? ' আগের ছাড় হিসাবে ধরা হয়েছে।' : '') : ''; };
I.rq = (v, d) => { F().qty[d.n] = v; upd(); }; A.rall = d => { F().qty[d.n] = d.x; render(); };
A.rsave = once(async () => {
  const f = F(), o = docu(f.ref), lines = f.qty.map((x, li) => ({ li, qty: num(x) })).filter(l => l.qty !== 0);
  if (!lines.length) return toast('কতটা ফেরত, লিখুন', 1); if (lines.some(l => !(l.qty > 0))) return toast('পরিমাণ ঠিক করে লিখুন', 1); if (f.date < o.date) return toast('ফেরতের তারিখ মূল তারিখের আগে হতে পারে না', 1);
  const d = { t: f.t, ref: f.ref, date: f.date, acct: f.acct, note: f.note, lines, paid: 0 };
  if (f.pm === 'full') { const n = { ...S, docs: [...S.docs, { ...d, id: 'tmp', seq: S.seq + 1 }] }; d.paid = K.replay(n).info.tmp?.total || 0; if (f.t === 'sret' && !await cashOk(f.acct, d.paid)) return; }
  const r = saveDoc(d); if (r) { toast('ফেরত সেভ হয়েছে'); swap('doc', { id: r.id }); }
});

/* ---- টাকার এন্ট্রি: একটাই ফর্ম ---- */
const MF = {
  receipt: { g: 'receipt', who: 'c', disc: 'ছাড় দিলেন (থাকলে)', say: 'কাস্টমার থেকে পেলেন', ac: 'কোথায় রাখলেন' }, payment: { g: 'payment', who: 's', disc: 'ছাড় পেলেন (থাকলে)', say: 'সরবরাহকারীকে দিলেন', ac: 'কোথা থেকে দিলেন' },
  expense: { g: 'expense', cat: () => S.cats, say: 'কত খরচ হলো', ac: 'কোথা থেকে দিলেন' }, income: { g: 'expense', cat: () => INC, say: 'কত টাকা পেলেন', ac: 'কোথায় রাখলেন' },
  transfer: { g: 'transfer', to: 1, say: 'কত টাকা সরালেন', ac: 'কোথা থেকে' }, capital: { g: 'owner', say: 'মালিক কত দিলেন', ac: 'কোথায় রাখলেন' }, draw: { g: 'owner', say: 'মালিক কত নিলেন', ac: 'কোথা থেকে নিলেন' },
  loanin: { g: 'loan', loan: 1, say: 'কত টাকা এলো', ac: 'কোথায় রাখলেন', hint: 'ধার নিলে, অথবা কাউকে দেওয়া ধার ফেরত পেলে' }, loanout: { g: 'loan', loan: 1, say: 'কত টাকা গেল', ac: 'কোথা থেকে দিলেন', hint: 'কাউকে ধার দিলে, অথবা নিজের ধার শোধ করলে। সুদ আলাদা করে খরচে লিখুন' },
  asset: { g: 'asset', say: 'কত দাম', ac: 'কোথা থেকে দিলেন', nm: 'কী কিনলেন (ফ্রিজ, তাক, স্কেল…)' }, dep: { g: 'asset', say: 'কত টাকার ক্ষয়', nm: 'কোন জিনিসের', hint: 'যেমন ৬০,০০০ টাকার ফ্রিজ ৫ বছর চললে মাসে ১,০০০ টাকা ক্ষয়। টাকা কমবে না, শুধু লাভের হিসাব ঠিক হবে' },
  salary: { g: 'salary', staff: 1, say: 'এই মাসের মোট বেতন', ac: 'কোথা থেকে দিলেন', part: 'এখন হাতে কত দিলেন' }, staffpay: { g: 'salary', staff: 1, say: 'কত টাকা দিলেন', ac: 'কোথা থেকে দিলেন', hint: 'অগ্রিম দিলে, অথবা আগের বাকি বেতন দিলে' }
};
const lenders = () => [...new Set(S.docs.filter(d => d.who && !d.void).map(d => d.who))];
V.mform = (p, c) => {
  const o = p.id && docu(p.id), t = o ? o.t : p.t, M = MF[t];
  if (!c.f) c.f = o ? { ...o, amount: String(o.amount), disc: o.disc || '', fee: o.fee || '', paid: o.paid ?? '' } : { t, date: today(), acct: acc0(), to: (S.accts.find(a => a.id !== acc0()) || {}).id || '', party: p.party || '', staff: p.staff || '', who: p.who || '', cat: '', amount: p.amount || '', disc: '', fee: '', paid: '', note: '', month: today().slice(0, 7) };
  const f = c.f; if (t === 'salary' && !f.amount && f.staff) f.amount = String(staffer(f.staff).salary || '');
  const h = `<div style="max-width:640px;margin:auto">${M.who ? `<div class="card">${pBtn('party', M.who)}</div>` : ''}${M.staff ? `<div class="card"><span class="lb">কোন কর্মচারী</span><div class="chips" style="margin:0">${S.staff.map(x => `<button data-a="fset" data-k="staff" data-x="${esc(x.id)}" class="${f.staff === x.id ? 'on' : ''}">${esc(x.name)}</button>`).join('')}<button data-a="go" data-v="staffform">+ নতুন</button></div></div>` : ''}
  ${M.cat ? `<div class="card"><span class="lb">কিসের জন্য</span><div class="chips" style="margin:0">${[...new Set([...M.cat(), ...(f.cat ? [f.cat] : [])])].map(x => `<button data-a="fset" data-k="cat" data-x="${esc(x)}" class="${f.cat === x ? 'on' : ''}">${esc(x)}</button>`).join('')}${t === 'expense' ? '<button data-a="newcat">+ নতুন খাত</button>' : ''}</div></div>` : ''}
  <div class="card">${M.loan ? inp('who', 'কার সাথে (ব্যক্তি, এনজিও বা ব্যাংক)', { list: 'wl' }) + `<datalist id="wl">${lenders().map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}${M.nm ? inp('note', M.nm) : ''}${t === 'salary' ? inp('month', 'কোন মাসের', { type: 'month', re: 1 }) + attNote(f) : ''}${inp('amount', M.say, { n: 1, c: 'money', ph: '০', h: M.hint })}<p class="dim" id="wd" style="margin:-8px 0 12px"></p>${M.disc ? inp('disc', M.disc, { n: 1, ph: '০' }) : ''}${M.part ? inp('paid', M.part, { n: 1, c: 'money', ph: '০', h: 'আগে অগ্রিম নেওয়া থাকলে সেটা বাদ দিয়ে লিখুন' }) : ''}
  ${M.ac ? `<span class="lb">${M.ac}</span>${accChips('acct')}` : ''}${M.to ? `<span class="lb">কোথায় গেল</span>${accChips('to', f.acct)}${inp('fee', 'চার্জ (বিকাশ/ব্যাংক কাটলে)', { n: 1, ph: '০' })}` : ''}</div><div class="card">${M.nm ? inp('date', 'তারিখ', { type: 'date', max: today() }) : dateNote()}</div><div class="say" id="say"></div></div>`;
  return { t: (o ? 'বদলান: ' : '') + T[t][0], g: M.g, h, foot: `<button class="btn p w" data-a="msave">${ic('check')}সেভ করুন</button>`, after: upd };
};
const attNote = f => { if (!f.staff) return ''; let a = 0, l = 0, p = 0; for (const k in S.att) if (k.startsWith(f.month)) { const x = S.att[k][f.staff]; x === 'A' ? a++ : x === 'L' ? l++ : x === 'P' && p++; } const b = B('st:' + f.staff); return `<div class="say">এই মাসে হাজির ${q(p)} দিন, গরহাজির ${q(a)} দিন, ছুটি ${q(l)} দিন।${b > 0 ? ` আগে অগ্রিম নিয়েছেন ${m(b)}।` : b < 0 ? ` আগের বেতন বাকি ${m(-b)}।` : ''}</div>`; };
V.mform.upd = f => {
  const a = num(f.amount) || 0, x = num(f.disc) || 0, w = $('#wd'), y = $('#say'), ac = acct(f.acct).name, p = party(f.party), o = f.id && docu(f.id); w.textContent = a > 0 ? K.words(a) : '';
  let s = ''; if (a > 0) switch (f.t) {
    case 'receipt': case 'payment': if (p) { const od = r2(due(p) + (o && o.party === p.id ? o.amount + (o.disc || 0) : 0)), nd = r2(od - a - x), r = f.t === 'receipt'; s = `${ac}: ${m(a)} ${r ? 'বাড়বে' : 'কমবে'}। ${p.name}: ${r ? 'বাকি' : 'পাওনা'} ${m(od)} থেকে ${nd < 0 ? `শোধ হয়ে ${m(-nd)} অগ্রিম` : m(nd)} হবে।`; } break;
    case 'expense': case 'asset': case 'draw': case 'loanout': case 'staffpay': s = `${ac}: ${m(a)} কমবে।` + (f.t === 'draw' ? ' এটা খরচ নয়, তাই লাভ কমবে না।' : f.t === 'expense' ? ' লাভও এই পরিমাণ কমবে।' : f.t === 'asset' ? ' দোকানের সম্পদ বাড়বে।' : ''); break;
    case 'income': case 'capital': case 'loanin': s = `${ac}: ${m(a)} বাড়বে।` + (f.t === 'income' ? ' লাভও বাড়বে।' : ' এটা লাভ নয়।'); break;
    case 'transfer': s = `${ac}: ${m(a + (num(f.fee) || 0))} কমবে, ${acct(f.to).name}: ${m(a)} বাড়বে।`; break;
    case 'salary': { const pd = num(f.paid) || 0, b = r2(B('st:' + f.staff) + (o ? o.amount - (o.paid || 0) : 0) - a + pd); s = (pd ? `${ac}: ${m(pd)} কমবে। ` : '') + (b < 0 ? `বেতন বাকি থাকবে ${m(-b)}।` : b > 0 ? `অগ্রিম থাকবে ${m(b)}।` : 'বেতন পুরো শোধ।'); }
  } y.textContent = s;
};
A.newcat = async () => { const v = await sheet('নতুন খরচের খাত', '<input id="nc" placeholder="যেমন: জেনারেটরের তেল"><div class="btns"><button class="btn p" data-a="ncok">যোগ করুন</button></div>'); if (v && !S.cats.includes(v)) { S.cats.push(v); store(); } if (v) { F().cat = v; render(); } };
A.ncok = () => closeSheet($('#nc').value.trim());
A.msave = once(async () => {
  const f = F(), M = MF[f.t], bad = x => toast(x, 1), a = num(f.amount), x = num(f.disc), fee = num(f.fee), pd = num(f.paid), o = f.id && docu(f.id);
  if (M.who && !party(f.party)) return bad(M.who === 'c' ? 'কাস্টমার বাছুন' : 'সরবরাহকারী বাছুন'); if (M.staff && !f.staff) return bad('কর্মচারী বাছুন'); if (M.cat && !f.cat) return bad('কিসের জন্য, বাছুন'); if (M.loan && !f.who.trim()) return bad('কার সাথে, নাম লিখুন'); if (M.nm && !f.note.trim()) return bad('জিনিসের নাম লিখুন');
  if (!(a > 0)) return bad('টাকার পরিমাণ লিখুন'); if (!(x >= 0) || !(fee >= 0) || !(pd >= 0)) return bad('টাকার পরিমাণ ঠিক করে লিখুন'); if (M.to && (!f.to || f.to === f.acct)) return bad('দুইটা আলাদা জায়গা বাছুন। দরকার হলে ক্যাশ ও ব্যাংক থেকে নতুন হিসাব খুলুন');
  const out = { payment: a, expense: a, transfer: a + fee, draw: a, loanout: a, asset: a, staffpay: a, salary: pd }[f.t]; if (out && !await cashOk(f.acct, out, f.id)) return;
  if (f.t === 'salary' && !o && S.docs.some(d => d.t === 'salary' && !d.void && d.staff === f.staff && d.month === f.month) && !await ask('আগে লেখা আছে', 'এই মাসের বেতন এই কর্মচারীর নামে আগেই লেখা। আবার লিখবেন?')) return;
  const d = { id: f.id || '', t: f.t, date: f.date, amount: r2(a), note: f.note }; if (M.ac) d.acct = f.acct; if (M.who) { d.party = f.party; d.disc = r2(x); } if (M.staff) d.staff = f.staff; if (M.cat) d.cat = f.cat; if (M.loan) d.who = f.who.trim(); if (M.to) { d.to = f.to; d.fee = r2(fee); } if (f.t === 'salary') { d.month = f.month; d.paid = r2(pd); }
  if (o) Object.assign(d, { seq: o.seq, no: o.no, ts: o.ts });
  const r = saveDoc(d); if (!r) return; toast(T[f.t][0] + ' সেভ হয়েছে'); if (o) back(); else if (f.t === 'receipt') swap('doc', { id: r.id }); else back();
});

/* ---- স্টক ঠিক করা ---- */
V.adjform = (p, c) => {
  if (!c.f) c.f = { item: p.item, mode: 'count', qty: '', date: today(), note: '' }; const f = c.f, it = item(f.item), s = R.st[it.id];
  return { t: 'স্টক ঠিক করা', g: 'stock', h: `<div style="max-width:640px;margin:auto"><div class="card"><b style="font-size:20px">${esc(it.name)}</b><p>খাতায় আছে <b>${q(s.q)} ${esc(it.unit)}</b></p></div><div class="card"><span class="lb">কী হয়েছে?</span><div class="chips">${[['count', 'গুনে দেখলাম'], ['loss', 'নষ্ট বা হারানো'], ['own', 'বাসায় নিলাম']].map(x => `<button data-a="fset" data-k="mode" data-x="${x[0]}" class="${f.mode === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>${inp('qty', f.mode === 'count' ? 'গুনে কত পেলেন (' + esc(it.unit) + ')' : 'কতটা (' + esc(it.unit) + ')', { n: 1, c: 'money' })}${dateNote()}</div><div class="say" id="say"></div></div>`, foot: `<button class="btn p w" data-a="asave">${ic('check')}সেভ করুন</button>`, after: upd };
};
const adjQ = f => { const x = num(f.qty), b = R.st[f.item].q; return f.qty === '' || !(x >= 0) ? NaN : Math.round((f.mode === 'count' ? x - b : -x) * 1e6) / 1e6; };
V.adjform.upd = f => { const x = adjQ(f), it = item(f.item); $('#say').textContent = Number.isNaN(x) ? '' : !x ? 'খাতা আর গোনা মিলে গেছে।' : `স্টক ${q(Math.abs(x))} ${it.unit} ${x > 0 ? 'বাড়বে' : 'কমবে'}।` + (f.mode === 'own' ? ' মালিকের নেওয়া হিসেবে লেখা হবে, লোকসান ধরা হবে না।' : x < 0 ? ' এই মালের কেনা দাম লোকসান ধরা হবে।' : ''); };
A.asave = once(async () => { const f = F(), x = adjQ(f); if (Number.isNaN(x)) return toast('পরিমাণ লিখুন', 1); if (!x) { toast('স্টক মিলে গেছে, কিছু বদলাতে হবে না'); return back(); } if (saveDoc({ t: 'adjust', item: f.item, qty: x, reason: f.mode, date: f.date, note: f.note })) { toast('স্টক ঠিক হয়েছে'); back(); } });

/* ---- মানুষ, মাল, ক্যাশ-ব্যাংক, কর্মচারী ---- */
const wrapF = (t, h, a, g) => ({ t, g, h: `<div style="max-width:640px;margin:auto"><div class="card">${h}</div></div>`, foot: `<button class="btn p w" data-a="${a}">${ic('check')}সেভ করুন</button>`, after: upd });
const chkS = n => { const e = newErr(K.replay(n)); if (e) { toast(e.k === 'stock' ? `এটা করলে “${item(e.item).name}” স্টক শূন্যের নিচে চলে যায়` : 'এই বদল করা যাচ্ছে না', 1); return 0; } S = n; commit(); return 1; };
const upsert = (k, x) => { const l = S[k], i = l.findIndex(y => y.id === x.id); return { ...S, [k]: i < 0 ? [...l, x] : l.map(y => y.id === x.id ? x : y) }; };
const ret = (id, fn) => { ST.pop(); const e = cur(); if (e && e.f) fn(e.f, id); render(); scrollTo(0, e.y || 0); };
V.partyform = (p, c) => { const o = p.id && party(p.id); if (!c.f) c.f = o ? { ...o, open: o.open || '', limit: o.limit || '' } : { type: p.type, name: '', phone: '', addr: '', open: '', limit: '' }; const u = c.f.type === 'c'; return wrapF((o ? 'বদলান: ' : 'নতুন ') + (u ? 'কাস্টমার' : 'সরবরাহকারী'), inp('name', 'নাম') + inp('phone', 'মোবাইল নম্বর', { type: 'tel', ph: '01XXXXXXXXX' }) + (NA && !o ? `<button type="button" class="btn w" style="margin-bottom:13px" data-a="book">${ic('users')}ফোনবুক থেকে নিন</button>` : '') + inp('addr', 'ঠিকানা (ইচ্ছা হলে)') + inp('open', u ? 'আগের বাকি কত?' : 'আগে থেকে কত পাবে?', { n: 1, ph: '০', h: 'এই খাতা শুরু করার আগের হিসাব। না থাকলে খালি রাখুন' }) + (u ? inp('limit', 'সর্বোচ্চ কত বাকি দেবেন?', { n: 1, ph: 'সীমা নেই', h: 'পার হলে বিক্রির সময় মনে করিয়ে দেবে' }) : ''), 'psave', 'start'); };
A.book = () => NA.contact(); function onContact(n, p) { const f = F(); if (!f || cur().v !== 'partyform') return; if (!p) toast('নম্বর আনা যায়নি, হাতে লিখুন', 1); f.name = f.name || n; f.phone = p.replace(/[\s-]/g, '').replace(/^\+?88(?=01)/, ''); render(); }
A.psave = () => { const e = cur(), f = e.f, o = num(f.open), l = num(f.limit); if (!f.name.trim()) return toast('নাম লিখুন', 1); if (!(o >= 0) || !(l >= 0)) return toast('টাকার পরিমাণ ঠিক করে লিখুন', 1); if (!f.id && S.parties.some(p => p.type === f.type && p.name === f.name.trim())) return toast('এই নামে আগে থেকেই আছে। নামের সাথে এলাকা লিখে আলাদা করুন', 1); const x = { ...f, id: f.id || uid('p'), name: f.name.trim(), open: r2(o), limit: r2(l), date: f.date || today() }; if (!chkS(upsert('parties', x))) return; toast('সেভ হয়েছে'); if (e.p.ret) ret(x.id, (g, id) => g[e.p.ret] = id); else back(); };
const UNIT = ['পিস', 'কেজি', 'লিটার', 'প্যাকেট', 'হালি', 'ডজন', 'বস্তা', 'কার্টন', 'গজ', 'মিটার', 'ফুট', 'জোড়া', 'সেট', 'পাতা', 'বার'];
V.itemform = (p, c) => {
  const o = p.id && S.items.find(i => i.id === p.id); if (!c.f) c.f = o ? { ...o, openQty: o.openQty || '', openCost: o.openCost || '', alert: o.alert || '', svc: o.svc ? '1' : '' } : { name: '', unit: 'পিস', cat: '', cost: '', price: '', alert: '', code: '', svc: '', openQty: '' }; const f = c.f;
  return wrapF(o ? 'মাল বদলান' : 'নতুন মাল', `${o ? '' : `<div class="chips"><button data-a="fset" data-k="svc" data-x="" class="${f.svc ? '' : 'on'}">মাল</button><button data-a="fset" data-k="svc" data-x="1" class="${f.svc ? 'on' : ''}">সেবা (চুল কাটা, মেরামত…)</button></div>`}${inp('name', 'নাম', { ph: f.svc ? 'যেমন: চুল কাটা' : 'যেমন: মিনিকেট চাল' })}<label class="f"><span>মাপ</span><select data-i="f" data-k="unit">${[...new Set([...UNIT, f.unit])].map(u => `<option ${u === f.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></label><div class="fr">${f.svc ? '' : inp('cost', 'কেনা দাম', { n: 1 })}${inp('price', 'বেচা দাম', { n: 1 })}</div><p id="mg" class="g b" style="margin:-6px 0 12px"></p>${f.svc ? '' : `<div class="fr">${inp('openQty', 'দোকানে এখন কত আছে', { n: 1, ph: '০', h: o ? 'শুরুর পরিমাণ। আজকের স্টক বদলাতে “স্টক ঠিক করা” ব্যবহার করুন' : '' })}${inp('alert', 'কত থাকলে মনে করাবো', { n: 1, ph: '০' })}</div>`}<div class="fr">${inp('cat', 'ধরন (ইচ্ছা হলে)', { list: 'cl', ph: 'যেমন: মসলা' })}${inp('code', 'কোড বা বারকোড', {})}</div><datalist id="cl">${[...new Set(S.items.map(i => i.cat).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>`, 'isave', 'item');
};
V.itemform.upd = f => { const c = num(f.cost), p = num(f.price); $('#mg').textContent = !f.svc && c > 0 && p > 0 ? (p >= c ? `প্রতি ${f.unit}তে লাভ ${m(p - c)}` : `সাবধান: প্রতি ${f.unit}তে লোকসান ${m(c - p)}`) : ''; $('#mg').className = p >= c ? 'g b' : 'r b'; };
A.isave = () => { const e = cur(), f = e.f, v = k => num(f[k]); if (!f.name.trim()) return toast('মালের নাম লিখুন', 1); if (['cost', 'price', 'openQty', 'alert'].some(k => !(v(k) >= 0))) return toast('সংখ্যাগুলো ঠিক করে লিখুন', 1); if (!f.id && S.items.some(i => i.name === f.name.trim())) return toast('এই নামের মাল আগে থেকেই আছে', 1); if (!f.svc && v('openQty') > 0 && !(v('cost') > 0) && !f.id) return toast('স্টক থাকলে কেনা দামও লিখুন, নইলে লাভ ঠিক আসবে না', 1);
  const o = f.id && item(f.id), x = { ...f, id: f.id || uid('i'), name: f.name.trim(), cost: r2(v('cost')), price: r2(v('price')), openQty: v('openQty'), openCost: o ? (o.openQty ? o.openCost : r2(v('cost'))) : r2(v('cost')), alert: v('alert'), svc: !!f.svc, date: f.date || today() }; if (!chkS(upsert('items', x))) return; toast('সেভ হয়েছে'); if (e.p.ret) ret(x.id, (g, id) => g.lines && g.lines.push(lineFor(item(id), isS(g.t)))); else back(); };
V.acctform = (p, c) => { const o = p.id && acct(p.id); if (!c.f) c.f = o ? { ...o, open: o.open || '' } : { kind: 'mfs', name: '', no: '', open: '' }; const f = c.f; return wrapF(o ? 'হিসাব বদলান' : 'নতুন ক্যাশ বা ব্যাংক', `<div class="chips">${Object.entries(KIND).map(([k, n]) => `<button data-a="fset" data-k="kind" data-x="${k}" class="${f.kind === k ? 'on' : ''}">${n}</button>`).join('')}</div>${inp('name', 'নাম', { ph: { cash: 'যেমন: দোকানের ক্যাশ', bank: 'যেমন: ইসলামী ব্যাংক', mfs: 'যেমন: বিকাশ' }[f.kind] })}${inp('open', 'শুরুতে কত টাকা আছে', { n: 1, ph: '০' })}`, 'acsave', 'start'); };
A.acsave = () => { const f = F(), o = num(f.open); if (!f.name.trim()) return toast('নাম লিখুন', 1); if (!(o >= 0)) return toast('টাকার পরিমাণ ঠিক করে লিখুন', 1); if (chkS(upsert('accts', { ...f, id: f.id || uid('a'), name: f.name.trim(), open: r2(o), date: f.date || today() }))) { toast('সেভ হয়েছে'); back(); } };
V.staffform = (p, c) => { const o = p.id && staffer(p.id); if (!c.f) c.f = o ? { ...o } : { name: '', job: '', phone: '', salary: '' }; return wrapF(o ? 'কর্মচারী বদলান' : 'নতুন কর্মচারী', inp('name', 'নাম') + inp('job', 'কাজ', { ph: 'যেমন: সেলসম্যান' }) + inp('phone', 'মোবাইল নম্বর', { type: 'tel' }) + inp('salary', 'মাসিক বেতন', { n: 1, c: 'money' }), 'ssave', 'salary'); };
A.ssave = () => { const f = F(), s = num(f.salary); if (!f.name.trim()) return toast('নাম লিখুন', 1); if (!(s >= 0)) return toast('বেতন ঠিক করে লিখুন', 1); if (chkS(upsert('staff', { ...f, id: f.id || uid('s'), name: f.name.trim(), salary: r2(s), date: f.date || today() }))) { toast('সেভ হয়েছে'); back(); } };
