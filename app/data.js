// SAMPLE DATA ONLY. The patient, visits, results, prices and numbers below are invented.
// This repository is public: never put a real patient record in it.
// Clinic and doctor names come from the public site.

const p = (ar, en) => ({ ar, en });
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Dates are relative to today so the sample never looks out of date. Fridays are skipped.
export function day(offset) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  if (d.getDay() === 5) d.setDate(d.getDate() + 1);
  return iso(d);
}

export const clinics = [
  { id: 'general', name: p('عيادة الطب العام', 'General Medicine Clinic') },
  { id: 'pediatrics', name: p('عيادة الأطفال', 'Paediatrics Clinic') },
  { id: 'obgyn', name: p('عيادة النساء والولادة', 'Obstetrics & Gynaecology Clinic') },
  { id: 'internal', name: p('عيادة الباطنية', 'Internal Medicine Clinic') },
  { id: 'derma', name: p('عيادة الجلدية', 'Dermatology Clinic') },
  { id: 'laser', name: p('عيادة التجميل والليزر', 'Cosmetic & Laser Clinic') },
  { id: 'dental', name: p('عيادة الأسنان', 'Dental Clinic') },
  { id: 'radiology', name: p('قسم الأشعة', 'Radiology Department') },
  { id: 'lab', name: p('قسم المختبر', 'Laboratory Department') },
  { id: 'home', name: p('قسم الزيارات المنزلية', 'Home Visits Department') },
  { id: 'workforce', name: p('قسم فحص العمالة', 'Workforce Screening Department') },
];

export const doctors = [
  { id: 'heba', clinic: 'internal', photo: 'assets/staff-heba.jpg', name: p('الدكتورة هبة عبدالله', 'Dr. Heba Abdullah') },
  { id: 'fatima', clinic: 'pediatrics', photo: 'assets/staff-fatima.jpg', name: p('الدكتورة فاطمة ابو العنين', 'Dr. Fatima Abu Al-Enein') },
  { id: 'eisa', clinic: 'general', photo: 'assets/staff-eisa.jpg', name: p('دكتور عيسى الكيلاني', 'Dr. Eisa Al-Kilani') },
  { id: 'ahmed', clinic: 'general', photo: 'assets/staff-ahmed.jpg', name: p('دكتور أحمد الحواتي', 'Dr. Ahmed Al-Hawati') },
  { id: 'farhat', clinic: 'dental', photo: 'assets/staff-farhat.jpg', name: p('الدكتور فرحات فايز', 'Dr. Farhat Fayez') },
  { id: 'nahed', clinic: 'obgyn', photo: null, name: p('الدكتورة ناهد المحمدي', 'Dr. Nahed Al-Mohammadi') },
];

export const slotTimes = ['09:00', '09:30', '10:00', '10:30', '11:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00'];

export const patient = {
  name: p('خالد العمري', 'Khaled Al-Omari'),
  mobile: '0500000000', record: '10024', national: '1000000008',
};
export const demoCode = '1234';

export const appointments = [
  { id: 'a1', clinic: 'internal', doctor: 'heba', date: day(4), time: '17:30', status: 'confirmed' },
];

export const visits = [
  { doctor: 'heba', dates: [day(-9), day(-102)] },
  { doctor: 'ahmed', dates: [day(-41)] },
  { doctor: 'farhat', dates: [day(-76), day(-90), day(-290)] },
  { doctor: 'eisa', dates: [day(-213)] },
];

// A result has a low limit, a high limit, or both.
export const labs = [
  { id: 'L-2071', date: day(-9), doctor: 'heba', isNew: true, name: p('السكر التراكمي والدهون وفيتامين د', 'HbA1c, lipids and vitamin D'), results: [
    { name: p('السكر التراكمي', 'HbA1c'), value: 6.1, unit: '%', lo: 4, hi: 5.6 },
    { name: p('سكر صائم', 'Fasting glucose'), value: 98, unit: 'mg/dL', lo: 70, hi: 99 },
    { name: p('الكوليسترول الكلي', 'Total cholesterol'), value: 184, unit: 'mg/dL', hi: 200 },
    { name: p('الدهون الثلاثية', 'Triglycerides'), value: 132, unit: 'mg/dL', hi: 150 },
    { name: p('فيتامين د', 'Vitamin D (25-OH)'), value: 18, unit: 'ng/mL', lo: 30, hi: 100 },
  ] },
  { id: 'L-1988', date: day(-41), doctor: 'ahmed', name: p('صورة دم كاملة', 'Complete blood count'), results: [
    { name: p('الهيموجلوبين', 'Haemoglobin'), value: 14.8, unit: 'g/dL', lo: 13.5, hi: 17.5 },
    { name: p('كريات الدم البيضاء', 'White blood cells'), value: 11.9, unit: '10⁹/L', lo: 4, hi: 11 },
    { name: p('الصفائح الدموية', 'Platelets'), value: 262, unit: '10⁹/L', lo: 150, hi: 450 },
  ] },
];

export const radiology = [
  { id: 'R-0634', date: day(-102), doctor: 'heba', name: p('أشعة سينية للصدر', 'Chest X-ray'),
    findings: p('الرئتان صافيتان. حجم القلب ضمن الحدود الطبيعية. لا يوجد انصباب جنبي.', 'The lungs are clear. Heart size is within normal limits. No pleural effusion.'),
    impression: p('صورة صدر طبيعية.', 'Normal chest X-ray.') },
  { id: 'R-0419', date: day(-213), doctor: 'eisa', name: p('أشعة سينية للكاحل الأيمن', 'Right ankle X-ray'),
    findings: p('لا يوجد كسر أو خلع. تورم بسيط في الأنسجة الرخوة على الجانب الخارجي.', 'No fracture or dislocation. Mild soft tissue swelling on the outer side.'),
    impression: p('لا توجد إصابة في العظام.', 'No bone injury.') },
];

export const prescriptions = [
  { id: 'P-3310', date: day(-9), doctor: 'heba', active: true, items: [
    { name: 'Cholecalciferol 50,000 IU', how: p('كبسولة واحدة مرة كل أسبوع بعد الأكل', 'One capsule once a week after food'), length: p('لمدة 8 أسابيع', 'For 8 weeks') },
    { name: 'Omeprazole 20 mg', how: p('كبسولة واحدة يوميًا قبل الفطور', 'One capsule a day before breakfast'), length: p('لمدة 4 أسابيع', 'For 4 weeks') },
  ] },
  { id: 'P-3127', date: day(-41), doctor: 'ahmed', active: false, items: [
    { name: 'Amoxicillin 500 mg', how: p('كبسولة واحدة كل 8 ساعات', 'One capsule every 8 hours'), length: p('لمدة 7 أيام', 'For 7 days') },
    { name: 'Paracetamol 500 mg', how: p('قرص واحد كل 6 ساعات عند الحاجة', 'One tablet every 6 hours when needed'), length: p('لمدة 5 أيام', 'For 5 days') },
  ] },
];

export const insurance = {
  insurer: p('التعاونية', 'Tawuniya'), logo: 'assets/insurer-tawuniya.png',
  member: '000-000-1024', policy: 'SAMPLE-778', class: 'B', until: day(212), copay: 20, copayMax: 100,
  approvals: [
    { date: day(-9), name: p('تحاليل السكر التراكمي وفيتامين د', 'HbA1c and vitamin D tests'), status: 'approved' },
    { date: day(-2), name: p('منظار المعدة', 'Upper GI endoscopy'), status: 'pending' },
  ],
};
export const insurers = [
  { name: p('التعاونية', 'Tawuniya'), logo: 'assets/insurer-tawuniya.png' },
  { name: p('بوبا العربية', 'Bupa Arabia'), logo: 'assets/insurer-bupa.png' },
  { name: p('ميدغلف', 'MedGulf'), logo: 'assets/insurer-medgulf.png' },
  { name: p('ولاء', 'Walaa'), logo: 'assets/insurer-walaa.png' },
  { name: p('تكافل الراجحي', 'Al Rajhi Takaful'), logo: 'assets/insurer-alrajhi.png' },
];

export const sickLeaves = [
  { id: 'SL-0852', issued: day(-41), from: day(-41), days: 2, doctor: 'ahmed' },
  { id: 'SL-0517', issued: day(-213), from: day(-213), days: 5, doctor: 'eisa' },
];

export const invoices = [
  { id: 'INV-6204', date: day(-9), clinic: 'internal', paid: false, covered: 0.8, items: [
    { name: p('كشف أخصائي', 'Specialist consultation'), amount: 150 }, { name: p('تحاليل مخبرية', 'Laboratory tests'), amount: 320 } ] },
  { id: 'INV-5871', date: day(-41), clinic: 'general', paid: true, covered: 0.8, items: [
    { name: p('كشف طب عام', 'General consultation'), amount: 100 }, { name: p('صورة دم كاملة', 'Complete blood count'), amount: 60 } ] },
  { id: 'INV-5490', date: day(-76), clinic: 'dental', paid: true, covered: 0, items: [
    { name: p('تنظيف الأسنان', 'Dental cleaning'), amount: 250 } ] },
];
