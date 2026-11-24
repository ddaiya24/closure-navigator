// Preserved date-only calculations from the original calendar (no time-zone conversion of schedule dates).
export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y,m,d]=value.split('-').map(Number)
  const date=new Date(0);date.setUTCFullYear(y,m-1,d);date.setUTCHours(0,0,0,0)
  return y>=1 && date.getUTCFullYear()===y && date.getUTCMonth()===m-1 && date.getUTCDate()===d
}
export function koreaToday(now=new Date()): string {
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
  const part=(type:string)=>parts.find(p=>p.type===type)!.value
  return `${part('year')}-${part('month')}-${part('day')}`
}
function serial(value:string): number {
  if(!validDate(value)) throw new Error('올바른 날짜를 선택해주세요.')
  const [y,m,d]=value.split('-').map(Number);const date=new Date(0)
  date.setUTCFullYear(y,m-1,d);date.setUTCHours(0,0,0,0);return date.getTime()/86400000
}
export function daysUntil(value:string,today=koreaToday()):number {return serial(value)-serial(today)}
export function dDayLabel(days:number):string {return days===0?'D-day':days>0?`D-${days}`:`D+${-days}`}
export function shiftMonth(month:string,delta:number):string {
  const [y,m]=month.split('-').map(Number);const date=new Date(0);date.setUTCFullYear(y,m-1+delta,1)
  return date.toISOString().slice(0,7)
}
export function monthCells(month:string):string[] {
  const first=`${month}-01`;const start=serial(first);const weekday=new Date(start*86400000).getUTCDay()
  return Array.from({length:42},(_,i)=>new Date((start-weekday+i)*86400000).toISOString().slice(0,10))
}
export function displayDate(date:string):string {
  return new Intl.DateTimeFormat('ko-KR',{timeZone:'UTC',month:'long',day:'numeric',weekday:'long'}).format(new Date(serial(date)*86400000))
}
