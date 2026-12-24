import React, { useState } from 'react';
import { TIMES, bookVisit, findPerson, whyNotFree } from '../clinic.js';
import { dayNumber, fiveDays, longDay, monthName, moveDay, openDayFrom, weekdayName } from '../dates.js';
import { now as readNow, saveClinic } from '../store.js';
import { attempt, useNow } from '../ui.jsx';

const LABEL = { past: 'passed', taken: 'taken', yours: 'yours' };

export default function Book({ clinic, me, go }) {
  const now = useNow();
  const doctors = clinic.people.filter((p) => p.role === 'doctor');
  const today = openDayFrom(now.day);
  const [firstDay, setFirstDay] = useState(today);
  const [doctor, setDoctor] = useState(doctors[0].username);
  const [day, setDay] = useState(today);
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null);

  const days = fiveDays(firstDay);
  const why = (t) => whyNotFree(clinic, { doctor, patient: me.username, day, time: t }, now);
  const chosen = time && !why(time) ? time : '';

  const change = (set, value) => { set(value); setError(''); setSent(null); };
  const showWeek = (first) => { setFirstDay(first); change(setDay, first); };
  const move = (step) => {
    let first = firstDay;
    for (let i = 0; i < 5; i += 1) first = moveDay(first, step);
    showWeek(first < today ? today : first);
  };

  const send = async () => {
    const visit = { doctor, patient: me.username, day, time: chosen };
    const problem = await attempt(() => saveClinic((c) => bookVisit(c, visit, readNow())));
    setError(problem);
    if (!problem) { setSent(visit); setTime(''); }
  };

  const shown = sent ?? { doctor, day, time: chosen };
  return (
    <main className="page">
      <h1>Book a visit</h1>
      <div className="columns booking">
        <div className="wide">
          <section>
            <h2>Doctor</h2>
            <div className="doctors">{doctors.map((d) => <button key={d.username} type="button" className="pick" aria-pressed={d.username === doctor} onClick={() => change(setDoctor, d.username)}>{d.name}</button>)}</div>
          </section>
          <section>
            <div className="dayhead">
              <h2>Day</h2>
              <div className="buttons">
                <button type="button" disabled={firstDay <= today} onClick={() => move(-1)}>Earlier</button>
                <button type="button" onClick={() => move(1)}>Later</button>
              </div>
            </div>
            <div className="days">{days.map((d) => (
              <button key={d} type="button" className="pick" aria-pressed={d === day} onClick={() => change(setDay, d)}>
                <span>{weekdayName(d)}</span><b>{dayNumber(d)}</b><span>{monthName(d)}</span>
              </button>
            ))}</div>
          </section>
          <section>
            <h2>Time</h2>
            <div className="times">{TIMES.map((t) => {
              const reason = why(t);
              return <button key={t} type="button" className="pick" disabled={!!reason} aria-pressed={t === chosen} onClick={() => change(setTime, t)}>{t} {LABEL[reason]}</button>;
            })}</div>
          </section>
        </div>
        <aside className="summary" aria-label="Your visit">
          <h2>Your visit</h2>
          <p className="large">{longDay(shown.day)}</p>
          <p className="large time">{shown.time || 'Choose a time'}</p>
          <p>With {findPerson(clinic, shown.doctor).name}</p>
          {!sent && <button type="button" className="big amber" disabled={!chosen} onClick={send}>Request this visit</button>}
          <div aria-live="polite">
            {error && <p><b>{error}</b></p>}
            {sent ? <p><b>Request sent. It stays pending until the doctor accepts.</b></p> : <p className="quiet">The doctor confirms each request.</p>}
          </div>
          {sent && <button type="button" className="link" onClick={() => go('appointments')}>See my appointments</button>}
        </aside>
      </div>
    </main>
  );
}
