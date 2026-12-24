import React, { useEffect, useState } from 'react';
import { findPerson } from './clinic.js';
import { resetClinic, setUser, useStore } from './store.js';
import SignIn from './pages/SignIn.jsx';
import Schedule from './pages/Schedule.jsx';
import Patients from './pages/Patients.jsx';
import MyAppointments from './pages/MyAppointments.jsx';
import Book from './pages/Book.jsx';

const PAGES = {
  doctor: [['schedule', 'Schedule', Schedule], ['patients', 'Patients', Patients]],
  patient: [['appointments', 'My appointments', MyAppointments], ['book', 'Book a visit', Book]],
};

export default function App() {
  const { clinic, username } = useStore();
  const person = findPerson(clinic, username);
  const [view, setView] = useState({});
  const [sure, setSure] = useState(false);
  const pages = person ? PAGES[person.role] : [];
  const [name, label, Page] = pages.find(([key]) => key === view.name) ?? pages[0] ?? [];

  useEffect(() => {
    document.title = label ? `${label} | Clinic` : 'Clinic';
    window.scrollTo(0, 0);
  }, [label]);

  if (!person) return <SignIn />;

  const go = (next, detail) => setView({ name: next, detail });
  const logOut = () => { setView({}); setUser(null); };
  const startAgain = () => {
    if (!sure) return setSure(true);
    setSure(false);
    setView({});
    return resetClinic();
  };

  return (
    <>
      <header className="top">
        <div className="brand">Clinic</div>
        <nav aria-label="Main">
          {pages.map(([key, text]) => (
            <button key={key} type="button" aria-current={key === name ? 'page' : undefined} onClick={() => go(key)}>{text}</button>
          ))}
        </nav>
        <div className="me">
          <div><b>{person.name}</b><small>{person.role === 'doctor' ? 'Doctor' : 'Patient'}</small></div>
          <button type="button" onClick={logOut}>Log out</button>
        </div>
      </header>
      <Page key={username} clinic={clinic} me={person} go={go} detail={view.detail} />
      <footer className="note">
        <span>Demo with made-up people. What you add stays in this browser, so don’t enter real medical details.</span>
        <button type="button" className="link" onClick={startAgain}>{sure ? 'Yes, remove everything I added' : 'Reset the demo'}</button>
      </footer>
    </>
  );
}
