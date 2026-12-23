import {DeleteRecord,DeletedRecords} from './office-trash';
import {localToday} from './validation';
import {monday,shiftDay,weeklyTime,durationLabel,type DailyEntry} from '@/lib/weekly-time';
import {useState,useRef} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {staffNotes,weeklyBilling} from '@/lib/weekly.functions';
import {Button} from '@/components/ui/button';
import {Panel,DocumentLink} from './shared';
import {formatMoney,formatDate} from '@/lib/documents';
import type {WorkspaceData} from '@/lib/office-types';

const field='mt-1 w-full rounded-lg border border-tan bg-white p-2 text-base';
const cents=(s:string)=>/^\d+(\.\d{1,2})?$/.test(s)?Math.round(Number(s)*100):0;
export function Notes({userId}:{userId:string}){
 const request=useServerFn(staffNotes);
 const list=useQuery({queryKey:['staff-notes',userId],queryFn:()=>request({data:{}}),refetchInterval:30000});
 const [draft,setDraft]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const token=useRef('');
 return <Panel title="Staff Notes" description="Shared with office staff only. Newest notes appear first.">
  <form className="space-y-3" onSubmit={async e=>{
    e.preventDefault(); if(busy||!draft.trim())return;
    setBusy(true);setError('');
    try{
      token.current ||= crypto.randomUUID();
      await request({data:{post:{id:token.current,message:draft.trim()}}});
      setDraft('');token.current='';await list.refetch();
    }catch{setError('Could not confirm the note. Retry without changing the text.');}
    finally{setBusy(false);}
  }}>
   <textarea aria-label="New staff note" placeholder="Leave a note for the team…" className={field} rows={3} maxLength={5000} value={draft} disabled={busy} onChange={e=>{setDraft(e.target.value);token.current=''}}/>
   <Button type="submit" disabled={busy||!draft.trim()}>{busy?'Posting…':'Post note'}</Button>
   <Button type="button" variant="outline" className="ml-2" onClick={()=>void list.refetch()}>Refresh notes</Button>
  </form>
  {(error||list.isError)&&<p role="alert">{error||'Unable to load notes.'}</p>}
  {list.isPending?'Loading notes…':list.data?.length===0?'No notes yet.':null}
  {list.data?.map(n=><article key={n.id} className="mt-4 border-t border-tan pt-4">
   <p className="text-sm text-pine">{n.author_email} · {new Date(n.created_at).toLocaleString()}</p>
   <p className="mt-2 whitespace-pre-wrap break-words">{n.message}</p>
  </article>)}
 </Panel>;
}

type Sheet={customer_id:string|null;employee_user_id:string;draft_revision:number;worked_minutes:number|null;daily_entries:DailyEntry[];id:string; employee_name:string; week_start:string; hours:number; hourly_rate_cents:number; status:string;invoice_id:string|null};
function BillTo({customers,customerId}:{customers:WorkspaceData['customers'];customerId:string|null}){
 return <label className="block text-sm font-semibold">Customer
  <select name="customerId" className={field} defaultValue={customerId??''}>
   <option value="">Select customer</option>
   {[...customers].sort((a,b)=>a.name.localeCompare(b.name)).map(c=>
    <option key={c.id} value={c.id}>{c.name}{customers.some(x=>x.name===c.name&&x.id!==c.id)?' · '+(c.phone||c.email||c.id.slice(0,8)):''}</option>)}
  </select>
 </label>
}
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const blankTimes=()=>weekdays.map(()=>({clockIn:'',clockOut:''}));
function WeeklyForm({customers,staff,busy,submit,sheet}:{customers:WorkspaceData["customers"];sheet?:Sheet;staff:{id:string;name:string}[];busy:boolean;
 submit:(data:{kind:'submit';customerId:string|null;draft:boolean;existing?:{id:string;revision:number};employee:string;week:string;entries:DailyEntry[];rate:number})=>Promise<boolean|undefined>}){
 const [week,setWeek]=useState(()=>sheet?.week_start??monday(localToday()));
 const [times,setTimes]=useState(()=>blankTimes().map((row,i)=>{
   const saved=sheet?.daily_entries?.find(d=>d.date===shiftDay(sheet.week_start,i));
   return saved?{clockIn:saved.clockIn||'',clockOut:saved.clockOut||'',notes:saved.notes}:row;
 }));
 const [rate,setRate]=useState(sheet?.hourly_rate_cents?(sheet.hourly_rate_cents/100).toFixed(2):'');
 const entries=times.map((row,i)=>({...row,date:shiftDay(week,i)}));
 const summary=weeklyTime(week,entries,cents(rate));
 const change=(i:number,key:'clockIn'|'clockOut',value:string)=>
   setTimes(old=>old.map((x,k)=>i===k?{...x,[key]:value}:x));
 const input='w-full min-w-0 rounded-lg border border-tan bg-white p-2 text-sm';
 return <form className="mt-4 space-y-4" onSubmit={async e=>{
   e.preventDefault();
   const form=e.currentTarget;
   const draft=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')!=='submit';
   if(summary.error||busy||(!draft&&(summary.hasOpen||!summary.total)))return;
   const employee=sheet?.employee_user_id??String(new FormData(form).get('employee'));
   if(await submit({kind:'submit',customerId:String(new FormData(form).get('customerId')||'')||null,draft,employee,week,rate:cents(rate),entries,...(sheet?{existing:{id:sheet.id,revision:sheet.draft_revision}}:{})})){
     if(!sheet){setTimes(blankTimes());setRate('');form.reset();}
     form.closest('details')?.removeAttribute('open');
   }
 }}>
  <fieldset disabled={busy} className="min-w-0 space-y-4">
   <div className="grid gap-3 sm:grid-cols-2">
    <label>Staff member<select disabled={!!sheet} defaultValue={sheet?.employee_user_id} className={field} name="employee" required><option value="">Select staff</option>{staff.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Week starting Monday<input className={field} readOnly={!!sheet} type="date" value={week} required onChange={e=>setWeek(monday(e.target.value))}/></label>
   </div>
   <BillTo customers={customers} customerId={sheet?.customer_id??null}/>
   <p className="text-sm text-char/70">Save a draft after clocking in. Use Resume draft to add clock-out later. Leave both times blank on days off. An earlier clock-out means the next day.</p>
   <div className="overflow-hidden rounded-xl border border-tan">
    <div className="hidden grid-cols-[1.5fr_1fr_1fr_0.8fr] gap-3 bg-cream p-3 text-sm font-semibold text-forest md:grid">
     <span>Date</span><span>Clock in</span><span>Clock out</span><span>Hours worked</span>
    </div>
    {summary.days.map((d,i)=><div key={i} className="grid grid-cols-2 items-center gap-2 border-t border-tan p-3 first:border-0 md:grid-cols-[1.5fr_1fr_1fr_0.8fr] md:gap-3">
     <label className="col-span-2 flex min-w-0 items-center gap-2 md:col-span-1">
      <span className="w-10 shrink-0 font-semibold text-forest">{weekdays[i]}</span>
      <input readOnly={!!sheet} type="date" aria-label={weekdays[i]+' date'} className={input} required value={d.date} onChange={e=>setWeek(monday(e.target.value))}/>
     </label>
     <label className="min-w-0"><span className="text-xs md:sr-only">Clock in</span>
      <input type="time" className={input} aria-label={weekdays[i]+' clock in'} value={d.clockIn} onChange={e=>change(i,'clockIn',e.target.value)}/>
     </label>
     <label className="min-w-0"><span className="text-xs md:sr-only">Clock out</span>
      <input type="time" className={input} aria-label={weekdays[i]+' clock out'} value={d.clockOut} onChange={e=>change(i,'clockOut',e.target.value)}/>
     </label>
     <output className="col-span-2 text-sm font-semibold tabular-nums text-pine md:col-span-1">
      {d.issue?<span className="text-destructive">{d.issue}</span>:d.open?'Clocked in':d.minutes?durationLabel(d.minutes):'—'}
      {d.overnight&&<small className="block">Next day</small>}
     </output>
    </div>)}
   </div>
   <div className="grid items-center gap-4 rounded-xl bg-cream p-4 sm:grid-cols-3">
    <label className="text-sm font-semibold">Hourly rate ($)<input className={field} type="number" min="0.01" max="1000000" step="0.01" value={rate} onChange={e=>setRate(e.target.value)}/></label>
    <div>Weekly hours<strong className="block text-lg">{durationLabel(summary.minutes)}</strong></div>
    <div aria-live="polite">{summary.hasOpen?'Completed shifts':'Total owed'}<strong className="block text-xl text-forest">{summary.error||!cents(rate)?'—':formatMoney(summary.total)}</strong></div>
   </div>
   <div className="flex flex-wrap gap-3">
    <Button type="submit" value="draft" disabled={busy||!!summary.error}>Save draft</Button>
    <Button type="submit" value="submit" variant="outline" disabled={busy||!!summary.error||summary.hasOpen||!summary.total}>Submit week</Button>
   </div>
  </fieldset>
 </form>
}
function DailyDetails({sheet}:{sheet:Sheet}){
 if(!Array.isArray(sheet.daily_entries)||!sheet.daily_entries.length)return null;
 const entries=sheet.daily_entries;
 return <details className="mt-3 text-sm">
  <summary className="cursor-pointer font-semibold text-pine">Daily hours</summary>
  {weekdays.map((label,i)=>{
    const date=shiftDay(sheet.week_start,i);
    const day=entries.find(d=>d.date===date);
    return <div key={date} className="flex flex-wrap justify-between gap-2 border-b border-tan py-2">
     <span>{label} · {formatDate(date)}</span>
     <span>{day?.clockIn&&day.clockOut?day.clockIn+' – '+day.clockOut:day?.clockIn?day.clockIn+' · Clocked in':'—'}</span>
     <strong>{day?.hours?durationLabel(Math.round(Number(day.hours)*60)):'—'}</strong>
     {day?.notes&&<p className="w-full break-words">{day.notes}</p>}
    </div>
  })}
 </details>
}

export function Timesheets({userId,data,refresh}:{userId:string;data:WorkspaceData;refresh:()=>Promise<unknown>}){
 const request=useServerFn(weeklyBilling);
 const list=useQuery({queryKey:['weekly-billing',userId],queryFn:()=>request({data:{kind:'list'}})});
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 async function run(input:Parameters<typeof request>[0]['data'],msg:string){
   if(busy)return;
   setBusy(true);setNotice('');
   try{
    await request({data:input});
    setNotice(msg);
    await Promise.all([list.refetch(),refresh()]).catch(()=>setNotice(msg+' Refresh the office to see the latest records.'));
    return true;
   }catch(e){setNotice(e instanceof Error?e.message:'Refresh and check the timesheet.');await list.refetch();return false;}
   finally{setBusy(false)}
 }
 return <Panel title="Timesheets" description="Select a customer and enter daily hours. Approval creates one invoice for the full amount.">
  <details className="rounded-xl border border-tan p-4">
   <summary className="cursor-pointer font-semibold text-pine">New weekly timesheet</summary>
   <WeeklyForm customers={data.customers} busy={busy} staff={list.data?.staff??[]} submit={input=>run(input,input.draft?'Draft saved. Use Resume draft below to continue.':'Week submitted for approval.')}/>
  </details>
  <div className="my-3 flex flex-wrap items-center gap-3"><Button variant="outline" disabled={busy} onClick={()=>void list.refetch()}>Refresh timesheets</Button>
   <p role="status">{busy?'Saving…':notice|| (list.isError?'Unable to load timesheets.':list.isPending?'Loading…':'')}</p></div>
  <DeletedRecords table="timesheets" userId={userId} refresh={refresh}/>
  {list.data?.sheets.map((t:Sheet)=>{
   const details={id:t.id,name:t.employee_name,hours:Number(t.hours),rate:t.hourly_rate_cents,week:t.week_start};
   const total=t.worked_minutes==null?Math.round(details.hours*details.rate+1e-7):Math.round(t.worked_minutes*details.rate/60);
   const ids=t.invoice_id?[t.invoice_id]:list.data?.links.filter(x=>x.timesheet_id===t.id).map(x=>x.invoice_id)||[];
   return <article key={t.id} className="my-3 rounded-xl border border-tan p-4">
    <div className="flex flex-wrap justify-between gap-2 font-semibold text-forest"><h3>{details.name} · Week of {formatDate(details.week)}</h3><span>{details.rate?formatMoney(total):"Rate not entered"}</span></div>
    <p className="text-sm">{t.worked_minutes==null?details.hours+" hours":durationLabel(t.worked_minutes)}{details.rate?` × ${formatMoney(details.rate)}`:""} · {t.status}</p>
    {t.customer_id&&<p className="mt-2 font-semibold">Customer · {data.customers.find(c=>c.id===t.customer_id)?.name}</p>}
    <DailyDetails sheet={t}/>
    <div className="mt-3"><DeleteRecord table="timesheets" userId={userId} refresh={refresh} id={t.id}
     label={`${details.name} · Week of ${formatDate(details.week)} · ${formatMoney(total)}`}
     note={ids.length?"This timesheet has already been invoiced.":undefined}/></div>
    {!ids.length&&t.status==='draft'&&<details className="mt-3" key={t.draft_revision}>
      <summary className="cursor-pointer font-semibold text-pine">Resume draft</summary>
      <WeeklyForm customers={data.customers} sheet={t} busy={busy} staff={list.data?.staff??[]} submit={input=>run(input,input.draft?'Draft saved.':'Week submitted for approval.')}/>
    </details>}
    {ids.map(id=>{const invoice=data.invoices.find(i=>i.id===id);return <div key={id} className="mt-2 flex flex-wrap gap-3">
     {invoice&&<span>#{invoice.number} · {invoice.title}</span>}{invoice?<DocumentLink kind="invoice" id={id}/>:<span>Invoice unavailable. Check Deleted invoices to restore it.</span>}</div>})}
    {!ids.length&&(t.status==='submitted'||t.status==='approved')&&
     <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={e=>{
       e.preventDefault();
       const customerId=t.customer_id||String(new FormData(e.currentTarget).get('customerId')||'');
       if(!customerId){setNotice('Select a customer to invoice.');return;}
       void run({kind:'invoice',id:t.id,customerId,revision:t.draft_revision,total,status:t.status==='approved'?'approved':'submitted'},
         'Invoice created. Open Invoices to print or record payment.');
     }}>
       {!t.customer_id&&<BillTo customers={data.customers} customerId={null}/>}
       <Button disabled={busy} type="submit">{t.status==='approved'?'Create invoice':'Approve & create invoice'} · {formatMoney(total)}</Button>
     </form>}
   </article>
  })}
 </Panel>
}
