export type DailyEntry = { date:string; clockIn:string; clockOut:string; notes?:string; hours?:number };

export function shiftDay(date:string, days:number) {
  const d = new Date(date+"T12:00:00Z");
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==date) return "";
  d.setUTCDate(d.getUTCDate()+days);
  return d.toISOString().slice(0,10);
}

export function monday(date:string) {
  return shiftDay(date, -((new Date(date+"T12:00:00Z").getUTCDay()+6)%7));
}

function clock(value:string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return -1;
  return Number(value.slice(0,2))*60+Number(value.slice(3));
}

export function weeklyTime(week:string, entries:DailyEntry[], rate:number) {
  let error = !week || monday(week)!==week || entries.length!==7 ? "Select a Monday for this week." : "";
  let minutes=0, lastEnd=0;
  const days=entries.map((entry,index)=>{
    const start=clock(entry.clockIn), end=clock(entry.clockOut);
    const worked=Boolean(entry.clockIn||entry.clockOut);
    const open=start>=0 && entry.clockOut==="";
    let issue="";
    if(entry.date!==shiftDay(week,index)) issue="Check this date.";
    else if(worked && !open && (start<0||end<0)) issue="Enter both times.";
    else if(worked && start===end) issue="Times must differ.";
    else if(worked && index*1440+start<lastEnd) issue="Overlaps previous shift.";
    if(issue && !error) error=issue;
    const duration=worked&&!open&&!issue?(end-start+1440)%1440:0;
    if(duration) lastEnd=index*1440+start+duration;
    minutes+=duration;
    return {...entry,open,minutes:duration,hours:Math.round(duration*100/60)/100,issue,overnight:duration>0&&end<start};
  });
  return {days,hasOpen:days.some(day=>day.open),minutes,hours:Math.round(minutes*100/60)/100,total:Math.round(minutes*rate/60),error};
}

export function durationLabel(minutes:number) {
  return Math.floor(minutes/60)+"h "+String(minutes%60).padStart(2,"0")+"m";
}
