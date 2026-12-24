import assert from 'node:assert/strict';
import test from 'node:test';
import * as c from '../src/clinic.js';
import { fiveDays, moveDay, openDayFrom } from '../src/dates.js';
import { hashPassword, passwordMatches } from '../src/password.js';
import { SAMPLE_DOCTOR, SAMPLE_PATIENT, sampleClinic } from '../src/sample.js';

const now = { day: '2027-01-04', time: '08:00' }; // a Monday
const account = (username, role = 'patient') => ({ username, role, password: 'long-enough', name: 'Test Person', age: '30', gender: 'Female', phone: '011 555 0100', blood: 'O+' });
const clinic = ['doc.a', 'doc.b'].reduce((all, u) => c.addPerson(all, account(u, 'doctor'), 'x'),
  ['pat.a', 'pat.b'].reduce((all, u) => c.addPerson(all, account(u), 'x'), { people: [], visits: [], reports: [] }));
const visit = { doctor: 'doc.a', patient: 'pat.a', day: '2027-01-05', time: '09:30' };
const booked = c.bookVisit(clinic, visit, now);

test('bad account details are refused', () => {
  const bad = { username: 'a b', password: 'short', name: ' ', age: '121', gender: '', phone: '12345', blood: 'C+' };
  for (const [key, value] of Object.entries(bad)) {
    assert.throws(() => c.checkNewAccount(clinic, { ...account('new.one'), [key]: value }), c.ClinicError, key);
  }
  assert.throws(() => c.checkNewAccount(clinic, account('PAT.A')), /taken/);
  assert.equal(c.checkNewAccount(clinic, account('doc.c', 'doctor')).blood, undefined);
});

test('a new visit is pending and holds its time', () => {
  assert.equal(booked.visits[0].status, c.PENDING);
  assert.throws(() => c.bookVisit(booked, { ...visit, patient: 'pat.b' }, now), /taken/);
  assert.throws(() => c.bookVisit(booked, { ...visit, doctor: 'doc.b' }, now), /already have/);
  assert.equal(c.bookVisit(booked, { ...visit, doctor: 'doc.b', patient: 'pat.b' }, now).visits.length, 2);
});

test('a declined or cancelled visit frees its time', () => {
  for (const end of [c.declineVisit, c.cancelVisit]) {
    const again = c.bookVisit(end(booked, 1), { ...visit, patient: 'pat.b' }, now);
    assert.deepEqual(again.visits.map((v) => v.id), [1, 2]);
  }
});

test('past times, weekends and odd times cannot be booked', () => {
  assert.throws(() => c.bookVisit(clinic, { ...visit, day: '2027-01-01' }, now), /passed/);
  assert.throws(() => c.bookVisit(clinic, { ...visit, day: '2027-01-04', time: '09:00' }, { ...now, time: '09:00' }), /passed/);
  assert.throws(() => c.bookVisit(clinic, { ...visit, day: '2027-01-09' }, now), /closed/);
  assert.throws(() => c.bookVisit(clinic, { ...visit, time: '03:07' }, now), /closed/);
});

test('a visit only moves forward through its statuses', () => {
  const accepted = c.acceptVisit(booked, 1, now);
  assert.throws(() => c.cancelVisit(accepted, 1), /changed/);
  assert.throws(() => c.completeVisit(booked, 1), /changed/);
  assert.equal(c.completeVisit(accepted, 1).visits[0].status, c.COMPLETED);
  assert.throws(() => c.acceptVisit(booked, 1, { day: '2027-01-06', time: '08:00' }), /passed/);
});

test('changing one visit leaves the others alone', () => {
  const two = c.bookVisit(booked, { ...visit, patient: 'pat.b', time: '10:00' }, now);
  assert.deepEqual(c.cancelVisit(two, 1).visits[1], two.visits[1]);
});

test('reports need all three parts and show the newest first', () => {
  const part = { patient: 'pat.a', doctor: 'doc.a', diagnosis: 'First', medications: 'None', recommendations: 'Rest' };
  assert.throws(() => c.addReport(clinic, { ...part, medications: '  ' }, now), /three/);
  const two = c.addReport(c.addReport(clinic, part, now), { ...part, diagnosis: 'Second' }, now);
  assert.deepEqual(c.reportsFor(two, 'pat.a').map((r) => r.diagnosis), ['Second', 'First']);
  assert.deepEqual(c.reportsFor(two, 'pat.b'), []);
});

test('editing details keeps the username and password', () => {
  const after = c.updateDetails(clinic, 'pat.a', { ...account('someone.else'), name: 'New Name', passwordHash: 'stolen' });
  const { username, passwordHash, name } = c.findPerson(after, 'pat.a');
  assert.deepEqual([username, passwordHash, name], ['pat.a', 'x', 'New Name']);
});

test('the clinic skips weekends', () => {
  assert.equal(openDayFrom('2027-01-02'), '2027-01-04');
  assert.equal(moveDay('2027-01-04', -1), '2027-01-01');
  assert.deepEqual(fiveDays('2027-01-07'), ['2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12', '2027-01-13']);
});

test('passwords are salted and checked', async () => {
  const [one, two] = await Promise.all([hashPassword('demo-clinic'), hashPassword('demo-clinic')]);
  assert.notEqual(one, two);
  assert.ok(await passwordMatches('demo-clinic', one));
  assert.ok(!(await passwordMatches('demo-clinid', one)));
});

test('the sample clinic follows its own rules on any day', async () => {
  for (const day of ['2027-01-04', '2027-01-09', '2028-02-29']) {
    const sample = sampleClinic(day);
    const slots = sample.visits.map((v) => `${v.doctor} ${v.day} ${v.time}`);
    assert.equal(new Set(slots).size, slots.length);
    for (const v of sample.visits) assert.ok(c.TIMES.includes(v.time) && c.findPerson(sample, v.patient) && c.findPerson(sample, v.doctor));
  }
  for (const name of [SAMPLE_DOCTOR, SAMPLE_PATIENT]) {
    assert.ok(await passwordMatches('demo-clinic', c.findPerson(sampleClinic('2027-01-04'), name).passwordHash));
  }
});
