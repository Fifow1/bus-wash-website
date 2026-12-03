export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function contractStatus(company, today = localDate()) {
  if (company.status === '종료') return '종료';
  if (company.status === '중지') return '중지';
  if (company.start > today) return '계약 예정';
  return '현재 계약';
}
export function monthDays(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1-first.getDay());
  const length = Math.ceil((first.getDay()+new Date(year,month+1,0).getDate())/7)*7;
  return Array.from({length}, (_,i) => new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));
}
export function sortedEvents(events) {
  return [...events].sort((a,b)=>`${a.date} ${a.time||'99:99'}`.localeCompare(`${b.date} ${b.time||'99:99'}`) || a.title.localeCompare(b.title,'ko'));
}
