'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.tag}</svg>`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- Dados (só neste dispositivo) ---------- */
const COLORS = { green: '#1c9a53', orange: '#df7a10', red: '#df4147', blue: '#2b76ee', purple: '#8656ea', teal: '#0d9494', pink: '#d94791', yellow: '#b98a00', brown: '#95674a', gray: '#74747e' };
const CAT_ICONS = ['cart', 'fuel', 'food', 'house', 'car', 'health', 'shirt', 'plane', 'bus', 'book', 'film', 'paw', 'phone', 'bolt', 'gym', 'gift', 'coffee', 'baby', 'tool', 'tag'];
const KEY = window.DEMO ? 'talao-demo' : 'talao';
const NONE = { id: '', name: 'Sem categoria', icon: 'tag', color: 'gray' };
const fresh = () => ({ v: 1, cats: [
  { id: 'super', name: 'Supermercado', icon: 'cart', color: 'green' },
  { id: 'fuel', name: 'Combustíveis', icon: 'fuel', color: 'orange' },
  { id: 'rest', name: 'Restaurantes', icon: 'food', color: 'red' }], exp: [], shops: {} });

function clean(d) { // valida o que vem do disco ou de uma cópia
  if (!d || !Array.isArray(d.cats) || !Array.isArray(d.exp)) return null;
  const str = (s, n) => String(s ?? '').slice(0, n);
  return { v: 1,
    cats: d.cats.filter(c => c?.id && c.name).map(c => ({ id: str(c.id, 40), name: str(c.name, 40), icon: CAT_ICONS.includes(c.icon) ? c.icon : 'tag', color: COLORS[c.color] ? c.color : 'gray' })),
    exp: d.exp.filter(e => e?.id && Number.isInteger(e.cents) && /^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(e.date)).map(e => ({ id: str(e.id, 40), cents: e.cents, date: e.date, cat: str(e.cat, 40), name: str(e.name, 60), nif: str(e.nif, 9), doc: str(e.doc, 90), at: +e.at || 0 })),
    shops: Object.fromEntries(Object.entries(d.shops || {}).filter(([k, s]) => /^\d{9}$/.test(k) && s).map(([k, s]) => [k, { name: str(s.name, 60), cat: str(s.cat, 40) }])) };
}
let db;
try { db = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
if (!db) db = window.DEMO ? demo() : fresh();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch { toast({ icon: 'x', title: 'Não foi possível guardar', sub: 'Exporte uma cópia nas opções.' }); return false; }
}
const cat = id => db.cats.find(c => c.id === id) || NONE;
const col = c => `--c:${COLORS[c.color] || COLORS.gray}`;

function demo() {
  const d = fresh(), n = new Date(); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let m = 0; m <= 11; m++) {
    const y = n.getFullYear(), days = m === n.getMonth() ? n.getDate() : 28;
    if (m > n.getMonth()) break;
    const put = (cat, name, lo, hi, k) => { for (let i = 0; i < k; i++) { const day = 1 + Math.floor(rnd() * days); d.exp.push({ id: `d${m}${cat}${i}`, cents: Math.round(lo + rnd() * (hi - lo)), date: `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, cat, name: name[i % name.length], at: i }); } };
    put('super', ['Pingo Doce', 'Continente', 'Lidl', 'Mercadona'], 1800, 7600, 6);
    put('fuel', ['Galp', 'BP'], 3500, 6200, 2);
    put('rest', ['Tasca do Bairro', 'Café Central', 'Pizzaria'], 900, 4200, 4);
  }
  return d;
}

/* ---------- Datas e valores ---------- */
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const mk = (y, m) => { const d = new Date(y, m, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const shift = (k, n) => mk(+k.slice(0, 4), +k.slice(5) - 1 + n);
const mDate = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, 1);
const mName = k => mDate(k).toLocaleDateString('pt-PT', { month: 'long' });
const cap = s => s[0].toUpperCase() + s.slice(1);
const nf = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = c => nf.format(c / 100).replace('-', '−') + '\u00a0€';
const big = c => { const [a, b] = nf.format(c / 100).replace('-', '−').split(','); return `${a}<span>,${b}\u00a0€</span>`; };
const sum = l => l.reduce((s, e) => s + e.cents, 0);
const inM = k => db.exp.filter(e => e.date.startsWith(k));
const dayLabel = d => { const t = today(); if (d === t) return 'Hoje'; const y = new Date(); y.setDate(y.getDate() - 1); if (d === `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`) return 'Ontem'; const [a, b, c] = d.split('-').map(Number); return new Date(a, b - 1, c).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }); };

/* ---------- Estado do ecrã ---------- */
let tab = 'm', month = today().slice(0, 7), year = +month.slice(0, 4), focusCat = null, shown = null;
const lastMonth = () => db.exp.reduce((m, e) => e.date.slice(0, 7) > m ? e.date.slice(0, 7) : m, today().slice(0, 7));

function byCat(list) {
  const t = new Map(db.cats.map(c => [c.id, { c, cents: 0, n: 0 }]));
  for (const e of list) { const id = cat(e.cat).id; if (!t.has(id)) t.set(id, { c: NONE, cents: 0, n: 0 }); const x = t.get(id); x.cents += e.cents; x.n++; }
  return [...t.values()].sort((a, b) => b.cents - a.cents);
}
const mixBar = rows => { const p = rows.filter(r => r.cents > 0); return p.length ? `<div class="mix" aria-hidden="true">${p.map(r => `<i style="${col(r.c)};--v:${r.cents}"></i>`).join('')}</div>` : '<div class="mix empty"></div>'; };
const nDesp = n => n === 1 ? '1 despesa' : `${n} despesas`;
const expRow = (e, showDay) => { const c = cat(e.cat); return `<li><button class="row" data-exp="${esc(e.id)}"><span class="tile" style="${col(c)}">${ic(c.icon)}</span><span class="t"><b>${esc(e.name || c.name)}</b><small>${showDay ? dayLabel(e.date) : esc(c.name)}</small></span><span class="v num">${eur(e.cents)}</span></button></li>`; };

function compare(k, total) {
  const p = shift(k, -1), now = k === today().slice(0, 7), day = today().slice(8);
  const prev = sum(inM(p).filter(e => !now || e.date.slice(8) <= day));
  if (!inM(p).length || !prev) return '';
  const d = total - prev, until = now ? ` até dia ${+day}` : '';
  return !d ? `O mesmo que em ${mName(p)}${until}` : `${d > 0 ? 'Mais' : 'Menos'} ${eur(Math.abs(d))} do que em ${mName(p)}${until}`;
}
const sumCls = c => Math.abs(c) >= 1e6 ? 'sum long' : 'sum';

function monthPage(k, cls = '') {
  const list = inM(k), rows = byCat(list), total = sum(list), cmp = compare(k, total);
  const days = [...new Set(list.map(e => e.date))].sort().reverse();
  return `<div class="page ${cls}" ${cls ? 'inert' : ''}>
    <div class="total"><div class="${sumCls(total)}" data-sum>${big(total)}</div><p>${cmp || (list.length ? nDesp(list.length) : 'Ainda sem despesas neste mês')}</p></div>
    ${mixBar(rows)}
    <ul class="group">${rows.map(r => `<li><button class="row ${r.n ? '' : 'zero'}" data-cat="${esc(r.c.id)}"><span class="tile" style="${col(r.c)}">${ic(r.c.icon)}</span><span class="t"><b>${esc(r.c.name)}</b>${r.n ? `<small>${nDesp(r.n)}</small>` : ''}</span><span class="v num">${eur(r.cents)}</span></button></li>`).join('')}
      <li><button class="row add" data-newcat><span class="tile ghost">${ic('plus')}</span><span class="t"><b>Nova categoria</b></span></button></li></ul>
    ${days.length ? days.map(d => { const l = list.filter(e => e.date === d).sort((a, b) => b.at - a.at); return `<h2>${dayLabel(d)}<span class="num">${eur(sum(l))}</span></h2><ul class="group">${l.map(e => expRow(e)).join('')}</ul>`; }).join('')
      : `<div class="empty-note"><b>Leia a primeira fatura</b>Toque no botão do QR e aponte para o código impresso no talão.</div>`}
  </div>`;
}

function yearPage() {
  const list = db.exp.filter(e => e.date.startsWith(year + '-')), rows = byCat(list);
  if (focusCat !== null && !rows.some(r => r.c.id === focusCat && r.n)) focusCat = null;
  const pick = focusCat === null ? list : list.filter(e => cat(e.cat).id === focusCat);
  const months = [...Array(12)].map((_, i) => { const k = mk(year, i), l = pick.filter(e => e.date.startsWith(k)); return { k, total: sum(l), rows: rows.map(r => ({ c: r.c, cents: sum(l.filter(e => cat(e.cat).id === r.c.id)) })).filter(r => r.cents > 0) }; });
  const max = Math.max(1, ...months.map(m => m.rows.reduce((s, r) => s + r.cents, 0))), used = months.filter(m => m.total).length, total = sum(pick);
  return `<div class="total"><div class="${sumCls(total)}" data-sum>${big(total)}</div><p>${focusCat !== null ? esc(cat(focusCat).name) + ' · ' : ''}${used ? `média de ${eur(Math.round(total / used))} por mês` : 'Sem despesas neste ano'}</p></div>
    <div class="chart">${months.map(m => `<button data-month="${m.k}" class="${m.k === today().slice(0, 7) ? 'now' : ''}" aria-label="${cap(mName(m.k))}: ${eur(m.total)}"><span class="stack">${m.rows.map(r => `<i style="${col(r.c)};--h:${(r.cents / max * 100).toFixed(1)}"></i>`).join('')}</span>${mName(m.k)[0].toUpperCase()}</button>`).join('')}</div>
    <h2>Por categoria<span>${focusCat !== null ? 'Toque de novo para ver tudo' : 'Toque para isolar'}</span></h2>
    <ul class="group ${focusCat !== null ? 'dim' : ''}">${rows.map(r => `<li><button class="row ${r.n ? '' : 'zero'}" style="${col(r.c)}" ${r.n ? '' : 'disabled'} aria-pressed="${r.c.id === focusCat}" data-focus="${esc(r.c.id)}"><span class="tile">${ic(r.c.icon)}</span><span class="t"><b>${esc(r.c.name)}</b>${r.n ? `<small>média ${eur(Math.round(r.cents / Math.max(1, new Set(list.filter(e => cat(e.cat).id === r.c.id).map(e => e.date.slice(0, 7))).size)))} / mês</small>` : ''}</span><span class="v num">${eur(r.cents)}</span></button></li>`).join('')}</ul>`;
}

/* ---------- Desenho ---------- */
let W = innerWidth;
const track = new Spring(0, x => { $('#track').style.transform = `translate3d(${x}px,0,0)`; });
const count = new Spring(0, c => { const el = $(tab === 'm' ? '.page:not(.prev):not(.next) [data-sum]' : '#year [data-sum]'); if (el) el.innerHTML = big(Math.round(c)); });
const thumb = new Spring(0, x => { $('#thumb').style.transform = `translateX(${x * 100}%)`; });

function render(roll) {
  const m = tab === 'm', from = shown;
  $('#pager').hidden = !m; $('#year').hidden = m;
  $('#title').innerHTML = m ? `${cap(mName(month))} <small>${month.slice(0, 4)}</small>` : year;
  $('#next').disabled = m ? month >= lastMonth() : year >= +lastMonth().slice(0, 4);
  $('#prev').setAttribute('aria-label', m ? 'Mês anterior' : 'Ano anterior'); $('#next').setAttribute('aria-label', m ? 'Mês seguinte' : 'Ano seguinte');
  $('#tab-m').setAttribute('aria-current', m ? 'page' : 'false'); $('#tab-y').setAttribute('aria-current', m ? 'false' : 'page');
  if (m) $('#track').innerHTML = monthPage(shift(month, -1), 'prev') + monthPage(month) + (month < lastMonth() ? monthPage(shift(month, 1), 'next') : '');
  else $('#year').innerHTML = yearPage();
  count.stop();
  shown = m ? sum(inM(month)) : sum(db.exp.filter(e => e.date.startsWith(year + '-') && (focusCat === null || cat(e.cat).id === focusCat)));
  if (roll && from !== null && from !== shown) { count.set(from); count.go(shown, { response: .45, eps: 1 }); }
  tip();
}
const standalone = () => navigator.standalone || matchMedia('(display-mode:standalone)').matches;
function tip() {
  $('#tip').innerHTML = window.DEMO ? !db.exp.some(e => /^d\d+(super|fuel|rest)/.test(e.id)) ? '' : '<button class="tip press" data-clear><span>A experimentar com dados de exemplo</span><u>Começar do zero</u></button>'
    : !standalone() && /iPhone|iPad/.test(navigator.userAgent) ? '<button class="tip press" data-install><span>Instale antes de começar, para os dados ficarem na app</span><u>Como</u></button>' : '';
}

function goMonth(dir, v = 0) { // o conteúdo segue o dedo e chega com a velocidade dele
  if (dir > 0 && month >= lastMonth()) { track.go(0, { v }); return; }
  const x = track.x;
  month = shift(month, dir); render();
  track.set(x + dir * W); track.go(0, { v, damping: v ? .9 : 1 });
  scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
}
let x0 = 0;
drag($('#pager'), 'x', {
  start() { track.stop(); x0 = track.x; W = $('#pager').offsetWidth; },
  move(d) { let x = x0 + d; if (x < 0 && month >= lastMonth()) x = rubber(x, W); track.set(x); },
  end(d, v) { const p = track.x + project(v, .99) * 4; if (p > W / 2) goMonth(-1, v); else if (p < -W / 2) goMonth(1, v); else track.go(0, { v }); },
});
addEventListener('resize', () => { W = $('#pager').offsetWidth || innerWidth; });

function step(d) { if (tab === 'm') { W = $('#pager').offsetWidth; goMonth(d); } else { year += d; focusCat = null; render(); } }
function setTab(t) {
  if (t === tab) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (t === 'y') year = +month.slice(0, 4);
  tab = t; focusCat = null; shown = null; track.set(0); render(); scrollTo(0, 0);
  thumb.go(t === 'm' ? 0 : 1, { eps: .002, response: .32 });
  if (!reduced()) $('main').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
}
function showMonth(k) { month = k; if (tab !== 'm') setTab('m'); else { track.set(0); render(); } }

/* ---------- Folha ---------- */
let H = 600, onClose = null, back = null;
const sheet = new Spring(1, y => { $('#sheet').style.transform = `translate3d(0,${y}px,0)`; $('#scrim').style.opacity = Math.max(0, Math.min(1, 1 - y / H)) * .42; });
const lock = on => { $('#app').inert = on; $('nav').inert = on; };
function open(html, label, closed) {
  const s = $('#sheet'), was = !s.hidden && sheet.to === 0;
  if (!was) back = document.activeElement;
  onClose = closed || null;
  s.className = ''; s.innerHTML = '<div class="grab"></div>' + html; s.setAttribute('aria-label', label);
  s.hidden = $('#scrim').hidden = false; lock(true); hideToast();
  H = s.offsetHeight;
  if (!was) { if (!sheet.raf) sheet.set(H); sheet.go(0, { damping: .9, response: .36 }); }
  s.focus({ preventScroll: true });
}
function close(v = 0) {
  document.activeElement?.blur?.(); H = $('#sheet').offsetHeight; lock(false);
  sheet.go(H + 20, { v, response: .32, done() { $('#sheet').hidden = $('#scrim').hidden = true; $('#sheet').innerHTML = ''; } });
  const f = onClose; onClose = null; f?.(); if (back?.isConnected) back.focus({ preventScroll: true });
}
let y0 = 0;
drag($('#sheet'), 'y', {
  ok: e => !e.target.closest('.scroll,input') || (e.target.closest('.scroll') && !e.target.closest('input') && e.pointerType === 'mouse' && false),
  start() { sheet.stop(); y0 = sheet.x; H = $('#sheet').offsetHeight; },
  move(d) { const y = y0 + d; sheet.set(y < 0 ? rubber(y, H) : y); },
  end(d, v) { sheet.x + project(v, .99) * 4 > H / 2 ? close(v) : sheet.go(0, { v, damping: .85, response: .32 }); },
});
$('#scrim').addEventListener('click', () => close());
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#scanner').hidden) closeScan(); else if (!$('#sheet').hidden) close(); } });
// O teclado do iPhone empurra a folha em vez de a tapar
const vv = window.visualViewport;
const kb = () => $('#sheet').style.setProperty('--kb', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px');
vv?.addEventListener('resize', kb); vv?.addEventListener('scroll', kb);
$('#sheet').addEventListener('focusin', e => $('#sheet').classList.toggle('typing', e.target.matches('input[type=text]')));
$('#sheet').addEventListener('focusout', e => { if (e.target.matches('input[type=text]')) $('#sheet').classList.remove('typing'); });
$('#sheet').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
const bar = (t, end) => `<div class="bar"><button class="round press" data-close aria-label="Fechar">${ic('x')}</button><strong>${esc(t)}</strong>${end || '<span class="sp"></span>'}</div>`;

/* ---------- Despesa ---------- */
let D = null; // rascunho
const draftFrom = e => ({ ...e, raw: (Math.abs(e.cents) / 100).toFixed(2).replace('.', ','), neg: e.cents < 0, first: true, old: e.cat });
const newDraft = o => ({ id: null, raw: '', neg: false, date: month === today().slice(0, 7) ? today() : month + '-01', cat: null, name: '', ...o });
function rawCents(r) { const [a, b = ''] = r.split(','); return (+a || 0) * 100 + +(b + '00').slice(0, 2); }
function rawShow() { if (!D.raw) return '0\u00a0€'; const [a, b] = D.raw.split(','); return (D.neg ? '−' : '') + (+a || 0).toLocaleString('pt-PT') + (b === undefined ? '' : ',' + b) + '\u00a0€'; }
function openExpense(d) {
  D = d; const ed = !!d.id;
  open(`${bar(ed ? 'Despesa' : d.nif ? 'Novo comerciante' : 'Nova despesa', ed ? `<button class="round press del" data-del aria-label="Apagar despesa">${ic('trash')}</button>` : '')}
    <div class="amount num ${d.raw ? '' : 'zero'}" id="amt" aria-live="polite">${rawShow()}</div>
    ${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
    <div class="chips" id="chips">${chips()}</div>
    <div class="group"><label class="field"><span>Local</span><input type="text" id="f-name" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="${d.nif ? 'NIF ' + esc(d.nif) : 'Opcional'}" value="${esc(d.name)}"></label>
      <label class="field"><span>Data</span><input type="date" id="f-date" required value="${esc(d.date)}"></label>
      ${d.nif ? `<label class="field"><span>Usar sempre nesta loja</span><input type="checkbox" role="switch" class="sw" id="f-rule" ${ed ? '' : 'checked'}></label>` : ''}</div>
    ${d.nif && !ed ? '<div class="gap"></div>' : `<div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, ',', 0, 'del'].map(k => `<button data-key="${k}" ${k === 'del' ? 'aria-label="Apagar algarismo"' : ''}>${k === 'del' ? ic('del') : k}</button>`).join('')}</div>`}
    <button class="cta press" data-save>${ed ? 'Guardar' : 'Adicionar'}</button>`, ed ? 'Editar despesa' : 'Nova despesa');
  $('#chips [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
const chips = () => db.cats.map(c => `<button class="chip press" style="${col(c)}" aria-pressed="${c.id === D.cat}" data-chip="${esc(c.id)}">${ic(c.icon)}${esc(c.name)}</button>`).join('') + `<button class="chip press" data-chipnew>${ic('plus')}Nova</button>`;
function key(k) {
  if (k === 'del') D.raw = D.first ? '' : D.raw.slice(0, -1);
  else {
    if (D.first) { D.raw = ''; D.neg = false; }
    const [a, b] = D.raw.split(',');
    if (k === ',') { if (b === undefined) D.raw = (a || '0') + ','; }
    else if (b !== undefined ? b.length < 2 : a.length < 6) D.raw = (D.raw === '0' ? '' : D.raw) + k;
  }
  D.first = false;
  $('#amt').textContent = rawShow(); $('#amt').classList.toggle('zero', !D.raw);
}
addEventListener('keydown', e => { if ($('#sheet').hidden || !$('.keys') || e.target.matches('input')) return; const k = e.key === 'Backspace' ? 'del' : e.key === '.' ? ',' : e.key; if (/^(\d|,|del)$/.test(k)) { e.preventDefault(); key(k); } });
function stash() { D.name = $('#f-name').value.trim(); D.date = $('#f-date').value || today(); }
function saveExpense() {
  stash(); const cents = rawCents(D.raw) * (D.neg ? -1 : 1);
  if (!cents) { const a = $('#amt'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); return; }
  if (!D.cat || !db.cats.some(c => c.id === D.cat)) { $('#chips').classList.add('miss'); return; }
  if (D.nif && $('#f-rule')?.checked) db.shops[D.nif] = { name: D.name, cat: D.cat };
  const e = { id: D.id || uid(), cents, date: D.date, cat: D.cat, name: D.name, nif: D.nif || '', doc: D.doc || '', at: D.at || Date.now() };
  const i = db.exp.findIndex(x => x.id === e.id), isNew = i < 0;
  if (isNew) db.exp.push(e); else db.exp[i] = e;
  const ok = save(); close(); reveal(e); if (isNew && ok) added(e);
}
function reveal(e) { const k = e.date.slice(0, 7); if (tab === 'm' && k !== month) showMonth(k); else render(true); }
function added(e) { const c = cat(e.cat); toast({ icon: c.icon, c, title: `${esc(e.name || c.name)} · ${eur(e.cents)}`, sub: e.date.startsWith(today().slice(0, 7)) ? esc(c.name) : `${esc(c.name)}, ${mName(e.date.slice(0, 7))}`, act: 'Alterar', fn: () => { const x = db.exp.find(x => x.id === e.id); if (x) openExpense(draftFrom(x)); } }); }
function delExpense() {
  const e = db.exp.find(x => x.id === D.id); db.exp = db.exp.filter(x => x.id !== D.id); save(); close(); render(true);
  toast({ icon: 'trash', title: 'Despesa apagada', sub: eur(e.cents), act: 'Anular', fn: () => { db.exp.push(e); save(); render(true); } });
}

/* ---------- Categorias ---------- */
let C = null;
function openCat(id) {
  const c = cat(id), l = inM(month).filter(e => cat(e.cat).id === id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  open(`<div class="bar"><button class="round press" data-close aria-label="Fechar">${ic('x')}</button><strong>${esc(c.name)}</strong>${id ? `<button class="round press" data-editcat="${esc(id)}" aria-label="Editar categoria">${ic('pencil')}</button>` : '<span class="sp"></span>'}</div>
    <div class="amount num">${eur(sum(l))}</div><p class="note">${cap(mName(month))} de ${month.slice(0, 4)}</p>
    <div class="scroll">${l.length ? `<ul class="group">${l.map(e => expRow(e, true)).join('')}</ul>` : '<div class="empty-note">Sem despesas nesta categoria neste mês.</div>'}</div>
    ${id ? `<div class="gap"></div><button class="cta soft press" data-addin="${esc(id)}">${ic('plus')}Adicionar aqui</button>` : ''}`, c.name);
}
function openCatEdit(c, after) {
  const free = Object.keys(COLORS).find(k => !db.cats.some(x => x.color === k)) || 'blue';
  C = { id: null, name: '', icon: 'house', color: free, ...c, after };
  open(`${bar(C.id ? 'Editar categoria' : 'Nova categoria')}<div class="scroll"><div class="pv"><span class="tile" id="pv" style="${col(C)}">${ic(C.icon)}</span></div>
    <div class="group"><label class="field"><span>Nome</span><input type="text" id="c-name" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Por exemplo, Farmácia" value="${esc(C.name)}"></label></div><div class="gap"></div>
    <div class="pick col" role="group" aria-label="Cor">${Object.entries(COLORS).map(([k, v], i) => `<button style="--c:${v}" data-color="${k}" aria-label="Cor ${i + 1}" aria-pressed="${k === C.color}"></button>`).join('')}</div>
    <div class="pick" role="group" aria-label="Ícone" id="icons" style="${col(C)}">${CAT_ICONS.map((k, i) => `<button data-icon="${k}" aria-label="Ícone ${i + 1}" aria-pressed="${k === C.icon}">${ic(k)}</button>`).join('')}</div></div>
    <button class="cta press" data-savecat>${C.id ? 'Guardar' : 'Criar categoria'}</button>${C.id ? '<button class="cta red press" data-delcat>Apagar categoria</button>' : ''}`, C.id ? 'Editar categoria' : 'Nova categoria');
}
function saveCat() {
  const name = $('#c-name').value.trim(); if (!name) { $('#c-name').focus(); return; }
  if (db.cats.some(c => c.id !== C.id && c.name.toLowerCase() === name.toLowerCase())) { $('#c-name').value = ''; $('#c-name').placeholder = 'Esse nome já existe'; $('#c-name').focus(); return; }
  const c = { id: C.id || uid(), name, icon: C.icon, color: C.color }, i = db.cats.findIndex(x => x.id === c.id);
  if (i < 0) db.cats.push(c); else db.cats[i] = c;
  save(); render(); if (C.after) C.after(c.id); else close();
}
function delCat(btn) {
  const n = db.exp.filter(e => e.cat === C.id).length;
  if (n && !btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = `Apagar? ${nDesp(n)} ${n === 1 ? 'fica' : 'ficam'} sem categoria`; return; }
  db.cats = db.cats.filter(c => c.id !== C.id); for (const k in db.shops) if (db.shops[k].cat === C.id) delete db.shops[k];
  save(); close(); render();
}

/* ---------- Leitor de QR ---------- */
let stream = null, scanning = 0, busy = false, origin = [0, 0];
const iris = new Spring(0, p => { const s = $('#scanner'); s.style.clipPath = p >= .999 ? 'none' : `circle(${30 + p * Math.hypot(innerWidth, innerHeight)}px at ${origin[0]}px ${origin[1]}px)`; s.style.opacity = Math.min(1, p * 6); });
async function openScan() {
  hideToast(); const b = $('#scan').getBoundingClientRect(); origin = [b.x + b.width / 2, b.y + b.height / 2];
  $('#scanner').innerHTML = `<video playsinline muted autoplay></video><div id="ret"></div>
    <div class="sc-top"><button class="sc-btn press" data-scx aria-label="Fechar">${ic('x')}</button><span class="sc-row"><button class="sc-btn press" data-zoom hidden aria-label="Zoom">1×</button><button class="sc-btn press" data-torch hidden aria-pressed="false" aria-label="Lanterna">${ic('torch')}</button></span></div>
    <div class="sc-bot"><p id="hint" aria-live="polite">Aponte para o QR da fatura</p><div class="sc-row"><button class="sc-btn press" data-photo>${ic('image')}Usar foto</button><button class="sc-btn press" data-manual>${ic('plus')}À mão</button></div></div>`;
  $('#scanner').hidden = false; lock(true); busy = false; iris.go(1, { eps: .003, response: .42 }); $('[data-scx]').focus({ preventScroll: true });
  const run = ++scanning; Reader.load().catch(() => {});
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (run !== scanning) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; const v = $('#scanner video'); v.srcObject = s; await v.play().catch(() => {});
    const t = s.getVideoTracks()[0], caps = t.getCapabilities?.() || {};
    if (caps.torch) $('[data-torch]').hidden = false;
    if (caps.zoom?.max >= 2) $('[data-zoom]').hidden = false;
    loop(run, v);
  } catch (e) {
    if (run === scanning) hint(e?.name === 'NotAllowedError' && !window.DEMO ? 'Sem acesso à câmara. Autorize-a nas Definições do iPhone ou use uma foto.' : 'A câmara em direto não está disponível aqui. Toque em “Usar foto” e fotografe o QR.');
  }
}
const hint = t => { const h = $('#hint'); if (h && h.textContent !== t) h.textContent = t; };
function closeScan(done) {
  scanning++; stream?.getTracks().forEach(t => t.stop()); stream = null; lock(false);
  iris.go(0, { eps: .003, response: .34, done() { $('#scanner').hidden = true; $('#scanner').innerHTML = ''; } }); done?.();
}
const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
function grab(src, sw, sh, crop, max) {
  const w = crop ? Math.min(sw, sh) * crop : sw, h = crop ? w : sh, k = Math.min(1, max / Math.max(w, h));
  cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cx.drawImage(src, (sw - w) / 2, crop ? Math.max(0, sh * .46 - h / 2) : 0, w, h, 0, 0, cv.width, cv.height);
  return cx.getImageData(0, 0, cv.width, cv.height);
}
async function loop(run, v) {
  let read, n = 0; try { read = await Reader.load(); } catch { hint('O leitor não carregou. Verifique a ligação e tente de novo.'); return; }
  while (run === scanning) {
    if (v.videoWidth && !busy) {
      const got = await read(grab(v, v.videoWidth, v.videoHeight, n++ % 2 ? 0 : .85, 1400)).catch(() => []);
      if (run !== scanning) return; if (got.length) handle(got);
    }
    await new Promise(r => setTimeout(r, 60));
  }
}
async function fromPhoto(file) {
  hint('A ler a foto…');
  try {
    const read = await Reader.load(), im = new Image(), url = URL.createObjectURL(file); im.src = url; await im.decode();
    let got = [];
    for (const [c, m] of [[0, 1600], [0, 3000], [.6, 1600], [.35, 1200]]) { got = await read(grab(im, im.naturalWidth, im.naturalHeight, c, m)); if (got.length) break; }
    URL.revokeObjectURL(url);
    if (got.length) handle(got); else hint('Não encontrei um QR nesta foto. Aproxime-se e evite sombras.');
  } catch { hint('Não consegui abrir esta foto. Tente outra.'); }
}
function handle(texts) {
  if (busy) return;
  const f = texts.map(parseFatura).find(Boolean);
  if (!f) return hint('Este QR não é o da fatura. Procure o que está junto ao ATCUD.');
  if (f.void) return hint('Esta fatura está anulada.');
  if (!f.cents) return hint('Esta fatura tem total zero.');
  if (db.exp.some(e => e.doc === f.doc)) return hint('Esta fatura já está registada.');
  busy = true; const r = $('#ret'); r.classList.add('ok'); r.innerHTML = ic('check'); hint(eur(f.cents));
  if (!reduced()) r.animate([{ scale: 1 }, { scale: .86, offset: .4 }, { scale: 1 }], { duration: 320, easing: 'ease-out' });
  navigator.vibrate?.(12);
  setTimeout(() => closeScan(() => useFatura(f)), 520);
}
function useFatura(f) {
  const s = db.shops[f.nif] || (KNOWN[f.nif] && { name: KNOWN[f.nif][0], cat: KNOWN[f.nif][1] }), known = s && db.cats.some(c => c.id === s.cat);
  if (known && f.direct) {
    const e = { id: uid(), cents: f.cents, date: f.date, cat: s.cat, name: s.name, nif: f.nif, doc: f.doc, at: Date.now() };
    db.exp.push(e); const ok = save(); reveal(e); if (ok) added(e); return;
  }
  const g = known ? s.cat : db.cats.some(c => c.id === f.guess) ? f.guess : null;
  openExpense({ ...draftFrom({ cents: f.cents }), id: null, date: f.date, cat: g, name: s?.name || '', nif: f.nif, doc: f.doc,
    note: f.note || (g ? 'Confirme a categoria. Da próxima vez entra sozinha.' : 'Escolha a categoria. Da próxima vez entra sozinha.') });
}

/* ---------- Aviso ---------- */
let tt = 0, tFn = null;
const pop = new Spring(0, p => { const t = $('#toast'); t.style.visibility = p < .01 ? 'hidden' : 'visible'; t.style.opacity = Math.min(1, Math.max(0, p)); t.style.transform = `translateY(${(1 - p) * 40}px) scale(${.9 + p * .1})`; });
function toast({ icon, c, title, sub, act, fn }) {
  $('#toast').innerHTML = `<span class="tile ${c ? '' : 'ghost'}" style="${c ? col(c) : ''}">${ic(icon)}</span><span class="t">${title}<small>${sub || ''}</small></span>${act ? `<button class="press" data-act>${act}</button>` : ''}`;
  tFn = fn; pop.go(1, { eps: .002, response: .4 }); clearTimeout(tt); tt = setTimeout(hideToast, 6000);
}
function hideToast() { clearTimeout(tt); if (pop.to) pop.go(0, { eps: .002, response: .3 }); }

/* ---------- Opções ---------- */
function openMore() {
  const li = (d, i, t, s) => `<li><button class="row" ${d}><span class="tile ghost">${ic(i)}</span><span class="t"><b>${t}</b><small>${s}</small></span></button></li>`;
  open(`${bar('Opções')}<ul class="group">${li('data-export="json"', 'share', 'Guardar cópia de segurança', 'Para Ficheiros, iCloud ou email')}${li('data-export="csv"', 'chart', 'Exportar para Excel', 'Todas as despesas em CSV')}${li('data-import', 'down', 'Repor uma cópia', 'Junta-se ao que já tem')}</ul>
    <div class="gap"></div><p class="note">As despesas ficam só neste iPhone. Se apagar a app, perdem-se: guarde uma cópia de vez em quando.</p>`, 'Opções');
}
async function exportAs(kind) {
  const q = s => { s = String(s); if (/^[=+@\-]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const body = kind === 'json' ? JSON.stringify(db) : '\ufeffData;Categoria;Local;Valor;NIF\r\n' + [...db.exp].sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, q(cat(e.cat).name), q(e.name), (e.cents / 100).toFixed(2).replace('.', ','), e.nif || ''].join(';')).join('\r\n');
  const file = new File([body], `talao-${today()}.${kind}`, { type: kind === 'json' ? 'application/json' : 'text/csv' });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else if (window.DEMO) { await navigator.clipboard.writeText(body); close(); toast({ icon: 'check', title: 'Copiado', sub: 'Na app instalada abre a folha de partilha.' }); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
  } catch (e) { if (e?.name !== 'AbortError') { close(); toast({ icon: 'x', title: 'Não foi possível exportar', sub: 'Tente de novo.' }); } }
}
async function restore(file) {
  let d = null; try { d = clean(JSON.parse(await file.text())); } catch {}
  close(); if (!d) { toast({ icon: 'x', title: 'Ficheiro não reconhecido', sub: 'Escolha uma cópia .json do Talão.' }); return; }
  const ids = new Set(db.exp.map(e => e.id)), docs = new Set(db.exp.map(e => e.doc).filter(Boolean)), add = d.exp.filter(e => !ids.has(e.id) && !(e.doc && docs.has(e.doc)));
  for (const c of d.cats) if (!db.cats.some(x => x.id === c.id)) db.cats.push(c);
  db.exp.push(...add); db.shops = { ...d.shops, ...db.shops }; save(); render(true);
  toast({ icon: 'check', title: 'Cópia reposta', sub: `${nDesp(add.length)} adicionada${add.length === 1 ? '' : 's'}` });
}
function openInstall() {
  open(`${bar('Instalar no iPhone')}<div class="steps"><p>1. Abra esta página no <b>Safari</b>.</p><p>2. Toque em <b>Partilhar</b> (pode estar dentro de “…”).</p><p>3. Escolha <b>Adicionar ao ecrã principal</b> e confirme.</p><p>Abra depois a app pelo ícone. O que registar no Safari não passa para a app instalada.</p></div><button class="cta press" data-close>Entendi</button>`, 'Instalar');
}

/* ---------- Toques ---------- */
const on = {
  exp: v => openExpense(draftFrom(db.exp.find(e => e.id === v))), cat: openCat, newcat: () => openCatEdit(), month: showMonth,
  focus: v => { focusCat = focusCat === v ? null : v; render(true); },
  close: () => close(), key, save: saveExpense, del: delExpense,
  chip: v => { stash(); D.cat = v; $('#chips').classList.remove('miss'); document.querySelectorAll('[data-chip]').forEach(b => b.setAttribute('aria-pressed', b.dataset.chip === v)); },
  chipnew: () => { stash(); const d = D; openCatEdit({}, id => openExpense({ ...d, cat: id })); },
  editcat: v => openCatEdit(cat(v)), addin: v => openExpense(newDraft({ cat: v })), savecat: saveCat, delcat: (v, b) => delCat(b),
  color: v => { C.color = v; $('#pv').style.cssText = $('#icons').style.cssText = col(C); press('[data-color]', b => b.dataset.color === v); },
  icon: v => { C.icon = v; $('#pv').innerHTML = ic(v); press('[data-icon]', b => b.dataset.icon === v); },
  scx: () => closeScan(), manual: () => closeScan(() => openExpense(newDraft())), photo: () => $('#photo').click(),
  torch: async (v, b) => { const o = b.getAttribute('aria-pressed') !== 'true'; try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: o }] }); b.setAttribute('aria-pressed', o); } catch {} },
  zoom: async (v, b) => { const z = b.textContent === '1×' ? 2 : 1; try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ zoom: z }] }); b.textContent = z + '×'; } catch {} },
  act: () => { hideToast(); tFn?.(); }, export: exportAs, import: () => $('#restore').click(), install: openInstall,
  clear: () => { db = fresh(); save(); shown = null; render(); },
};
const press = (s, f) => document.querySelectorAll(s).forEach(b => b.setAttribute('aria-pressed', f(b)));
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) for (const k in b.dataset) if (on[k]) return on[k](b.dataset[k], b); });
for (const [id, i, f] of [['prev', 'left', () => step(-1)], ['next', 'right', () => step(1)], ['more', 'more', openMore], ['add', 'plus', () => openExpense(newDraft())], ['scan', 'scan', openScan]]) { $('#' + id).innerHTML = ic(i); $('#' + id).onclick = f; }
$('#tab-m').innerHTML = ic('cal') + 'Mês'; $('#tab-m').onclick = () => setTab('m');
$('#tab-y').innerHTML = ic('chart') + 'Ano'; $('#tab-y').onclick = () => setTab('y');
$('#photo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) fromPhoto(f); };
$('#restore').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('#scanner').hidden && stream) closeScan(); });

pop.set(0); render();
navigator.storage?.persist?.().catch(() => {});
if (!window.DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
