// The clinic's rules. Each change takes the clinic's data and returns new data,
// or throws a ClinicError with a message that can be shown to the person.
import { isWeekday } from './dates.js';

export const PENDING = 'Pending';
export const ACCEPTED = 'Accepted';
export const DECLINED = 'Declined';
export const COMPLETED = 'Completed';
export const CANCELLED = 'Cancelled';

export const TIMES = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GENDERS = ['Female', 'Male'];

export class ClinicError extends Error {}
const refuse = (message) => { throw new ClinicError(message); };

export const findPerson = (clinic, username) => clinic.people.find((p) => p.username === username);
const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

/* ---------- people ---------- */

function checkDetails({ role, name, age, gender, phone, blood }) {
  const clean = { name: name.trim(), age: Number(age), gender, phone: phone.trim() };
  if (!clean.name) refuse('Enter a full name.');
  if (!Number.isInteger(clean.age) || clean.age < 1 || clean.age > 120) refuse('Enter an age from 1 to 120.');
  if (!GENDERS.includes(gender)) refuse('Choose a gender.');
  if (!/^\+?\d{7,15}$/.test(clean.phone.replace(/[ -]/g, ''))) refuse('Enter a phone number with 7 to 15 digits.');
  if (role === 'patient') {
    if (!BLOOD_GROUPS.includes(blood)) refuse('Choose a blood group.');
    clean.blood = blood;
  }
  return clean;
}

export function checkNewAccount(clinic, form) {
  const username = form.username.trim();
  if (!/^[A-Za-z0-9._-]{3,20}$/.test(username)) refuse('Use 3 to 20 letters, numbers, dots, dashes or underscores for the username.');
  if (clinic.people.some((p) => sameName(p.username, username))) refuse('That username is taken.');
  if (form.password.length < 8) refuse('Use at least 8 characters for the password.');
  return { username, role: form.role, ...checkDetails(form) };
}

export const addPerson = (clinic, form, passwordHash) => ({
  ...clinic,
  people: [...clinic.people, { ...checkNewAccount(clinic, form), passwordHash }],
});

export function updateDetails(clinic, username, form) {
  const details = checkDetails({ ...form, role: findPerson(clinic, username).role });
  return { ...clinic, people: clinic.people.map((p) => (p.username === username ? { ...p, ...details } : p)) };
}

/* ---------- visits ---------- */

const holdsSlot = (visit) => visit.status === PENDING || visit.status === ACCEPTED;
export const isPast = (visit, now) => `${visit.day} ${visit.time}` <= `${now.day} ${now.time}`;
const inOrder = (a, b) => `${a.day} ${a.time}`.localeCompare(`${b.day} ${b.time}`);

export const visitsOf = (clinic, person) => clinic.visits.filter((v) => v[person.role] === person.username).sort(inOrder);

// Why a patient cannot have this time, or '' when it is free
export function whyNotFree(clinic, { doctor, patient, day, time }, now) {
  if (isPast({ day, time }, now)) return 'past';
  const same = clinic.visits.filter((v) => holdsSlot(v) && v.day === day && v.time === time);
  if (same.some((v) => v.patient === patient)) return 'yours';
  return same.some((v) => v.doctor === doctor) ? 'taken' : '';
}

export function bookVisit(clinic, { doctor, patient, day, time }, now) {
  if (findPerson(clinic, doctor)?.role !== 'doctor') refuse('Choose a doctor.');
  if (!isWeekday(day) || !TIMES.includes(time)) refuse('The clinic is closed then.');
  const reason = whyNotFree(clinic, { doctor, patient, day, time }, now);
  if (reason === 'past') refuse('That time has passed. Choose a later one.');
  if (reason === 'yours') refuse('You already have a visit at that time.');
  if (reason) refuse('Someone has just taken that time. Choose another one.');
  const id = Math.max(0, ...clinic.visits.map((v) => v.id)) + 1;
  return { ...clinic, visits: [...clinic.visits, { id, doctor, patient, day, time, status: PENDING }] };
}

function changeStatus(clinic, id, from, to) {
  if (clinic.visits.find((v) => v.id === id)?.status !== from) refuse('This visit has changed. Look at it again.');
  return { ...clinic, visits: clinic.visits.map((v) => (v.id === id ? { ...v, status: to } : v)) };
}

export function acceptVisit(clinic, id, now) {
  if (isPast(clinic.visits.find((v) => v.id === id), now)) refuse('That time has passed, so it can only be declined.');
  return changeStatus(clinic, id, PENDING, ACCEPTED);
}
export const declineVisit = (clinic, id) => changeStatus(clinic, id, PENDING, DECLINED);
export const cancelVisit = (clinic, id) => changeStatus(clinic, id, PENDING, CANCELLED);
export const completeVisit = (clinic, id) => changeStatus(clinic, id, ACCEPTED, COMPLETED);

/* ---------- medical reports ---------- */

export const reportsFor = (clinic, patient) => clinic.reports.filter((r) => r.patient === patient).reverse();

export function addReport(clinic, { patient, doctor, diagnosis, medications, recommendations }, now) {
  const text = { diagnosis: diagnosis.trim(), medications: medications.trim(), recommendations: recommendations.trim() };
  if (Object.values(text).some((t) => !t)) refuse('Fill in all three boxes first.');
  const id = Math.max(0, ...clinic.reports.map((r) => r.id)) + 1;
  return { ...clinic, reports: [...clinic.reports, { id, patient, day: now.day, doctor, ...text }] };
}
