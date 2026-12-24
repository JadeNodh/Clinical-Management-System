import React, { useState } from 'react';
import { ACCEPTED, COMPLETED, PENDING, TIMES, acceptVisit, completeVisit, declineVisit, findPerson, isPast, visitsOf } from '../clinic.js';
import { longDay, moveDay, openDayFrom } from '../dates.js';
import { saveClinic } from '../store.js';
import { attempt, useNow } from '../ui.jsx';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function Schedule({ clinic, me, go }) {
  const now = useNow();
  const today = openDayFrom(now.day);
  const [day, setDay] = useState(today);
  const [message, setMessage] = useState('');

  const visits = visitsOf(clinic, me);
  const requests = visits.filter((v) => v.status === PENDING);
  const booked = visits.filter((v) => v.day === day && [ACCEPTED, COMPLETED].includes(v.status));
  const done = booked.filter((v) => v.status === COMPLETED).length;
  const patient = (v) => findPerson(clinic, v.patient);

  const act = async (change, visit, text) => {
    setMessage(await attempt(() => saveClinic((c) => change(c, visit.id, now))) || `${patient(visit).name} is ${text}.`);
  };

  return (
    <main className="page">
      <div className="heading">
        <div>
          <h1>{longDay(day)}</h1>
          <p>{booked.length === 0 ? 'No visits booked' : `${count(booked.length - done, 'visit')} to go, ${done} completed`}</p>
        </div>
        <div className="buttons">
          <button type="button" aria-label="Previous day" onClick={() => setDay(moveDay(day, -1))}>Previous</button>
          <button type="button" disabled={day === today} onClick={() => setDay(today)}>{today === now.day ? 'Today' : 'Next open day'}</button>
          <button type="button" aria-label="Next day" onClick={() => setDay(moveDay(day, 1))}>Next</button>
        </div>
      </div>
      <div className="columns">
        <section className="wide" aria-label="Schedule">
          {TIMES.map((time) => {
            // A declined or cancelled time can be booked again, so one time can hold a single live visit
            const visit = booked.find((v) => v.time === time);
            return (
              <div className="slot" key={time}>
                <time>{time}</time>
                {!visit ? <div className="free">Free</div> : (
                  <div className={visit.status === COMPLETED ? 'visit done' : 'visit'}>
                    <div className="who">
                      <button type="button" className="link name" onClick={() => go('patients', visit.patient)}>{patient(visit).name}</button>
                      <div>Age {patient(visit).age}, blood group {patient(visit).blood}</div>
                    </div>
                    {visit.status === COMPLETED && <b>Completed</b>}
                    {visit.status === ACCEPTED && (visit.day <= now.day
                      ? <button type="button" className="main" onClick={() => act(completeVisit, visit, 'marked complete')}>Mark complete</button>
                      : <b>Accepted</b>)}
                  </div>
                )}
              </div>
            );
          })}
        </section>
        <aside className="requests" aria-label="Requests">
          <h2>{requests.length ? count(requests.length, 'new request') : 'No new requests'}</h2>
          <p>Patients wait here until you accept or decline.</p>
          {requests.map((v) => (
            <div className="request" key={v.id}>
              <button type="button" className="link name" onClick={() => go('patients', v.patient)}>{patient(v).name}</button>
              <div>{longDay(v.day)}, {v.time}</div>
              {isPast(v, now) && <div>This time has passed.</div>}
              <div className="buttons">
                {!isPast(v, now) && <button type="button" className="main" onClick={() => act(acceptVisit, v, 'accepted')}>Accept</button>}
                <button type="button" onClick={() => act(declineVisit, v, 'declined')}>Decline</button>
              </div>
            </div>
          ))}
          <div aria-live="polite" className="message">{message}</div>
        </aside>
      </div>
    </main>
  );
}
