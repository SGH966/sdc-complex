// The only file that reads or writes patient information.
// Today every function answers from the sample data in data.js, inside the browser.
// To go live, replace each function body with a call to the complex's server and keep the
// names and return shapes; the screens in app.js do not change.
//
// What the server must do itself, because a browser cannot be trusted with it:
//  - send the one-time code to the mobile number on file, expire it, and limit attempts
//  - answer requestCode the same way whether or not a file exists
//  - check the session on every request and return only that patient's records
//  - refuse a slot that has just been taken

import * as db from './data.js';

const SESSION = 'sdc-demo-session', BOOKINGS = 'sdc-demo-bookings';
// Browser storage can be blocked, so fall back to memory.
const memory = {};
const store = (area, key, value) => {
  try {
    if (value === undefined) return JSON.parse(window[area].getItem(key)) ?? memory[key];
    memory[key] = value;
    window[area].setItem(key, JSON.stringify(value));
  } catch { if (value === undefined) return memory[key]; }
};

export const isDemo = true;
export const demo = { ...db.patient, code: db.demoCode };

let waiting = false;
export async function requestCode({ type, value }) {
  if (db.patient[type] !== value) throw new Error('not-found');
  waiting = true;
  return { sentTo: db.patient.mobile.slice(-3) };
}
export async function verifyCode(code) {
  if (!waiting || code !== db.demoCode) throw new Error('bad-code');
  waiting = false;
  store('sessionStorage', SESSION, true);
}
export const signedIn = () => store('sessionStorage', SESSION) === true;
export async function signOut() {
  store('sessionStorage', SESSION, false);
  store('localStorage', BOOKINGS, { added: [], cancelled: [] });
}

const guard = value => {
  if (!signedIn()) throw new Error('signed-out');
  return value;
};
const bookings = () => store('localStorage', BOOKINGS) ?? { added: [], cancelled: [] };

export const clinics = db.clinics;
export const doctors = db.doctors;
export const insurers = db.insurers;
export const getPatient = async () => guard(db.patient);
export const getVisits = async () => guard(db.visits);
export const getLabs = async () => guard(db.labs);
export const getRadiology = async () => guard(db.radiology);
export const getPrescriptions = async () => guard(db.prescriptions);
export const getInsurance = async () => guard(db.insurance);
export const getSickLeaves = async () => guard(db.sickLeaves);
export const getInvoices = async () => guard(db.invoices.map(v => {
  const total = v.items.reduce((s, i) => s + i.amount, 0);
  const insurer = Math.round(total * v.covered * 100) / 100;
  return { ...v, total, insurer, due: total - insurer };
}));

export async function getAppointments() {
  guard();
  const b = bookings(), today = db.iso(new Date());
  return [...db.appointments, ...b.added]
    .filter(a => !b.cancelled.includes(a.id) && a.date >= today)
    .sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
}

// Two weeks of days with their free times. The complex's real hours are not known yet.
export async function getSlots({ clinic, doctor }) {
  const taken = (await getAppointments()).map(a => a.date + a.time);
  const seed = [...clinic + (doctor ?? '')].reduce((s, c) => s + c.charCodeAt(0), 0);
  const days = [];
  for (let i = 1; i <= 14; i++) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + i);
    if (d.getDay() === 5) continue;
    const date = db.iso(d);
    days.push({ date, times: db.slotTimes.filter((t, n) => (seed + i * 5 + n * 7) % 3 && !taken.includes(date + t)) });
  }
  return days;
}
export async function book({ clinic, doctor, date, time, reason }) {
  guard();
  const b = bookings();
  const a = { id: 'b' + Date.now(), clinic, doctor, date, time, reason, status: 'requested' };
  store('localStorage', BOOKINGS, { ...b, added: [...b.added, a] });
  return a;
}
export async function cancel(id) {
  guard();
  const b = bookings();
  store('localStorage', BOOKINGS, { ...b, cancelled: [...b.cancelled, id] });
}
