/* হিসাব খাতা - হিসাবের ইঞ্জিন। সব এন্ট্রি তারিখ ধরে বারবার চালিয়ে (replay) জাবেদা, স্টক ও ব্যালেন্স বানায়।
   খরচ পদ্ধতি: চলমান গড় (moving weighted average)। */
(function (g) {
  const r2 = x => { const v = Math.round((Math.abs(x) + 1e-9) * 100) / 100; return x < 0 ? -v || 0 : v; };
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const EPS = 1e-6;

  // বিক্রি/কেনার মোট
  function totals(d) {
    const amt = d.lines.map(l => r2(l.qty * l.price));
    const sub = r2(sum(amt, x => x)), disc = r2(d.disc || 0), carry = r2(d.carry || 0);
    const net = r2(sub - disc), vat = r2(net * (d.vat || 0) / 100);
    return { amt, sub, disc, net, vat, carry, total: r2(net + vat + carry) };
  }

  function replay(S) {
    const bal = {}, J = [], moves = [], errs = [], info = {}, st = {}, hold = {};
    const item = {}; S.items.forEach(i => { item[i.id] = i; st[i.id] = { q: 0, v: 0 }; });
    const post = (d, es) => {
      let t = 0; const out = [];
      es.forEach(([a, x]) => { x = r2(x); if (!x) return; t += x; bal[a] = r2((bal[a] || 0) + x); out.push({ a, x }); });
      if (Math.abs(t) > 0.004) errs.push({ k: 'unbalanced', d, diff: r2(t) });
      if (out.length) J.push({ d, date: d.date, es: out });
    };
    const move = (d, id, q, v) => {
      const s = st[id]; if (!s) { errs.push({ k: 'noitem', d }); return; }
      s.q = Math.abs(s.q + q) < EPS ? 0 : Math.round((s.q + q) * 1e6) / 1e6; s.v = s.q === 0 && Math.abs(s.v + v) < .01 ? 0 : r2(s.v + v);
      moves.push({ d, date: d.date, item: id, q, v, bq: s.q, bv: s.v });
      if (s.q < -EPS) errs.push({ k: 'stock', item: id, q: s.q, short: -s.q, d });
    };
    const costOut = (id, q) => { const s = st[id]; if (!s) return 0; if (s.q <= EPS) return r2(q * ((item[id] && item[id].cost) || 0)); return Math.abs(s.q - q) < EPS ? s.v : r2(q * s.v / s.q); };

    // শুরুর জের
    const opens = [];
    const od = (date, name, es, f) => opens.push({ date, es, f, d: { id: 'open', t: 'open', no: '', date, seq: -1, note: name } });
    S.accts.forEach(a => a.open && od(a.date, a.name, [['ac:' + a.id, a.open], ['cap', -a.open]]));
    S.parties.forEach(p => p.open && od(p.date, p.name, p.type === 'c' ? [['ar:' + p.id, p.open], ['cap', -p.open]] : [['ap:' + p.id, -p.open], ['cap', p.open]]));
    S.items.forEach(i => { if (!i.svc && i.openQty) { const v = r2(i.openQty * (i.openCost || 0)); od(i.date, i.name, [['inv', v], ['cap', -v]], d => move(d, i.id, i.openQty, v)); } });

    const list = opens.map(o => ({ date: o.date, seq: -1, o })).concat(S.docs.filter(d => !d.void).map(d => ({ date: d.date, seq: d.seq, d })));
    list.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq || (a.d && b.d ? (a.d.id < b.d.id ? -1 : 1) : 0));

    for (const x of list) {
      if (x.o) { if (x.o.f) x.o.f(x.o.d); post(x.o.d, x.o.es); continue; }
      const d = x.d, ac = 'ac:' + d.acct;
      switch (d.t) {
        case 'sale': {
          const t = totals(d), paid = d.party ? r2(d.paid || 0) : t.total; let cost = 0;
          const lc = d.lines.map(l => { if (!item[l.item] || item[l.item].svc) return 0; const c = costOut(l.item, l.qty); move(d, l.item, -l.qty, -c); cost += c; return c; });
          cost = r2(cost);
          hold[d.id] = { t, lc, d, rq: d.lines.map(() => 0), rc: d.lines.map(() => 0), rn: 0, rv: 0 };
          info[d.id] = { ...t, paid, due: r2(t.total - paid), cost, profit: r2(t.net - cost) };
          post(d, [[ac, paid], ['ar:' + d.party, t.total - paid], ['sds', t.disc], ['sal', -t.sub], ['vo', -t.vat], ['dlv', -t.carry], ['cg', cost], ['inv', -cost]]);
          break;
        }
        case 'purchase': {
          const t = totals(d), paid = d.party ? r2(d.paid || 0) : t.total, val = r2(t.net + t.carry); let left = val;
          const lc = d.lines.map((l, i) => { const v = i === d.lines.length - 1 ? r2(left) : r2(t.sub ? val * t.amt[i] / t.sub : 0); left -= v; move(d, l.item, l.qty, v); return v; });
          hold[d.id] = { t, lc, d, rq: d.lines.map(() => 0), rn: 0, rv: 0 };
          info[d.id] = { ...t, paid, due: r2(t.total - paid) };
          post(d, [['inv', val], ['vi', t.vat], [ac, -paid], ['ap:' + d.party, -(t.total - paid)]]);
          break;
        }
        case 'sret': case 'pret': {
          const h = hold[d.ref]; if (!h) { errs.push({ k: 'noref', d }); break; }
          let net = 0; const sale = d.t === 'sret';
          d.lines.forEach(l => { h.rq[l.li] += l.qty; if (h.rq[l.li] > h.d.lines[l.li].qty + EPS) errs.push({ k: 'over', d, item: h.d.lines[l.li].item }); net += h.t.sub ? l.qty * h.d.lines[l.li].price * h.t.net / h.t.sub : 0; });
          const all = h.d.lines.every((l, i) => Math.abs(l.qty - h.rq[i]) < EPS);
          net = all ? r2(h.t.net - h.rn) : r2(net);
          const vat = all ? r2(h.t.vat - h.rv) : r2(net * (h.d.vat || 0) / 100); h.rn = r2(h.rn + net); h.rv = r2(h.rv + vat);
          const total = r2(net + vat), party = h.d.party, paid = party ? r2(d.paid || 0) : total; let cost = 0;
          d.lines.forEach(l => {
            const L = h.d.lines[l.li]; if (!item[L.item] || item[L.item].svc) return;
            let c; if (sale) { c = Math.abs(h.rq[l.li] - L.qty) < EPS ? r2(h.lc[l.li] - h.rc[l.li]) : r2(h.lc[l.li] * l.qty / L.qty); h.rc[l.li] += c; move(d, L.item, l.qty, c); }
            else { c = costOut(L.item, l.qty); move(d, L.item, -l.qty, -c); }
            cost += c;
          });
          cost = r2(cost); info[d.id] = { net, vat, total, paid, due: r2(total - paid), cost, party };
          if (sale) post(d, [['srt', net], ['vo', vat], [ac, -paid], ['ar:' + party, -(total - paid)], ['inv', cost], ['cg', -cost]]);
          else post(d, [[ac, paid], ['ap:' + party, total - paid], ['vi', -vat], ['inv', -cost], ['ls', cost - net]]);
          break;
        }
        case 'receipt': post(d, [[ac, d.amount], ['sds', d.disc || 0], ['ar:' + d.party, -(d.amount + (d.disc || 0))]]); break;
        case 'payment': post(d, [['ap:' + d.party, d.amount + (d.disc || 0)], [ac, -d.amount], ['pds', -(d.disc || 0)]]); break;
        case 'expense': post(d, [['ex:' + d.cat, d.amount], [ac, -d.amount]]); break;
        case 'income': post(d, [[ac, d.amount], ['oi:' + d.cat, -d.amount]]); break;
        case 'transfer': post(d, [['ac:' + d.to, d.amount], [ac, -(d.amount + (d.fee || 0))], ['ex:ব্যাংক ও মোবাইল চার্জ', d.fee || 0]]); break;
        case 'capital': post(d, [[ac, d.amount], ['cap', -d.amount]]); break;
        case 'draw': post(d, [['drw', d.amount], [ac, -d.amount]]); break;
        case 'loanin': post(d, [[ac, d.amount], ['ln:' + d.who, -d.amount]]); break;
        case 'loanout': post(d, [['ln:' + d.who, d.amount], [ac, -d.amount]]); break;
        case 'asset': post(d, [['fa', d.amount], [ac, -d.amount]]); break;
        case 'dep': post(d, [['dp', d.amount], ['ad', -d.amount]]); break;
        case 'salary': post(d, [['ex:কর্মচারীর বেতন', d.amount], ['st:' + d.staff, -(d.amount - (d.paid || 0))], [ac, -(d.paid || 0)]]); break;
        case 'staffpay': post(d, [['st:' + d.staff, d.amount], [ac, -d.amount]]); break;
        case 'close': post(d, [[ac, d.diff], ['cs', -d.diff]]); break;
        case 'adjust': {
          const s = st[d.item]; if (!s) break;
          const v = d.qty < 0 ? -costOut(d.item, -d.qty) : r2(d.qty * (s.q > EPS ? s.v / s.q : item[d.item].cost || 0));
          move(d, d.item, d.qty, v); info[d.id] = { total: Math.abs(v) };
          post(d, [['inv', v], [d.reason === 'own' ? 'drw' : 'ls', -v]]); break;
        }
        case 'quote': case 'po': info[d.id] = totals(d); break;
      }
      if (!info[d.id]) info[d.id] = { total: r2(d.amount || Math.abs(d.diff || 0)) };
    }
    return { bal, J, moves, errs, info, st, hold };
  }

  // একটা সময়ের নড়াচড়া / কোনো তারিখের ব্যালেন্স
  function range(R, from, to) { const b = {}; for (const j of R.J) if ((!from || j.date >= from) && (!to || j.date <= to)) for (const e of j.es) b[e.a] = r2((b[e.a] || 0) + e.x); return b; }

  function pl(b) {
    const v = a => b[a] || 0, pre = p => Object.keys(b).filter(k => k.startsWith(p) && b[k]);
    const sales = -v('sal'), ret = v('srt'), disc = v('sds'), net = r2(sales - ret - disc), cogs = v('cg'), gross = r2(net - cogs);
    const inc = pre('oi:').map(k => [k.slice(3), -b[k]]); if (v('dlv')) inc.push(['ডেলিভারি চার্জ', -v('dlv')]); if (v('pds')) inc.push(['সরবরাহকারীর ছাড়', -v('pds')]);
    if (v('cs') < 0) inc.push(['ক্যাশ বেশি পাওয়া', -v('cs')]); if (v('ls') < 0) inc.push(['স্টক বেশি পাওয়া', -v('ls')]);
    const exp = pre('ex:').map(k => [k.slice(3), b[k]]); if (v('ls') > 0) exp.push(['মাল নষ্ট বা ঘাটতি', v('ls')]); if (v('cs') > 0) exp.push(['ক্যাশ ঘাটতি', v('cs')]); if (v('dp')) exp.push(['সম্পদের ক্ষয় (অবচয়)', v('dp')]);
    exp.sort((a, b) => b[1] - a[1]);
    const ti = r2(sum(inc, x => x[1])), te = r2(sum(exp, x => x[1]));
    return { sales, ret, disc, net, cogs, gross, inc, exp, ti, te, profit: r2(gross + ti - te) };
  }

  function bs(S, R, to) {
    const b = range(R, '', to), v = a => b[a] || 0, P = pl(b), assets = [], liab = [];
    const split = (pre, an, ln) => { let a = 0, l = 0; for (const k in b) if (k.startsWith(pre)) b[k] > 0 ? a += b[k] : l -= b[k]; if (r2(a)) assets.push([an, r2(a)]); if (r2(l)) liab.push([ln, r2(l)]); };
    S.accts.forEach(a => { const x = v('ac:' + a.id); if (x >= 0) x && assets.push([a.name, x]); else liab.push([a.name + ' (ঋণাত্মক)', -x]); });
    split('ar:', 'কাস্টমারের কাছে পাবো', 'কাস্টমারের অগ্রিম'); if (v('inv')) assets.push(['দোকানের মাল (স্টক)', v('inv')]);
    split('ap:', 'সরবরাহকারীকে অগ্রিম', 'সরবরাহকারী পাবে'); split('st:', 'কর্মচারীকে অগ্রিম', 'বেতন বাকি'); split('ln:', 'ধার দেওয়া টাকা', 'ধার নেওয়া টাকা');
    const fa = r2(v('fa') + v('ad')); if (fa) assets.push(['আসবাব ও যন্ত্রপাতি', fa]);
    const vat = r2(v('vo') + v('vi')); if (vat > 0) assets.push(['ভ্যাট ফেরত পাবো', vat]); else if (vat < 0) liab.push(['ভ্যাট দিতে হবে', -vat]);
    const eq = [['মালিকের দেওয়া মূলধন', -v('cap')], ['এ পর্যন্ত লাভ', P.profit]]; if (v('drw')) eq.push(['মালিক তুলেছেন', -v('drw')]);
    const ta = r2(sum(assets, x => x[1])), tl = r2(sum(liab, x => x[1])), te = r2(sum(eq, x => x[1]));
    return { assets, liab, eq, ta, tl, te, diff: r2(ta - tl - te) };
  }

  // কতদিনের বাকি: পুরনো বাকি আগে শোধ ধরে
  function ageing(R, acc, sign, today) {
    const deb = []; let cr = 0;
    for (const j of R.J) for (const e of j.es) if (e.a === acc) { const x = e.x * sign; x > 0 ? deb.push([j.date, x]) : cr -= x; }
    const b = [0, 0, 0]; let oldest = '';
    for (const [dt, x] of deb) { const u = Math.min(cr, x); cr -= u; const l = r2(x - u); if (l <= 0) continue; if (!oldest) oldest = dt; const n = (Date.parse(today) - Date.parse(dt)) / 864e5; b[n <= 30 ? 0 : n <= 60 ? 1 : 2] += l; }
    return { b: b.map(r2), oldest };
  }

  const W = 'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বায়ান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'.split(' ');
  function words(n) {
    n = r2(Math.abs(n)); let i = Math.floor(n); const p = Math.round((n - i) * 100);
    const f = i => { if (!i) return ''; const o = []; const c = Math.floor(i / 1e7); if (c) o.push(f(c) + ' কোটি'); i %= 1e7; const l = Math.floor(i / 1e5); if (l) o.push(W[l] + ' লাখ'); i %= 1e5; const h = Math.floor(i / 1e3); if (h) o.push(W[h] + ' হাজার'); i %= 1e3; const s = Math.floor(i / 100); if (s) o.push(W[s] + 'শ'); i %= 100; if (i) o.push(W[i]); return o.join(' '); };
    return (f(i) || W[0]) + ' টাকা' + (p ? ' ' + W[p] + ' পয়সা' : '') + ' মাত্র';
  }
  g.Khata = { r2, totals, replay, range, pl, bs, ageing, words, W };
})(typeof window === 'undefined' ? globalThis : window);
