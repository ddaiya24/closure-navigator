export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y,m,d] = value.split('-').map(Number);
  const date = new Date(0); date.setFullYear(y,m-1,d); date.setHours(0,0,0,0);
  return y >= 1 && date.getFullYear() === y && date.getMonth() === m-1 && date.getDate() === d;
}
export function monthCells(year, month) {
  const first = new Date(year,month,1);
  return Array.from({length:42},(_,i)=>new Date(year,month,i-first.getDay()+1));
}

// Calendar dates are plain strings. Only "today" depends on the Korea time zone.
export function koreaToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const part = type => parts.find(value => value.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function daysUntil(date, today = koreaToday()) {
  const serial = value => {
    if (!validDate(value)) throw new Error('올바른 날짜가 아닙니다.');
    const [year, month, day] = value.split('-').map(Number);
    const result = new Date(0);
    result.setUTCFullYear(year, month - 1, day);
    result.setUTCHours(0, 0, 0, 0);
    return result.getTime() / 86400000;
  };
  return serial(date) - serial(today);
}
export function dDayLabel(days) {
  return days === 0 ? 'D-day' : days > 0 ? `D-${days}` : `D+${-days}`;
}
export function importantDeadlines(rows, today = koreaToday()) {
  return rows.filter(row => row.is_important && !row.completed)
    .map(row => ({ ...row, days: daysUntil(row.date, today) }))
    .sort((a,b) => Math.abs(a.days) - Math.abs(b.days) || b.days - a.days || a.title.localeCompare(b.title, 'ko'));
}
