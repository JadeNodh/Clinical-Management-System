// A made-up clinic, with visits placed around today so the demo is never empty
import { ACCEPTED, COMPLETED, DECLINED, PENDING } from './clinic.js';
import { moveDay, openDayFrom } from './dates.js';

// Every sample account has the password "demo-clinic"
const passwordHash = '100000$b06fbd11d4b7b87324acbfa07c19d72f$10df7bc7ef9f3d0b6eb8109f58dcbfbb16259198db88b1982d28df1ba8dcbd34';
export const SAMPLE_DOCTOR = 'dr.sample';
export const SAMPLE_PATIENT = 'maya.example';

const doctor = (username, name, age, gender, phone) => ({ username, role: 'doctor', name, age, gender, phone, passwordHash });
const patient = (username, name, age, gender, blood, phone) => ({ username, role: 'patient', name, age, gender, blood, phone, passwordHash });

export function sampleClinic(today) {
  const day = openDayFrom(today);
  const away = (steps) => {
    let d = day;
    for (let i = 0; i < Math.abs(steps); i += 1) d = moveDay(d, Math.sign(steps));
    return d;
  };
  const visits = [
    [-9, '16:30', 'dr.priya', 'maya.example', DECLINED],
    [-8, '10:00', 'dr.sample', 'maya.example', COMPLETED],
    [-1, '09:30', 'dr.sample', 'leela.sample', COMPLETED],
    [0, '09:00', 'dr.sample', 'ishan.example', COMPLETED],
    [0, '11:00', 'dr.sample', 'leela.sample', ACCEPTED],
    [0, '14:00', 'dr.sample', 'omar.sample', ACCEPTED],
    [0, '16:00', 'dr.sample', 'kavi.sample', ACCEPTED],
    [1, '09:30', 'dr.sample', 'maya.example', ACCEPTED],
    [1, '10:30', 'dr.priya', 'omar.sample', ACCEPTED],
    [1, '11:00', 'dr.sample', 'tara.example', PENDING],
    [1, '15:00', 'dr.sample', 'kavi.sample', PENDING],
    [3, '09:30', 'dr.sample', 'ishan.example', PENDING],
    [4, '14:00', 'dr.priya', 'maya.example', PENDING],
  ];
  return {
    people: [
      doctor('dr.sample', 'Dr. Anil Sample', 45, 'Male', '011 555 0101'),
      doctor('dr.priya', 'Dr. Priya Sample', 38, 'Female', '011 555 0102'),
      doctor('dr.jon', 'Dr. Jon Example', 51, 'Male', '011 555 0103'),
      patient('maya.example', 'Maya Example', 30, 'Female', 'O+', '011 555 0111'),
      patient('ishan.example', 'Ishan Example', 52, 'Male', 'B-', '011 555 0112'),
      patient('leela.sample', 'Leela Sample', 67, 'Female', 'A+', '011 555 0113'),
      patient('omar.sample', 'Omar Sample', 8, 'Male', 'AB+', '011 555 0114'),
      patient('tara.example', 'Tara Example', 41, 'Female', 'O-', '011 555 0115'),
      patient('kavi.sample', 'Kavi Sample', 25, 'Male', 'A-', '011 555 0116'),
    ],
    visits: visits.map(([steps, time, doctorName, patientName, status], i) => (
      { id: i + 1, day: away(steps), time, doctor: doctorName, patient: patientName, status })),
    reports: [
      { id: 1, patient: 'maya.example', day: away(-70), doctor: 'dr.priya', diagnosis: 'Sprained ankle', medications: 'None', recommendations: 'Rest for one week' },
      { id: 2, patient: 'maya.example', day: away(-8), doctor: 'dr.sample', diagnosis: 'Seasonal allergy', medications: 'Antihistamine, once a day', recommendations: 'Come back in three weeks' },
      { id: 3, patient: 'leela.sample', day: away(-1), doctor: 'dr.sample', diagnosis: 'Raised blood pressure', medications: 'None yet', recommendations: 'Measure it each morning and bring the numbers' },
    ],
  };
}
