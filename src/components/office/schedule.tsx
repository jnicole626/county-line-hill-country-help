import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, TIME_WINDOWS } from "@/lib/documents";
import type { Job, WorkspaceData } from "@/lib/office-types";
import { JobForm } from "./jobs";
import { localToday } from "./validation";
import { Panel, Modal, Status, customerName } from "./shared";

function calendarMonth(selected: string) {
  const [year, month] = selected.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const length = new Date(year, month, 0).getDate();
  const start = first.getDay();
  const cells = Array.from({length: Math.ceil((start + length) / 7) * 7}, (_, i) => {
    const day = i - start + 1;
    return day < 1 || day > length ? null : selected.slice(0, 8) + String(day).padStart(2, "0");
  });
  const move = (offset: number) => {
    const next = new Date(year, month - 1 + offset, 1);
    return next.getFullYear() + "-" + String(next.getMonth()+1).padStart(2,"0") + "-01";
  };
  return {cells, move, label:first.toLocaleDateString("en-US",{month:"long",year:"numeric"})};
}

const slot = (job: Job) => {
  const index = TIME_WINDOWS.findIndex(w => w === job.time_window);
  return index < 0 ? TIME_WINDOWS.length : index;
};

export function ScheduleTab({data, refresh}:{data:WorkspaceData; refresh:()=>Promise<unknown>}) {
  const today = localToday();
  const [selected, select] = useState(today);
  const [edit, setEdit] = useState<Job | "new" | null>(null);
  const {cells,move,label} = calendarMonth(selected);
  const byDate = new Map<string,Job[]>();
  for (const job of [...data.jobs].sort((a,b)=>slot(a)-slot(b))) {
    const group = byDate.get(job.scheduled_date) ?? [];
    group.push(job);
    byDate.set(job.scheduled_date,group);
  }
  const jobs = byDate.get(selected) ?? [];
  return (
    <Panel title="Schedule" description="Select a date to view or schedule jobs."
      action={<Button disabled={!data.customers.length} onClick={()=>setEdit("new")}>
        <Plus className="h-4 w-4"/>Schedule job
      </Button>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 aria-live="polite" className="font-display text-xl font-semibold text-forest">{label}</h3>
        <div className="flex gap-1">
          <Button size="icon" variant="outline" aria-label="Previous month" onClick={()=>select(move(-1))}><ChevronLeft/></Button>
          <Button variant="outline" onClick={()=>select(today)}>Today</Button>
          <Button size="icon" variant="outline" aria-label="Next month" onClick={()=>select(move(1))}><ChevronRight/></Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-tan bg-tan">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>
          <div key={d} className="bg-cream py-2 text-center text-xs font-semibold text-forest">{d}</div>)}
        {cells.map((date,i)=>{
          if(!date) return <div key={i} className="bg-cream"/>;
          const items = byDate.get(date) ?? [];
          const active = date===selected;
          return <button type="button" key={date} onClick={()=>select(date)} aria-pressed={active}
            aria-current={date===today?"date":undefined} aria-label={formatDate(date)+", "+items.length+" jobs"}
            className={"flex min-h-16 min-w-0 flex-col items-center gap-1 p-1 text-sm focus-visible:outline-offset-[-3px] sm:min-h-24 sm:items-start sm:p-2 "+
              (active?"bg-forest text-white":"bg-surface text-forest hover:bg-cream")}>
            <span className={"flex h-6 w-6 items-center justify-center rounded-full font-semibold "+(date===today?"bg-gold text-forest":"")}>{Number(date.slice(-2))}</span>
            {items.length>0&&<span className="rounded-full bg-gold px-1.5 text-xs text-forest sm:hidden">{items.length}</span>}
            {items.slice(0,2).map(j=><span key={j.id} title={j.title+" · "+j.time_window}
              className={"hidden w-full truncate rounded px-1 py-0.5 text-left text-xs sm:block "+
                (j.status==="cancelled"?"bg-cream text-char line-through":j.status==="completed"?"bg-cream text-char":"bg-gold text-forest")}>{j.title}</span>)}
            {items.length>2&&<span className="hidden text-xs sm:block">+{items.length-2} more</span>}
          </button>;
        })}
      </div>
      <div className="mt-5 space-y-3" aria-live="polite">
        <h3 className="font-semibold text-forest">{formatDate(selected)} · {jobs.length} {jobs.length===1?"job":"jobs"}</h3>
        {jobs.length===0&&<p className="text-sm">No jobs scheduled for this date.</p>}
        {jobs.map(j=><div key={j.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tan p-4">
          <div className="min-w-0 break-words">
            <p className="text-sm text-pine">{j.time_window}</p>
            <h4 className="font-semibold">{j.title}</h4>
            <p>{customerName(j.customer_id,data.customers)}</p>
            {j.notes&&<p className="mt-2 whitespace-pre-wrap text-sm">{j.notes}</p>}
          </div>
          <Status value={j.status}/>
          <Button size="sm" variant="outline" onClick={()=>setEdit(j)}>Edit job</Button>
        </div>)}
      </div>
      {edit&&<Modal title={edit==="new"?"Schedule job":"Update job"} onClose={()=>setEdit(null)}>
        <JobForm data={data} initialDate={selected} {...(edit==="new"?{}:{job:edit})}
          onCancel={()=>setEdit(null)} onSaved={async saved=>{
            select(saved.scheduled_date);
            setEdit(null);
            await refresh();
          }}/>
      </Modal>}
    </Panel>
  );
}
