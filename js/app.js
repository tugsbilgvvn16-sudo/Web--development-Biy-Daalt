'use strict';

/* ================================================================
   ЭНД САЛБАРЫН МЭДЭЭЛЛЭЭ ӨӨРИЙНХӨӨР СОЛИНО (3-4 салбар)
   map талбарт Google Maps дээр хайх хаяг эсвэл "47.9186,106.9177" гэж координат бичиж болно
   ================================================================ */
const BRANCHES = [
  { name: 'Төв салбар',     address: 'Сүхбаатар дүүрэг, 1-р хороо', phone: '7011-0001', hours: 'Даваа–Баасан 08:00–18:00', map: 'Сүхбаатарын талбай, Улаанбаатар' },
  { name: 'Баруун салбар',  address: 'Баянзүрх дүүрэг, 3-р хороо',  phone: '7011-0002', hours: 'Даваа–Баасан 08:00–18:00', map: 'Баянзүрх дүүрэг, Улаанбаатар' },
  { name: 'Зүүн салбар',    address: 'Хан-Уул дүүрэг, 5-р хороо',   phone: '7011-0003', hours: 'Даваа–Бямба 09:00–17:00',  map: 'Хан-Уул дүүрэг, Улаанбаатар' },
  { name: 'Хойд салбар',    address: 'Сонгинохайрхан дүүрэг, 2-р хороо', phone: '7011-0004', hours: 'Даваа–Баасан 09:00–17:00', map: 'Сонгинохайрхан дүүрэг, Улаанбаатар' }
];
/* ================================================================ */

const $ = (s) => document.querySelector(s);
const el = (tag, cls = '') => Object.assign(document.createElement(tag), { className: cls });
const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const state = { type: null, doctor: null, date: null, time: null };
let DATA = { types: [], doctors: [] };

/* ---------- Хуудас солих (hash router) ---------- */
function show(view) {
  document.querySelectorAll('.view').forEach((s) => (s.hidden = s.id !== view));
  if (view) $('#' + view)?.scrollIntoView({ behavior: 'smooth' });
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

/* ---------- Салбарууд ---------- */
function renderBranches() {
  $('#branchList').replaceChildren(...BRANCHES.map((b) => {
    const a = el('a', 'card');
    a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.map);
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML = `<strong>📍 ${b.name}</strong><span>${b.address}</span><span>📞 ${b.phone}</span><span>🕘 ${b.hours}</span><small>Google Maps дээр харах</small>`;
    return a;
  }));
}

/* ---------- Алхам 1: эмчийн төрөл ---------- */
async function loadData() {
  try {
    DATA = await (await fetch('data/doctors.json')).json();
    $('#typeList').replaceChildren(...DATA.types.map((t) => {
      const b = el('button', 'card');
      b.type = 'button';
      b.innerHTML = `<span class="ico">${t.icon}</span><strong>${t.name}</strong><small>${t.desc}</small>`;
      b.onclick = () => pickType(t);
      return b;
    }));
  } catch (e) {
    $('#typeList').textContent = 'Өгөгдөл ачаалагдсангүй. "php -S localhost:8000" гэж ажиллуулаад localhost:8000 дээр нээнэ үү.';
  }
}

function resetFrom(n) { // 2 -> бүгдийг нуух, 3 -> 3-р алхам ба форм
  ['step2', 'step3', 'bookForm'].slice(n - 2).forEach((id) => ($('#' + id).hidden = true));
  $('#msg').textContent = '';
}

/* ---------- Алхам 2: эмч ---------- */
function pickType(t) {
  state.type = t;
  resetFrom(2);
  const list = DATA.doctors.filter((d) => d.type === t.id);
  $('#doctorList').replaceChildren(...list.map((d) => {
    const b = el('button', 'card');
    b.type = 'button';
    b.innerHTML = `<span class="ico">👨‍⚕️</span><strong>${d.name}</strong><small>${d.title}, ${d.room} тоот</small>`;
    b.onclick = () => pickDoctor(d);
    return b;
  }));
  $('#step2').hidden = false;
}

/* ---------- Алхам 3: календарь (өдөр + цаг) ---------- */
const chip = (text) => Object.assign(el('button', 'chip'), { type: 'button', textContent: text });
function markOn(btn, sel) {
  document.querySelectorAll(sel + ' .chip').forEach((c) => c.classList.remove('on'));
  btn.classList.add('on');
}

function pickDoctor(d) {
  state.doctor = d;
  resetFrom(3);
  const names = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'];
  const days = [];
  const cur = new Date();
  while (days.length < 7) {            // ойрын 7 ажлын өдөр
    if (![0, 6].includes(cur.getDay())) days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  $('#dayList').replaceChildren(...days.map((x) => {
    const b = chip(`${names[x.getDay()]} ${x.getMonth() + 1}/${x.getDate()}`);
    b.onclick = () => { markOn(b, '#dayList'); pickDate(fmt(x)); };
    return b;
  }));
  $('#slotList').replaceChildren();
  $('#step3').hidden = false;
}

async function pickDate(date) {
  state.date = date;
  state.time = null;
  $('#bookForm').hidden = true;
  let taken = [];
  try { // PHP-ээс захиалагдсан цагуудыг авна (Fetch + JSON)
    taken = (await (await fetch(`php/book.php?doctor=${state.doctor.id}&date=${date}`)).json()).taken;
  } catch (e) { /* PHP ажиллахгүй бол бүх цагийг чөлөөтэй гэж үзнэ */ }

  const now = new Date();
  const isToday = fmt(now) === date;
  const slots = [];
  for (let h = state.doctor.start; h < state.doctor.end; h++) if (h !== 13) slots.push(`${pad(h)}:00`); // 13:00 цайны цаг

  $('#slotList').replaceChildren(...slots.map((t) => {
    const b = chip(t);
    b.disabled = taken.includes(t) || (isToday && +t.slice(0, 2) <= now.getHours());
    b.onclick = () => { markOn(b, '#slotList'); pickTime(t); };
    return b;
  }));
}

/* ---------- Бүртгэлийн форм ---------- */
function pickTime(t) {
  state.time = t;
  $('#summary').textContent = `${state.type.name} · ${state.doctor.name} · ${state.date} · ${t}`;
  $('#bookForm').hidden = false;
  $('#bookForm').scrollIntoView({ behavior: 'smooth' });
}

$('#bookForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  fd.append('doctor', state.doctor.id);
  fd.append('date', state.date);
  fd.append('time', state.time);
  const msg = $('#msg');
  try {
    const j = await (await fetch('php/book.php', { method: 'POST', body: fd })).json();
    msg.textContent = (j.ok ? '✅ ' : '⚠️ ') + j.message;
    if (j.ok) e.target.reset();
    pickDate(state.date); // цагийн жагсаалтыг шинэчилнэ
  } catch (err) {
    msg.textContent = '⚠️ Сервертэй холбогдож чадсангүй. PHP сервер ажиллаж байгаа эсэхийг шалгана уу.';
  }
});

/* ---------- Шинжилгээний хариу (жишээ) ---------- */
$('#resultForm').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#resultMsg').textContent = 'Хариу олдсонгүй. (Энд дараа нь бодит өгөгдлийн сантай холбоно.)';
});

/* ---------- Эхлүүлэх ---------- */
renderBranches();
loadData();
show(location.hash.slice(1));
