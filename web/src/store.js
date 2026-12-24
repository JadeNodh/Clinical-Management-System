// Keeps the clinic in this browser. Other tabs of the site see each change, so
// a doctor and a patient can be open side by side. Each tab has its own login.
import { useSyncExternalStore } from 'react';
import { dayOf, timeOf } from './dates.js';
import { sampleClinic } from './sample.js';

const DATA = 'clinic-web-data-2';
const SESSION = 'clinic-web-user';

export const now = () => {
  const date = new Date();
  return { day: dayOf(date), time: timeOf(date) };
};

// Some browsers block storage. The site then works until the page is closed.
const read = (area, key) => { try { return JSON.parse(window[area].getItem(key)); } catch { return null; } };
const write = (area, key, value) => { try { window[area].setItem(key, JSON.stringify(value)); } catch { /* carry on */ } };

const load = () => {
  const saved = read('localStorage', DATA);
  if (saved?.people && saved.visits && saved.reports) return saved;
  const fresh = sampleClinic(now().day);
  write('localStorage', DATA, fresh);
  return fresh;
};

let state = { clinic: load(), username: read('sessionStorage', SESSION) };
const listeners = new Set();
const set = (part) => {
  state = { ...state, ...part };
  listeners.forEach((tell) => tell());
};

window.addEventListener('storage', (event) => {
  if (event.key === DATA && event.newValue) set({ clinic: JSON.parse(event.newValue) });
});

export const useStore = () => useSyncExternalStore((tell) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
}, () => state);

export const getClinic = () => state.clinic;

// change is a function from clinic.js. Nothing is saved when it throws.
export function saveClinic(change) {
  const clinic = change(state.clinic);
  write('localStorage', DATA, clinic);
  set({ clinic });
}

export function setUser(username) {
  write('sessionStorage', SESSION, username);
  set({ username });
}

export function resetClinic() {
  setUser(null);
  saveClinic(() => sampleClinic(now().day));
}
