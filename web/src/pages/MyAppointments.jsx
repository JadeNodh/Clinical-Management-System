import React, { useState } from 'react';
import { ACCEPTED, PENDING, cancelVisit, findPerson, isPast, reportsFor, updateDetails, visitsOf } from '../clinic.js';
import { fullDate, longDay } from '../dates.js';
import { saveClinic } from '../store.js';
import { DetailFields, Report, attempt, useNow } from '../ui.jsx';

export default function MyAppointments({ clinic, me, go }) {
  const now = useNow();
  const [sure, setSure] = useState(null);
  const [message, setMessage] = useState('');

  const visits = visitsOf(clinic, me);
  const coming = visits.filter((v) => [ACCEPTED, PENDING].includes(v.status) && !isPast(v, now));
  const next = coming.find((v) => v.status === ACCEPTED) ?? coming[0];
  // What is coming up first, then what is over with the latest at the top
  const listed = [...coming, ...visits.filter((v) => !coming.includes(v)).reverse()];
  const reports = reportsFor(clinic, me.username);
  const doctor = (username) => findPerson(clinic, username).name;

  const cancel = async (visit) => {
    if (sure !== visit.id) return setSure(visit.id);
    setSure(null);
    return setMessage(await attempt(() => saveClinic((c) => cancelVisit(c, visit.id))) || 'The visit is cancelled.');
  };

  return (
    <>
      <section className="next">
        <div>
          <div>
            {next ? (
              <><p>Your next visit</p><h1>{longDay(next.day)}, {next.time}</h1><p>With {doctor(next.doctor)}. {next.status === ACCEPTED ? 'Accepted.' : 'Waiting for the doctor to accept.'}</p></>
            ) : <h1>No visits coming up</h1>}
          </div>
          <button type="button" className="main" onClick={() => go('book')}>{next ? 'Book another visit' : 'Book a visit'}</button>
        </div>
      </section>
      <main className="page columns">
        <section className="wide" aria-label="Appointments">
          <h2>All appointments</h2>
          {listed.map((v) => (
            <div className="row" key={v.id}>
              <div className="who"><b>{longDay(v.day)}, {v.time}</b><div>{doctor(v.doctor)}</div></div>
              <span className={`status ${v.status.toLowerCase()}`}>{v.status}</span>
              {v.status === PENDING && <button type="button" onClick={() => cancel(v)}>{sure === v.id ? 'Yes, cancel it' : 'Cancel'}</button>}
            </div>
          ))}
          {listed.length === 0 && <p>Visits you book appear here.</p>}
          <div aria-live="polite" className="message">{message}</div>
        </section>
        <section className="records" aria-label="Medical records">
          <h2>Medical records</h2>
          {reports.map((r) => <Report key={r.id} report={r} date={fullDate(r.day)} doctor={doctor(r.doctor)} />)}
          {reports.length === 0 && <p>Reports from your doctors appear here.</p>}
          <h2>My details</h2>
          <Details me={me} />
        </section>
      </main>
    </>
  );
}

function Details({ me }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');

  if (!form) {
    return (
      <div className="row">
        <div className="who">{me.name}, age {me.age}<br />{me.gender}, blood group {me.blood}<br />{me.phone}</div>
        <button type="button" onClick={() => setForm({ ...me, age: String(me.age) })}>Edit details</button>
      </div>
    );
  }
  const close = () => { setForm(null); setError(''); };
  const save = async (event) => {
    event.preventDefault();
    const problem = await attempt(() => saveClinic((c) => updateDetails(c, me.username, form)));
    if (problem) setError(problem); else close();
  };
  return (
    <form className="edit" onSubmit={save} noValidate>
      <DetailFields form={form} set={setForm} patient />
      <div role="alert" className="error">{error}</div>
      <div className="buttons"><button type="submit" className="main">Save details</button><button type="button" onClick={close}>Keep as it was</button></div>
    </form>
  );
}
