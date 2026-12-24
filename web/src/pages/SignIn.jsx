import React, { useState } from 'react';
import { addPerson, checkNewAccount } from '../clinic.js';
import { hashPassword, passwordMatches } from '../password.js';
import { SAMPLE_DOCTOR, SAMPLE_PATIENT } from '../sample.js';
import { getClinic, saveClinic, setUser } from '../store.js';
import { DetailFields, Field, attempt } from '../ui.jsx';

const EMPTY = { username: '', password: '', name: '', age: '', gender: '', phone: '', blood: '' };

export default function SignIn() {
  const [registering, setRegistering] = useState(false);
  const [role, setRole] = useState('patient');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const register = () => attempt(async () => {
    const account = { ...form, role };
    checkNewAccount(getClinic(), account);
    const hash = await hashPassword(form.password);
    saveClinic((clinic) => addPerson(clinic, account, hash));
    setUser(form.username.trim());
  });

  const logIn = async () => {
    const typed = form.username.trim().toLowerCase();
    const person = getClinic().people.find((p) => p.username.toLowerCase() === typed && p.role === role);
    if (!person || !(await passwordMatches(form.password, person.passwordHash))) return `No ${role} account has that username and password.`;
    setUser(person.username);
    return '';
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(await (registering ? register() : logIn()));
    setBusy(false);
  };

  return (
    <div className="signin">
      <section className="welcome">
        <div className="brand">Clinic</div>
        <svg viewBox="0 0 420 300" role="img" aria-label="A week of clinic visits, with one visit highlighted">
          <rect width="420" height="300" rx="22" fill="#fff" />
          <path d="M0 22a22 22 0 0 1 22-22h376a22 22 0 0 1 22 22v32H0z" fill="#f2a900" />
          <g fill="#dfe3ff">
            {[[24, 78, 54], [24, 142, 26], [24, 222, 54], [101, 78, 26], [101, 178, 54], [255, 110, 54], [332, 78, 26], [332, 206, 70]]
              .map(([x, y, h]) => <rect key={`${x} ${y}`} x={x} y={y} width="66" height={h} rx="9" />)}
          </g>
          <rect x="178" y="114" width="66" height="92" rx="9" fill="#26307a" />
          <path d="M211 143v34M194 160h34" stroke="#ffcf57" strokeWidth="9" strokeLinecap="round" />
        </svg>
        <h1>Book, manage and record clinic visits</h1>
      </section>
      <main>
        <div className="card">
          <section className="try" aria-label="Try the demo">
            <h2>Just looking?</h2>
            <p>Open the sample clinic. Everyone in it is made up.</p>
            <div className="buttons">
              <button type="button" className="main" onClick={() => setUser(SAMPLE_DOCTOR)}>Try as a doctor</button>
              <button type="button" className="main" onClick={() => setUser(SAMPLE_PATIENT)}>Try as a patient</button>
            </div>
          </section>
          <div className="modes">
            {[['Log in', false], ['Register', true]].map(([text, value]) => (
              <button key={text} type="button" aria-pressed={registering === value} onClick={() => { setRegistering(value); setError(''); }}>{text}</button>
            ))}
          </div>
          <form onSubmit={submit} noValidate>
            <fieldset>
              <legend>I am a</legend>
              <div className="roles">
                {[['Patient', 'patient'], ['Doctor', 'doctor']].map(([text, value]) => (
                  <button key={value} type="button" className="pick" aria-pressed={role === value} onClick={() => { setRole(value); setError(''); }}>{text}</button>
                ))}
              </div>
            </fieldset>
            <Field label="Username" autoComplete="username" autoCapitalize="none" maxLength={20} {...bind('username')} />
            <Field label={registering ? 'Password, at least 8 characters' : 'Password'} type="password" autoComplete={registering ? 'new-password' : 'current-password'} {...bind('password')} />
            {registering && <DetailFields form={form} set={setForm} patient={role === 'patient'} />}
            <div role="alert" className="error">{error}</div>
            <button type="submit" className="main big" disabled={busy}>{registering ? 'Create account' : 'Log in'}</button>
          </form>
          <p className="small">This is a demo. Accounts and visits stay in this browser, so don’t enter real medical details.</p>
        </div>
      </main>
    </div>
  );
}
