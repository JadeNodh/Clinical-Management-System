import React, { useState } from 'react';
import { addReport, findPerson, reportsFor } from '../clinic.js';
import { fullDate } from '../dates.js';
import { now, saveClinic } from '../store.js';
import { Field, Report, attempt } from '../ui.jsx';

const EMPTY = { diagnosis: '', medications: '', recommendations: '' };

export default function Patients({ clinic, me, detail }) {
  const everyone = clinic.people.filter((p) => p.role === 'patient').sort((a, b) => a.name.localeCompare(b.name));
  const [username, setUsername] = useState(detail ?? everyone[0]?.username);
  const [query, setQuery] = useState('');
  // One draft for each patient, so a half-written report never lands on someone else's record
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState('');

  const who = findPerson(clinic, username);
  const form = drafts[username] ?? EMPTY;
  const setForm = (draft) => setDrafts({ ...drafts, [username]: draft });
  const found = everyone.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const reports = reportsFor(clinic, username);
  const bind = (key) => ({ value: form[key], onChange: (e) => { setForm({ ...form, [key]: e.target.value }); setMessage(''); } });

  const pick = (next) => { setUsername(next); setMessage(''); };

  const save = async (event) => {
    event.preventDefault();
    const error = await attempt(() => saveClinic((c) => addReport(c, { ...form, patient: username, doctor: me.username }, now())));
    if (!error) setForm(EMPTY);
    setMessage(error || 'Report saved.');
  };

  return (
    <main className="page columns">
      <section className="side" aria-label="Find a patient">
        <Field label="Find a patient" type="search" placeholder="Name" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="people">
          {found.map((p) => <button key={p.username} type="button" aria-pressed={p.username === username} onClick={() => pick(p.username)}>{p.name}</button>)}
          {found.length === 0 && <p>No patient has that name.</p>}
        </div>
      </section>
      <section className="wide" aria-label="Record">
        <h1>{who.name}</h1>
        <dl>
          {[['Age', who.age], ['Gender', who.gender], ['Blood group', who.blood], ['Phone', who.phone]]
            .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <form className="write" onSubmit={save}>
          <h2>Add today’s report</h2>
          <div className="three">
            <Field as="textarea" rows={4} label="Diagnosis" {...bind('diagnosis')} />
            <Field as="textarea" rows={4} label="Medications" {...bind('medications')} />
            <Field as="textarea" rows={4} label="Recommendations" {...bind('recommendations')} />
          </div>
          <div className="saving"><button type="submit" className="main">Save report</button><div aria-live="polite" className="message">{message}</div></div>
        </form>
        <h2>Earlier reports</h2>
        {reports.map((r) => <Report key={r.id} report={r} date={fullDate(r.day)} doctor={findPerson(clinic, r.doctor).name} />)}
        {reports.length === 0 && <p>No reports yet.</p>}
      </section>
    </main>
  );
}
