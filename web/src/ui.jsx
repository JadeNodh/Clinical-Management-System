import React, { useEffect, useId, useState } from 'react';
import { BLOOD_GROUPS, ClinicError, GENDERS } from './clinic.js';
import { now } from './store.js';

// The clock, looked at again every half minute so times pass while a page is open
export function useNow() {
  const [time, setTime] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setTime(now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return time;
}

// Runs an action and returns the message to show when a clinic rule refuses it
export async function attempt(action) {
  try {
    await action();
    return '';
  } catch (error) {
    if (error instanceof ClinicError) return error.message;
    throw error;
  }
}

export function Field({ label, as: Tag = 'input', children, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} {...props}>{children}</Tag>
    </div>
  );
}

const Choice = ({ options, ...props }) => (
  <Field as="select" {...props}>
    <option value="">Choose</option>
    {options.map((o) => <option key={o}>{o}</option>)}
  </Field>
);

// The personal details, used when registering and when editing
export function DetailFields({ form, set, patient }) {
  const bind = (key) => ({ value: form[key], onChange: (e) => set({ ...form, [key]: e.target.value }) });
  return (
    <>
      <Field label="Full name" autoComplete="name" maxLength={60} {...bind('name')} />
      <div className="pair">
        <Field label="Age" inputMode="numeric" maxLength={3} {...bind('age')} />
        <Choice label="Gender" options={GENDERS} {...bind('gender')} />
        <Field label="Phone number" type="tel" autoComplete="tel" maxLength={24} {...bind('phone')} />
        {patient && <Choice label="Blood group" options={BLOOD_GROUPS} {...bind('blood')} />}
      </div>
    </>
  );
}

export const Report = ({ date, doctor, report }) => (
  <article className="report">
    <div className="when"><b>{date}</b><span>{doctor}</span></div>
    <div className="what">
      <h3>{report.diagnosis}</h3>
      <p>Medications: {report.medications}</p>
      <p>Recommendations: {report.recommendations}</p>
    </div>
  </article>
);
