import * as api from './api.js';
import { rules, digits } from './validate.js';

const root = document.getElementById('root');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const icon = id => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* ---------- language ---------- */
let lang = 'ar';
try { if (localStorage.getItem('sdc-lang') === 'en') lang = 'en'; } catch {}
const t = (ar, en) => lang === 'ar' ? ar : en;
const L = o => esc(o[lang]);                       // a bilingual value from the data
const ltr = s => `<bdi dir="ltr">${esc(s)}</bdi>`; // numbers and codes keep their order in Arabic
const applyLang = () => {
  document.documentElement.lang = lang;
  document.documentElement.dir = t('rtl', 'ltr');
};

const parse = s => new Date(s + 'T12:00:00');
const fmt = (s, o) => new Intl.DateTimeFormat(t('ar-SA-u-ca-gregory-nu-latn', 'en-GB'), o).format(parse(s));
const date = s => fmt(s, { day: 'numeric', month: 'long', year: 'numeric' });
const longDate = s => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const clock = s => {
  const [h, m] = s.split(':');
  return `${h % 12 || 12}:${m} ${+h < 12 ? t('ص', 'am') : t('م', 'pm')}`;
};
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
const money = n => t(`${n.toFixed(2)} ر.س`, `SAR ${n.toFixed(2)}`);
const count = (n, one, two, few, many, en, ens) =>
  lang === 'en' ? `${n} ${n === 1 ? en : ens}` : n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
const nDays = n => count(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا', 'day', 'days');
const nVisits = n => count(n, 'زيارة واحدة', 'زيارتان', 'زيارات', 'زيارة', 'visit', 'visits');

const NAME = () => t('مجمع الأطباء المختصون الطبي', 'Specialist Doctors Medical Complex');
const clinicOf = id => api.clinics.find(c => c.id === id);
const doctorOf = id => api.doctors.find(d => d.id === id);
const doctorName = id => id ? L(doctorOf(id).name) : t('أول طبيب متاح', 'First available doctor');
const photo = d => `<img class="face" src="${d.photo ?? 'assets/logo-icon.png'}" alt=""${d.photo ? '' : ' data-logo'}>`;

/* ---------- sections ---------- */
const sections = {
  'book': () => t('حجز موعد', 'Book an appointment'),
  'doctors': () => t('الأطباء الذين زرتهم', 'Doctors you visited'),
  'lab-results': () => t('نتائج المختبر', 'Laboratory results'),
  'radiology': () => t('نتائج الأشعة', 'Radiology results'),
  'prescriptions': () => t('الوصفات الطبية', 'Medical prescriptions'),
  'insurance': () => t('التأمين الطبي', 'Medical insurance'),
  'sick-leave': () => t('الإجازات المرضية', 'Sick leave certificates'),
  'invoices': () => t('الفواتير', 'Invoices'),
};
const route = () => sections[location.hash.slice(1)] ? location.hash.slice(1) : 'home';

const tag = (kind, text) => `<span class="tag ${kind}">${text}</span>`;
const row = ({ title, sub, side = '', body, open }) =>
  `<details class="row"${open ? ' open' : ''}><summary><span class="what"><b>${title}</b><small>${sub}</small></span>${side}${icon('next')}</summary><div class="body">${body}</div></details>`;
const facts = pairs => `<dl>${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
// Printing is blocked when the app is shown inside another page.
const printBtn = () => window.self === window.top ? `<button class="btn line" data-act="print">${t('طباعة', 'Print')}</button>` : '';
const sample = () => api.isDemo ? `<p class="stamp">${t('نموذج للعرض، ليس مستندًا رسميًا', 'Sample for display, not an official document')}</p>` : '';

/* The date sits in the stethoscope loop from the complex's logo. */
const loop = s => `<div class="loop"><svg viewBox="0 0 120 140" aria-hidden="true"><path d="M52 113A52 52 0 1 1 68 113Q56 124 38 130M52 113Q64 124 82 130"/><circle cx="33" cy="131" r="5"/><path d="M97 125q-15-3-15 5t15 5"/></svg><span><b>${fmt(s, { day: 'numeric' }).replace(/\D/g, '')}</b>${fmt(s, { month: 'long' })}</span></div>`;

const apptLine = a => `${a.doctor ? doctorName(a.doctor) + '<br>' : ''}${L(clinicOf(a.clinic).name)}`;
const apptTag = a => a.status === 'confirmed' ? tag('ok', t('مؤكد', 'Confirmed')) : tag('wait', t('بانتظار تأكيد المجمع', 'Awaiting confirmation'));

let asking = null; // id of the appointment whose cancel question is open
const views = {
  async home() {
    const [me, appts, labs, rx, ins, leaves, bills, visits, rads] = await Promise.all([
      api.getPatient(), api.getAppointments(), api.getLabs(), api.getPrescriptions(), api.getInsurance(),
      api.getSickLeaves(), api.getInvoices(), api.getVisits(), api.getRadiology()]);
    const next = appts[0], fresh = labs.filter(l => l.isNew).length, due = bills.filter(b => !b.paid).reduce((s, b) => s + b.due, 0);
    const active = rx.filter(r => r.active).reduce((s, r) => s + r.items.length, 0);
    const latest = l => t('آخرها ', 'Latest: ') + date(l);
    const status = {
      'doctors': [doctorName(visits[0].doctor)],
      'lab-results': fresh ? [t('لديك نتيجة جديدة', 'You have a new result'), 1] : [latest(labs[0].date)],
      'radiology': [latest(rads[0].date)],
      'prescriptions': [count(active, 'دواء واحد حالي', 'دواءان حاليان', 'أدوية حالية', 'دواءً حاليًا', 'current medicine', 'current medicines')],
      'insurance': [t('سارٍ حتى ', 'Valid until ') + date(ins.until)],
      'sick-leave': [latest(leaves[0].issued)],
      'invoices': due ? [t('المستحق عليك ', 'You owe ') + money(due), 1] : [t('لا يوجد مبلغ مستحق', 'Nothing to pay')],
    };
    return `<section class="top"><div class="in">
      <div class="hello"><h1 tabindex="-1">${t('مرحبًا ', 'Hello, ')}${L(me.name)}</h1><p>${t('رقم ملفك الطبي ', 'Medical record number ')}${ltr(me.record)}</p>
        <a class="btn teal" href="#book">${icon('book')}${sections.book()}</a></div>
      <div class="next">${next ? `${loop(next.date)}<div><h2>${t('موعدك القادم', 'Your next appointment')}</h2><p class="when">${longDate(next.date)}<br>${clock(next.time)}</p><p>${apptLine(next)}</p><a class="link" href="#book">${appts.length > 1 ? t('كل المواعيد', 'All appointments') : t('تفاصيل الموعد', 'Appointment details')}</a></div>`
        : `<div><h2>${t('لا توجد مواعيد قادمة', 'No upcoming appointments')}</h2><p>${t('اختر العيادة والوقت المناسب لك.', 'Choose a clinic and a time that suits you.')}</p></div>`}</div>
    </div></section>
    <nav class="menu in" aria-label="${t('خدمات المريض', 'Patient services')}">${Object.keys(status).map(k =>
      `<a href="#${k}">${icon(k)}<span><b>${sections[k]()}</b><small${status[k][1] ? ' class="hot"' : ''}>${status[k][0]}</small></span>${icon('next')}</a>`).join('')}</nav>`;
  },

  async book() {
    const appts = await api.getAppointments();
    const mine = appts.length ? `<h2>${t('مواعيدك القادمة', 'Your upcoming appointments')}</h2><ul class="appts">${appts.map(a =>
      `<li>${loop(a.date)}<div><p class="when">${longDate(a.date)}، ${clock(a.time)}</p><p>${apptLine(a)}</p>${apptTag(a)}
       ${asking === a.id ? `<p class="ask">${t('هل تريد إلغاء هذا الموعد؟', 'Cancel this appointment?')} <button class="btn danger" data-act="cancel" data-v="${a.id}">${t('إلغاء الموعد', 'Cancel appointment')}</button> <button class="btn line" data-act="keep">${t('الاحتفاظ به', 'Keep it')}</button></p>`
        : `<p><button class="link" data-act="ask" data-v="${a.id}">${t('إلغاء الموعد', 'Cancel appointment')}</button></p>`}</div></li>`).join('').replaceAll('، ', t('، ', ', '))}</ul>` : '';
    return head('book') + (pick.done ? doneCard() : await bookForm()) + mine;
  },

  async doctors() {
    const visits = await api.getVisits();
    return head('doctors') + `<ul class="people">${visits.map(v => { const d = doctorOf(v.doctor); return `<li>${photo(d)}<div><h2>${L(d.name)}</h2><p>${L(clinicOf(d.clinic).name)}</p>
      <p class="mut">${nVisits(v.dates.length)}<br>${v.dates.map(date).join('<br>')}</p><button class="btn line" data-act="again" data-v="${d.id}">${t('احجز مع الطبيب', 'Book with this doctor')}</button></div></li>`; }).join('')}</ul>`;
  },

  async 'lab-results'() {
    const labs = await api.getLabs();
    return head('lab-results') + labs.map((l, n) => {
      const off = l.results.filter(r => state(r)).length;
      return row({ open: !n, title: L(l.name), sub: `${date(l.date)}<br>${doctorName(l.doctor)}`,
        side: off ? tag('wait', t(`${off} خارج المعدل`, `${off} out of range`)) : tag('ok', t('ضمن المعدل', 'All in range')),
        body: `<ul class="tests">${l.results.map(test).join('')}</ul><p class="mut">${t('النتيجة خارج المعدل لا تعني وجود مرض دائمًا. ناقشها مع طبيبك.', 'A result out of range does not always mean illness. Discuss it with your doctor.')}</p>${facts([[t('رقم التقرير', 'Report number'), ltr(l.id)]])}${sample()}${printBtn()}` });
    }).join('');
  },

  async radiology() {
    const list = await api.getRadiology();
    return head('radiology') + list.map((r, n) => row({ open: !n, title: L(r.name), sub: date(r.date),
      body: `<h3>${t('الخلاصة', 'Conclusion')}</h3><p class="big">${L(r.impression)}</p><h3>${t('ما ظهر في الأشعة', 'What the scan showed')}</h3><p>${L(r.findings)}</p>${facts([[t('الطبيب الطالب', 'Requested by'), doctorName(r.doctor)], [t('رقم التقرير', 'Report number'), ltr(r.id)]])}${sample()}${printBtn()}` })).join('');
  },

  async prescriptions() {
    const list = await api.getPrescriptions();
    return head('prescriptions') + list.map(r => row({ open: r.active, title: date(r.date), sub: doctorName(r.doctor),
      side: r.active ? tag('ok', t('حالية', 'Current')) : tag('', t('منتهية', 'Finished')),
      body: `<ul class="meds">${r.items.map(m => `<li><h3>${ltr(m.name)}</h3><p>${L(m.how)}</p><p class="mut">${L(m.length)}</p></li>`).join('')}</ul>${facts([[t('رقم الوصفة', 'Prescription number'), ltr(r.id)]])}${sample()}${printBtn()}` })).join('');
  },

  async insurance() {
    const [i, me] = await Promise.all([api.getInsurance(), api.getPatient()]);
    return head('insurance') + `<section class="policy"><div class="logo"><img src="${i.logo}" alt="${L(i.insurer)}"></div>${tag('ok', t('سارية', 'Active'))}
      <p class="holder">${L(me.name)}</p>${facts([[t('رقم العضوية', 'Member number'), ltr(i.member)], [t('رقم الوثيقة', 'Policy number'), ltr(i.policy)], [t('الفئة', 'Class'), ltr(i.class)], [t('سارية حتى', 'Valid until'), date(i.until)]])}
      <p class="share">${t(`تدفع ${i.copay}% من قيمة الزيارة، بحد أقصى ${money(i.copayMax)}`, `You pay ${i.copay}% of each visit, up to ${money(i.copayMax)}`)}</p>${sample()}</section>
      <h2>${t('طلبات الموافقة', 'Approval requests')}</h2><ul class="lines">${i.approvals.map(a => `<li><span class="what"><b>${L(a.name)}</b><small>${date(a.date)}</small></span>${a.status === 'approved' ? tag('ok', t('تمت الموافقة', 'Approved')) : tag('wait', t('قيد المراجعة', 'Under review'))}</li>`).join('')}</ul>
      <h2>${t('شركات التأمين التي نستقبلها', 'Insurers we accept')}</h2><ul class="logos">${api.insurers.map(c => `<li><img src="${c.logo}" alt=""><span>${L(c.name)}</span></li>`).join('')}</ul>`;
  },

  async 'sick-leave'() {
    const [list, me] = await Promise.all([api.getSickLeaves(), api.getPatient()]);
    return head('sick-leave') + list.map((s, n) => row({ open: !n, title: t('إجازة ', 'Leave of ') + nDays(s.days), sub: date(s.from),
      body: facts([[t('المريض', 'Patient'), L(me.name)], [t('من', 'From'), date(s.from)], [t('إلى', 'To'), date(addDays(s.from, s.days - 1))], [t('المدة', 'Length'), nDays(s.days)], [t('الطبيب', 'Doctor'), doctorName(s.doctor)], [t('تاريخ الإصدار', 'Issued on'), date(s.issued)], [t('رقم الشهادة', 'Certificate number'), ltr(s.id)]]) + sample() + printBtn() })).join('');
  },

  async invoices() {
    const list = await api.getInvoices(), due = list.filter(b => !b.paid).reduce((s, b) => s + b.due, 0);
    return head('invoices') + `<p class="owed">${due ? `${t('المبلغ المستحق عليك', 'You owe')} <b>${money(due)}</b> <small>${t('ادفعه لدى الاستقبال في زيارتك القادمة', 'Pay at reception on your next visit')}</small>` : t('لا يوجد مبلغ مستحق عليك', 'You have nothing to pay')}</p>` + list.map((b, n) =>
      row({ open: !n, title: L(clinicOf(b.clinic).name), sub: date(b.date), side: `<span class="amount">${money(b.due)}${b.paid ? tag('ok', t('مدفوعة', 'Paid')) : tag('wait', t('غير مدفوعة', 'Unpaid'))}</span>`,
        body: `<table><tbody>${b.items.map(i => `<tr><td>${L(i.name)}</td><td>${money(i.amount)}</td></tr>`).join('')}</tbody><tfoot><tr><td>${t('الإجمالي', 'Total')}</td><td>${money(b.total)}</td></tr><tr><td>${t('يغطيه التأمين', 'Covered by insurance')}</td><td>${money(b.insurer)}</td></tr><tr class="sum"><td>${b.paid ? t('دفعت', 'You paid') : t('المستحق عليك', 'You owe')}</td><td>${money(b.due)}</td></tr></tfoot></table>${facts([[t('رقم الفاتورة', 'Invoice number'), ltr(b.id)]])}${sample()}${printBtn()}` })).join('');
  },
};
const head = k => `<a class="back" href="#home">${icon('next')}${t('الرئيسية', 'Home')}</a><h1 tabindex="-1">${sections[k]()}</h1>`;

/* ---------- lab result with its normal range ---------- */
const state = r => r.lo != null && r.value < r.lo ? 'low' : r.hi != null && r.value > r.hi ? 'high' : '';
function test(r) {
  const lo = r.lo ?? 0, span = r.hi - lo, s = state(r);
  // The normal range fills the middle half of the bar. With no low limit it starts at the edge.
  const from = r.lo == null ? 0 : 25, width = r.lo == null ? 75 : 50;
  const at = Math.min(98, Math.max(2, from + (r.value - lo) / span * width));
  const range = r.lo == null ? t(`أقل من ${r.hi}`, `below ${r.hi}`) : `${ltr(`${r.lo} – ${r.hi}`)}`;
  return `<li class="${s}"><div><h3>${L(r.name)}</h3><p class="val">${ltr(r.value)} <small>${ltr(r.unit)}</small> ${s ? `<em>${s === 'low' ? t('منخفض', 'Low') : t('مرتفع', 'High')}</em>` : ''}</p></div>
    <div class="range"><div class="bar" dir="ltr"><i style="left:${from}%;width:${width}%"></i><u style="left:${at}%"></u></div><small>${t('المعدل الطبيعي', 'Normal range')} ${range}</small></div></li>`;
}

/* ---------- booking ---------- */
const blank = () => ({ clinic: '', doctor: undefined, date: '', time: '', reason: '', done: null });
let pick = blank();
const choice = (act, v, on, label) => `<button type="button" class="opt" data-act="${act}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
async function bookForm() {
  const docs = api.doctors.filter(d => d.clinic === pick.clinic);
  const slots = pick.clinic && pick.doctor !== undefined ? await api.getSlots(pick) : [];
  const day = slots.find(s => s.date === pick.date);
  return `<section class="steps">
    <h2 id="s-clinic">${t('العيادة أو القسم', 'Clinic or department')}</h2><div class="opts" role="group" aria-labelledby="s-clinic">${api.clinics.map(c => choice('clinic', c.id, pick.clinic === c.id, L(c.name))).join('')}</div>
    ${docs.length ? `<h2 id="s-doctor">${t('الطبيب', 'Doctor')}</h2><div class="opts wide" role="group" aria-labelledby="s-doctor">${docs.map(d => choice('doctor', d.id, pick.doctor === d.id, photo(d) + L(d.name))).join('')}${docs.length > 1 ? choice('doctor', '', pick.doctor === null, doctorName(null)) : ''}</div>` : ''}
    ${slots.length ? `<h2 id="s-day">${t('اليوم', 'Day')}</h2><div class="opts days" role="group" aria-labelledby="s-day">${slots.map(s => choice('day', s.date, pick.date === s.date, `<small>${fmt(s.date, { weekday: 'long' })}</small><b>${fmt(s.date, { day: 'numeric' }).replace(/\D/g, '')}</b><small>${fmt(s.date, { month: 'long' })}</small>`)).join('')}</div>` : ''}
    ${day ? `<h2 id="s-time">${t('الوقت', 'Time')}</h2><div class="opts times" role="group" aria-labelledby="s-time">${day.times.map(x => choice('time', x, pick.time === x, clock(x))).join('')}</div>` : ''}
    ${pick.time ? `<label for="reason">${t('سبب الزيارة (اختياري)', 'Reason for visit (optional)')}</label><textarea id="reason" rows="2" maxlength="300">${esc(pick.reason)}</textarea>
      <div class="confirm"><p><b>${longDate(pick.date)}${t('، ', ', ')}${clock(pick.time)}</b><br>${apptLine(pick)}</p><button type="button" class="btn" data-act="book">${t('اطلب الموعد', 'Request appointment')}</button></div>` : ''}
  </section>`;
}
const doneCard = () => `<section class="done" role="status"><h2>${t('تم إرسال طلب الموعد', 'Appointment requested')}</h2><p>${longDate(pick.done.date)}${t('، ', ', ')}${clock(pick.done.time)}<br>${apptLine(pick.done)}</p>${api.isDemo ? `<p class="mut">${t('هذه نسخة تجريبية، ولم يصل الطلب إلى المجمع.', 'This is a demo, so the complex has not received it.')}</p>` : ''}<button class="btn line" data-act="new">${t('احجز موعدًا آخر', 'Book another appointment')}</button></section>`;

/* ---------- sign in ---------- */
let login = { type: 'mobile', value: '', sentTo: '', error: '' };
const ways = {
  mobile: () => ({ tab: t('رقم الجوال', 'Mobile'), label: t('رقم الجوال', 'Mobile number'), hint: '05xxxxxxxx', bad: t('اكتب رقم جوال سعودي من 10 أرقام يبدأ بـ 05.', 'Enter a 10-digit Saudi mobile number starting with 05.') }),
  record: () => ({ tab: t('رقم الملف', 'Record no.'), label: t('رقم الملف الطبي', 'Medical record number'), hint: '', bad: t('اكتب رقم الملف بالأرقام فقط، من 4 إلى 10 أرقام.', 'Enter the record number in digits only, 4 to 10 digits.') }),
  national: () => ({ tab: t('رقم الهوية', 'National ID'), label: t('رقم الهوية الوطنية أو الإقامة', 'National ID or Iqama number'), hint: '', bad: t('رقم الهوية غير صحيح. يتكون من 10 أرقام ويبدأ بـ 1 أو 2. راجع الأرقام.', 'This ID number is not valid. It has 10 digits and starts with 1 or 2. Check the digits.') }),
};
function loginView() {
  const w = ways[login.type]();
  const err = `<p class="err" id="err" role="alert">${login.error}</p>`;
  const id = login.sentTo ? `<form id="code-form" novalidate><h1 tabindex="-1">${t('أدخل رمز التحقق', 'Enter the code')}</h1>
      <p>${t('أرسلنا رمزًا من 4 أرقام إلى جوالك المنتهي بـ ', 'We sent a 4-digit code to your mobile ending in ')}${ltr(login.sentTo)}</p>
      <label for="code">${t('رمز التحقق', 'Verification code')}</label><input id="code" class="code" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="4" aria-describedby="err">${err}
      <button class="btn">${t('تسجيل الدخول', 'Sign in')}</button><button type="button" class="link" data-act="restart">${t('استخدم رقمًا آخر', 'Use a different number')}</button>
      ${api.isDemo ? `<p class="hint">${t('لم تُرسل رسالة فعلية. رمز النسخة التجريبية: ', 'No message was really sent. The demo code is ')}<b>${ltr(api.demo.code)}</b></p>` : ''}</form>`
    : `<form id="id-form" novalidate><h1 tabindex="-1">${t('تسجيل الدخول', 'Sign in')}</h1><p>${t('اختر الرقم الذي تريد الدخول به.', 'Choose which number to sign in with.')}</p>
      <div class="ways" role="group" aria-label="${t('طريقة الدخول', 'Sign-in method')}">${Object.keys(ways).map(k => choice('way', k, login.type === k, ways[k]().tab)).join('')}</div>
      <label for="who">${w.label}</label><input id="who" dir="ltr" inputmode="${login.type === 'mobile' ? 'tel' : 'numeric'}" autocomplete="${login.type === 'mobile' ? 'tel' : 'off'}" maxlength="20" placeholder="${w.hint}" value="${esc(login.value)}" aria-describedby="err">${err}
      <button class="btn">${t('أرسل رمز التحقق', 'Send code')}</button>
      ${api.isDemo ? `<p class="hint">${t('نسخة تجريبية: لا تكتب رقمك الحقيقي.', 'Demo version: do not enter your real number.')} <button type="button" class="link" data-act="fill">${t('استخدم رقم المريض التجريبي', 'Use the sample patient')}</button></p>` : ''}</form>`;
  return `<main class="login"><div class="brand"><img src="assets/logo-icon-light.png" alt=""><p>${NAME()}</p></div><div class="panel"><button class="lang" data-act="lang" lang="${t('en', 'ar')}">${t('English', 'العربية')}</button>${id}<p class="help">${t('تحتاج مساعدة؟ اتصل بنا ', 'Need help? Call us on ')}<a href="tel:+966177227911">${ltr('017 722 7911')}</a></p></div></main>`;
}

/* ---------- frame ---------- */
const frame = (k, inner) => `${api.isDemo ? `<p class="demo">${t('نسخة تجريبية ببيانات غير حقيقية', 'Demo with made-up data')}</p>` : ''}
  <header><a class="logo" href="#home"><img src="assets/logo-icon-light.png" alt=""><span>${NAME()}</span></a><button class="lang" data-act="lang" lang="${t('en', 'ar')}">${t('English', 'العربية')}</button><button class="lang" data-act="out">${icon('out')}<span>${t('خروج', 'Sign out')}</span></button></header>
  <div class="shell ${k === 'home' ? 'is-home' : ''}">${k === 'home' ? '' : `<nav class="side" aria-label="${t('الأقسام', 'Sections')}"><a href="#home">${icon('home')}${t('الرئيسية', 'Home')}</a>${Object.keys(sections).map(s => `<a href="#${s}"${s === k ? ' aria-current="page"' : ''}>${icon(s)}${sections[s]()}</a>`).join('')}</nav>`}<main class="${k === 'home' ? '' : 'page'}">${inner}</main></div>`;

let turn = 0;
async function render({ focus, moved } = {}) {
  const mine = ++turn;
  applyLang();
  const k = route();
  let html;
  if (!api.signedIn()) html = loginView();
  else {
    try { html = frame(k, await views[k]()); }
    catch (e) {
      console.error(e);
      html = frame(k, `<div class="page"><h1 tabindex="-1">${t('تعذر تحميل الصفحة', 'This page did not load')}</h1><p>${t('تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.', 'Check your internet connection, then try again.')}</p><button class="btn" data-act="retry">${t('حاول مرة أخرى', 'Try again')}</button></div>`);
    }
  }
  if (mine !== turn) return; // a newer screen was asked for while this one loaded
  const days = root.querySelector('.days')?.scrollLeft;
  root.innerHTML = html;
  if (days && root.querySelector('.days')) root.querySelector('.days').scrollLeft = days;
  document.title = (api.signedIn() && k !== 'home' ? sections[k]() + ' | ' : '') + NAME();
  if (moved) scrollTo(0, 0);
  root.querySelector(focus ?? (moved ? 'h1' : null) ?? '#none')?.focus({ preventScroll: !focus });
}

const actions = {
  lang() { lang = t('en', 'ar'); login.error = ''; try { localStorage.setItem('sdc-lang', lang); } catch {} return '[data-act=lang]'; },
  way(v) { login = { ...login, type: v, value: '', error: '' }; return '#who'; },
  fill() { login.value = api.demo[login.type]; login.error = ''; return '#id-form .btn'; },
  restart() { login = { ...login, sentTo: '', error: '' }; return '#who'; },
  async out() { await api.signOut(); login = { type: 'mobile', value: '', sentTo: '', error: '' }; pick = blank(); history.replaceState(null, '', '#home'); return 'h1'; },
  clinic(v) { const has = api.doctors.filter(d => d.clinic === v); pick = { ...blank(), clinic: v, reason: pick.reason, doctor: has.length === 1 ? has[0].id : has.length ? undefined : null }; },
  doctor(v) { pick = { ...pick, doctor: v || null, date: '', time: '' }; },
  day(v) { pick = { ...pick, date: v, time: '' }; },
  time(v) { pick.time = v; },
  async book() { const done = await api.book(pick); pick = { ...blank(), done }; scrollTo(0, 0); },
  new() { pick = blank(); },
  again(v) { pick = { ...blank(), clinic: doctorOf(v).clinic, doctor: v }; location.hash = 'book'; return false; },
  ask(v) { asking = v; return '[data-act=keep]'; },
  keep() { asking = null; },
  async cancel(v) { await api.cancel(v); asking = null; return 'h1'; },
  print() { window.print(); return false; },
  retry() {},
};
root.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, v } = b.dataset;
  const focus = await actions[act](v);
  if (focus === false) return;
  render({ focus: focus ?? (v != null ? `[data-act="${act}"][data-v="${v}"]` : undefined) });
});
root.addEventListener('input', e => {
  if (e.target.id === 'reason') pick.reason = e.target.value;
  if (e.target.id === 'who') login.value = e.target.value;
});
root.addEventListener('submit', async e => {
  e.preventDefault();
  login.error = '';
  if (e.target.id === 'id-form') {
    const value = rules[login.type](login.value);
    if (!value) login.error = ways[login.type]().bad;
    else {
      try { login.sentTo = (await api.requestCode({ type: login.type, value })).sentTo; }
      catch { login.error = t('هذه نسخة تجريبية تعمل برقم المريض التجريبي فقط.', 'This demo only works with the sample patient’s number.'); }
    }
    return render({ focus: login.sentTo ? '#code' : '#who' });
  }
  try { await api.verifyCode(digits(document.getElementById('code').value)); }
  catch { login.error = t('الرمز غير صحيح. راجع الأرقام وحاول مرة أخرى.', 'That code is not right. Check the digits and try again.'); return render({ focus: '#code' }); }
  login = { type: 'mobile', value: '', sentTo: '', error: '' };
  render({ moved: true });
});
addEventListener('hashchange', () => { asking = null; if (pick.done) pick = blank(); render({ moved: true }); });
render();
