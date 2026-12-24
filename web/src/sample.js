// A made-up clinic, with visits placed around today so the demo is never empty
import { ACCEPTED, COMPLETED, DECLINED, PENDING } from './clinic.js';
import { moveDay, openDayFrom } from './dates.js';

// Every sample account has the password "demo-clinic"
const passwordHash = '100000$b06fbd11d4b7b87324acbfa07c19d72f$10df7bc7ef9f3d0b6eb8109f58dcbfbb16259198db88b1982d28df1ba8dcbd34';
export const SAMPLE_DOCTOR = 'dr.anil';
export const SAMPLE_PATIENT = 'maya.j';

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
    [-9, '16:30', 'dr.priya', 'maya.j', DECLINED],
    [-8, '10:00', 'dr.anil', 'maya.j', COMPLETED],
    [-1, '09:30', 'dr.anil', 'leela.g', COMPLETED],
    [0, '09:00', 'dr.anil', 'ishan.w', COMPLETED],
    [0, '11:00', 'dr.anil', 'leela.g', ACCEPTED],
    [0, '14:00', 'dr.anil', 'omar.f', ACCEPTED],
    [0, '16:00', 'dr.anil', 'kavi.r', ACCEPTED],
    [1, '09:30', 'dr.anil', 'maya.j', ACCEPTED],
    [1, '10:30', 'dr.priya', 'omar.f', ACCEPTED],
    [1, '11:00', 'dr.anil', 'tara.m', PENDING],
    [1, '15:00', 'dr.anil', 'kavi.r', PENDING],
    [3, '09:30', 'dr.anil', 'ishan.w', PENDING],
    [4, '14:00', 'dr.priya', 'maya.j', PENDING],
  ];
  return {
    people: [
      doctor('dr.anil', 'Dr. Anil Perera', 45, 'Male', '011 555 0101'),
      doctor('dr.priya', 'Dr. Priya Fernando', 38, 'Female', '011 555 0102'),
      doctor('dr.jon', 'Dr. Jon Silva', 51, 'Male', '011 555 0103'),
      patient('maya.j', 'Maya Jayasinghe', 30, 'Female', 'O+', '011 555 0111'),
      patient('ishan.w', 'Ishan Wickrama', 52, 'Male', 'B-', '011 555 0112'),
      patient('leela.g', 'Leela Gunaratne', 67, 'Female', 'A+', '011 555 0113'),
      patient('omar.f', 'Omar Farook', 8, 'Male', 'AB+', '011 555 0114'),
      patient('tara.m', 'Tara Mendis', 41, 'Female', 'O-', '011 555 0115'),
      patient('kavi.r', 'Kavi Rajan', 25, 'Male', 'A-', '011 555 0116'),
    ],
    visits: visits.map(([steps, time, doctorName, patientName, status], i) => (
      { id: i + 1, day: away(steps), time, doctor: doctorName, patient: patientName, status })),
    reports: [
      { id: 1, patient: 'maya.j', day: away(-70), doctor: 'dr.priya', diagnosis: 'Sprained ankle', medications: 'None', recommendations: 'Rest for one week' },
      { id: 2, patient: 'maya.j', day: away(-8), doctor: 'dr.anil', diagnosis: 'Seasonal allergy', medications: 'Antihistamine, once a day', recommendations: 'Come back in three weeks' },
      { id: 3, patient: 'leela.g', day: away(-1), doctor: 'dr.anil', diagnosis: 'Raised blood pressure', medications: 'None yet', recommendations: 'Measure it each morning and bring the numbers' },
    ],
  };
}
