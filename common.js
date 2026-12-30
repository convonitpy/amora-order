/* Live pages: shared settings and helpers.
   ANON is Supabase's public "anon" key. It is meant to be in web pages: the database's row level
   security only lets it read the menu and shop names. The secret service key is never here. */
const SB = 'https://jmtnwuhqsciognwqupdy.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImptdG53dWhxc2Npb2dud3F1cGR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwODQxODksImV4cCI6MjEwMjY2MDE4OX0.c2f_o4oez1W4rMl-QZlHoqsYHl5_oyt6C7eyMWfXH68';
const API = SB + '/functions/v1/orders-api';
const SHOP = 'amora';
const LOGIN_DOMAIN = 'staff.zenhub.co.in';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs = n => { n = Number(n) || 0; const f = Number.isInteger(n) ? 0 : 2; return '₹' + n.toLocaleString('en-IN', {minimumFractionDigits: f, maximumFractionDigits: 2}); };
const dt = t => new Date(t).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'});
const dd = t => new Date(t).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
function toast(m){ const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3200); }

async function rest(path, opts = {}) {
  const r = await fetch(SB + '/rest/v1/' + path, {...opts, headers: {apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json', ...(opts.headers || {})}});
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'Request failed');
  return r.status === 204 ? null : r.json();
}
async function api(route, body, method = 'POST', token) {
  const r = await fetch(API + '/' + route, {method, headers: {apikey: ANON, 'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({error: 'Network problem, please try again'}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong');
  return j;
}

/* Platform products and services. Waiting times are editable here.
   Everything is made to order: bought from suppliers only after the customer confirms. */
const ZH_ITEMS = [
  {id:'files', name:'Files and folders', what:'Custom printed files, folders and certificate holders for departments, events and offices.', days:7, min:'50 pieces', cta:'Ask for a quote'},
  {id:'gifts', name:'Custom printing: T-shirts, bags, mugs, gifts', what:'Your logo or event design on T-shirts, bags, mugs, bottles, files, diaries and more. Upload your design, see a mockup, and approve the final proof before we print. 50% advance, 50% on delivery.', days:7, min:'50 pieces', cta:'Design and see a mockup', go:'#print'},
  {id:'corporate', name:'Branded corporate gifts', what:'Welcome kits, event kits and gift boxes with your company or department branding. Mockup and proof before printing.', days:10, min:'50 pieces', cta:'Design and see a mockup', go:'#print'},
  {id:'laptop', name:'Laptops for students and offices', what:'Tell us the work and budget. We suggest the right model and get it at a good price.', days:5, min:'', cta:'Ask for a quote'},
  {id:'stationery', name:'Wholesale stationery (bulk)', what:'Pens, notebooks, paper and office supplies at bulk rates for departments and hostels.', days:3, min:'₹5,000 order', cta:'Ask for a quote'},
  {id:'pc', name:'Custom PC build', what:'PCs and workstations built for your project: CAD, AI/ML, video editing, labs or office. Tell us the software and budget.', days:7, min:'', cta:'Ask for a quote'},
  {id:'fees', name:'Fee collection and payment tracking', what:'Custom software for hostel and department fees: track who has paid, collect online, and send automatic reminders to students.', days:3, min:'', cta:'Book a demo'},
  {id:'ai', name:'Agentic AI automation', what:'AI agents that handle routine work for your office: answering queries, filling records, follow-ups and reports.', days:3, min:'', cta:'Book a demo'},
  {id:'check', hide:true, name:'Free software check for your office', what:'', days:2, min:'', cta:'Book a free check'},
  {id:'events', name:'Event management software', what:'Registrations, passes, payments and attendance for college events and conferences.', days:2, min:'', cta:'Book a demo'}];
const PERK = {off:100, above:999, days:30};
const TYPES = [['regular','Regular order'],['group','Order Together'],['birthday','Birthday Bash'],['bulk','Bulk or event order']];
const TYPE = Object.fromEntries(TYPES);
/* A cake has no menu price: the customer describes it, the shop sends the price, the customer pays or cancels.
   Such an order has needed_at (when the cake is needed) and price_wait until the price is sent. */
const isCake = o => !!o.needed_at, waitPrice = o => !!o.price_wait && o.status === 'sent_to_shop';
const typeText = o => isCake(o) && o.order_type === 'birthday' ? 'Cake order' : TYPE[o.order_type] || '';
const itemText = (o, i) => isCake(o) && / · /.test(i.variant || '') ? `<b>${esc(i.name)}</b><br><span class="note">${esc(i.variant).replace(' · Write: ', '<br>Words on it: ')}</span>` : `${i.qty} × ${esc(i.name)} ${esc(i.variant || '')}`;
const leftText = t => { const m = Math.max(0, Math.round((new Date(t) - Date.now()) / 60000)); return m > 120 ? Math.floor(m / 60) + ' hours' : m + ' minutes'; };
/* payments and refunds, shared by the shop screen and the admin */
const PAYL = {due: 'Waiting for payment', claimed: 'Check payment', received: 'Paid', refund_due: 'Refund pending', refunded: 'Refunded'};
const payAmt = o => Number(o.items_total) + Number(o.delivery_charge || 0);
const payRow = o => o.pay_first && PAYL[o.pay_status] && !(o.pay_status === 'due' && o.status !== 'accepted');
const istDay = d => new Date(new Date(d).getTime() + 330 * 60000).toISOString().slice(0, 10);
function payStats(list){
  const sum = f => list.filter(f).reduce((a, o) => a + payAmt(o), 0), today = istDay(Date.now());
  return `<div class="kpis" style="margin-bottom:12px"><div><b>${rs(sum(o => o.pay_received_at && istDay(o.pay_received_at) === today))}</b><span>Received today</span></div>
    <div><b>${rs(sum(o => o.pay_received_at && istDay(o.pay_received_at).slice(0, 7) === today.slice(0, 7)))}</b><span>Received this month</span></div>
    <div><b>${rs(sum(o => o.pay_status === 'refund_due'))}</b><span>Refunds to send</span></div>
    <div><b>${rs(sum(o => o.pay_status === 'refunded'))}</b><span>Refunded</span></div></div>`;
}
const payTable = (list, more = () => '') => list.length ? `<table class="stack"><thead><tr><th>Order</th><th>Date</th><th>Amount</th><th>Payment ref</th><th>Status</th></tr></thead><tbody>${list.map(o => `<tr><td><b>${esc(o.order_no)}</b>${more(o)}</td><td>${dt(o.pay_received_at || o.created_at)}</td><td>${rs(payAmt(o))}</td><td>${esc(o.pay_ref || '–')}</td><td><span class="pill ${o.pay_status === 'received' || o.pay_status === 'refunded' ? 'ok' : o.pay_status === 'refund_due' ? 'bad' : ''}">${PAYL[o.pay_status]}</span>${o.refunded_at ? `<br><span class="note">${dt(o.refunded_at)}${o.refund_ref ? ' · ref ' + esc(o.refund_ref) : ''}</span>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="note">No UPI payments yet.</p>';

const LABEL = {sent_to_shop:'Waiting for Amora', accepted:'Accepted', ready:'Ready', delivered:'Delivered', rejected:'Rejected by Amora', expired:'No reply in time', cancelled_by_customer:'Cancelled by you', cancelled_by_shop:'Cancelled by Amora'};
/* Shop hours (India time). No hours set = always open. */
const IST = 330 * 60000, hm = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const hourText = t => { const m = hm(t), h = Math.floor(m / 60); return `${h % 12 || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const dayText = (days = 0) => new Date(Date.now() + IST + days * 864e5).toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'});
const nowMin = () => { const d = new Date(Date.now() + IST); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
function openAt(s, m){ if (!s || !s.opens_at || !s.closes_at) return true; const o = hm(s.opens_at), c = hm(s.closes_at); return o < c ? m >= o && m < c : m >= o || m < c; }
function opensText(s){ return `${dayText(nowMin() < hm(s.opens_at) ? 0 : 1)}, ${hourText(s.opens_at)}`; }
/* Delivery choices: as soon as possible, or a standard daily time (set by the shop, ordered at least an hour before).
   Times carry the date, so an order placed at night can't be read as the wrong day. */
const SLOT_CUTOFF = 60;
function slots(s){
  const n = nowMin(), T = (s.delivery_slots || []).filter(x => openAt(s, hm(x.from))), txt = (x, d) => `Standard: ${dayText(d)}, ${hourText(x.from)} – ${hourText(x.to)}`;
  return [openAt(s, n) ? 'As soon as possible' : `As soon as Amora opens (${opensText(s)})`, ...T.filter(x => hm(x.from) - SLOT_CUTOFF >= n).map(x => txt(x, 0)), ...T.map(x => txt(x, 1))];
}
/* where an order can be left: a security desk, or a shop counter where there is no security */
const dropDesk = spot => /security/i.test(spot || '') ? 'security desk' : /shop counter/i.test(spot || '') ? 'shop counter' : '';
const isDoor = spot => /door delivery/i.test(spot || '');
const spotName = spot => String(spot || '').replace(/\s*\((security desk|shop counter)\)/i, ', $1');
function spotGroups(list){ const g = [['Hostels', /hostel/i], ['Departments and blocks', /block|library/i], ['Other places', /./]], used = new Set(); return g.map(([k, r]) => [k, list.filter(s => !used.has(s) && r.test(s) && used.add(s))]).filter(x => x[1].length); }

/* Custom printing (made to order, minimum 50 pieces). Method per product: UV DTF for hard, smooth surfaces (mugs, files, laptops, ID cards);
   laser engraving for metal and leather (steel bottles, metal pens, leather diaries; one tone); DTF for fabric. Confirm with the supplier. */
const PRINT_MOQ = 50;
const PRINT = [
  {id:'tshirt', name:'T-shirt', method:'DTF print', days:7, colours:['#ffffff','#111111','#1f3b73','#b91c1c','#15803d']},
  {id:'bag', name:'Cloth or tote bag', method:'DTF print', days:7, colours:['#efe6d2','#111111','#1f3b73','#ffffff']},
  {id:'mug', name:'Mug', method:'UV DTF', days:5, colours:['#ffffff','#111111']},
  {id:'bottle', name:'Steel bottle', method:'Laser engraving', days:5, colours:['#d1d5db','#111111','#1f3b73','#ffffff']},
  {id:'files', name:'File / folder', method:'UV DTF', days:5, colours:['#1f3b73','#111111','#b91c1c','#15803d','#d1d5db']},
  {id:'diary', name:'Leather diary / notebook', method:'Laser engraving', days:7, colours:['#111111','#7c2d12','#1f3b73']},
  {id:'pen', name:'Metal pen', method:'Laser engraving', days:5, colours:['#111111','#1f3b73','#ffffff']},
  {id:'laptop', name:'Laptop / gadget', method:'UV DTF', days:3, colours:['#9ca3af','#111111']},
  {id:'badge', name:'Event ID card / badge', method:'UV DTF', days:3, colours:['#ffffff','#1f3b73']},
  {id:'giftbox', name:'Corporate gift box', method:'UV DTF or laser engraving, by item', days:10, colours:['#111111','#ffffff','#7c2d12']}];

/* ---------- phone alerts (web push) ---------- */
const PUSH = SB + '/functions/v1/push-alerts';
const pushCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function pushSub(){
  await navigator.serviceWorker.register('/sw.js'); const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription(); if (old) return old;
  const r = await fetch(PUSH + '/key'), {key} = await r.json(); if (!r.ok || !key) throw new Error("Couldn't turn on alerts. Please try again.");
  return reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))});
}
/* must be called from a tap the first time, because the browser asks for permission */
async function pushOn(body, token){
  if (!pushCan()) throw new Error("This browser can't show alerts");
  if (await Notification.requestPermission() !== 'granted') throw new Error('Alerts are blocked. Allow notifications for this site in your browser settings.');
  const s = await pushSub().catch(() => { throw new Error("Couldn't turn on alerts. Please try again."); });
  const r = await fetch(PUSH + '/sub', {method: 'POST', headers: {'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})}, body: JSON.stringify({...body, sub: s.toJSON()})});
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Couldn't turn on alerts");
}
async function pushOff(kind){ try { const s = await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription(); if (s) await fetch(PUSH + '/unsub', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({endpoint: s.endpoint, kind})}); } catch {} }
