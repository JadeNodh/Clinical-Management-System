// Dates are kept as "2027-01-04" and times as "09:30", the same as in the
// console version. Year first, zero padded text sorts in date order.
const two = (n) => String(n).padStart(2, '0');
const toDate = (text) => {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const dayOf = (date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const timeOf = (date) => `${two(date.getHours())}:${two(date.getMinutes())}`;

export const isWeekday = (day) => ![0, 6].includes(toDate(day).getDay());

// The next (step 1) or previous (step -1) day the clinic is open
export function moveDay(day, step) {
  const date = toDate(day);
  do date.setDate(date.getDate() + step); while ([0, 6].includes(date.getDay()));
  return dayOf(date);
}

export const openDayFrom = (day) => (isWeekday(day) ? day : moveDay(day, 1));

// Five open days in a row, starting with the first open day from `day`
export function fiveDays(day) {
  const days = [openDayFrom(day)];
  while (days.length < 5) days.push(moveDay(days.at(-1), 1));
  return days;
}

export const weekdayName = (day) => toDate(day).toLocaleDateString('en-GB', { weekday: 'long' });
export const monthName = (day) => toDate(day).toLocaleDateString('en-GB', { month: 'long' });
export const dayNumber = (day) => toDate(day).getDate();
export const longDay = (day) => `${weekdayName(day)} ${dayNumber(day)} ${monthName(day)}`;
export const fullDate = (day) => `${dayNumber(day)} ${monthName(day)} ${toDate(day).getFullYear()}`;
