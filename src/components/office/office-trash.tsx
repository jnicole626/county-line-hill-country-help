import {useState,useRef} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {Trash2} from 'lucide-react';
import {officeTrash} from '@/lib/office-trash.functions';
import {Button} from '@/components/ui/button';
import {Modal} from './shared';

type Props={table:'timesheets'|'invoices';userId:string;refresh:()=>Promise<unknown>};
type Change={id:string;label:string;restore?:boolean;note?:string};
function Action({table,userId,refresh,id,label,restore=false,note}:Props&Change){
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const lock=useRef(false);
 const client=useQueryClient();
 const request=useServerFn(officeTrash);
 const verb=restore?'Restore':'Delete';
 const noun=table==='invoices'?'invoice':'timesheet';
 async function save(){
   if(lock.current)return;
   lock.current=true;setBusy(true);setError('');
   try{
     await request({data:{table,change:{id,restore}}});
     await Promise.all([refresh(),client.invalidateQueries({queryKey:['trash',userId,table]}),
        client.invalidateQueries({queryKey:['weekly-billing',userId]})]);
     setOpen(false);
   }catch(e){setError(e instanceof Error?e.message:'Refresh to check the record.');}
   finally{lock.current=false;setBusy(false)}
 }
 return <>
  <Button type="button" size="sm" variant="outline" className={restore?'':'text-destructive'} onClick={()=>{setOpen(true);setError('')}}>
   {!restore&&<Trash2 className="h-4 w-4"/>}{verb} {noun}
  </Button>
  {open&&<Modal title={verb+' '+noun+'?'} description={label} onClose={()=>{if(!busy)setOpen(false)}}>
    <p>{restore?'This record will return to the active list.': 'You can restore this record from Deleted '+table+'.'}</p>
    <p>{table==='invoices'?(restore?'The invoice and any outstanding balance will be visible again.':'The invoice will leave the customer account and outstanding totals. Payments and timesheets stay on file.'):'Linked invoices and payments stay unchanged.'}</p>
    {note&&<p className="font-semibold">{note}</p>}
    {error&&<p role="alert">{error}</p>}
    <div className="flex gap-3"><Button variant="outline" disabled={busy} onClick={()=>setOpen(false)}>Cancel</Button>
     <Button disabled={busy} variant={restore?'default':'destructive'} onClick={()=>void save()}>{busy?'Saving…':verb+' '+noun}</Button></div>
  </Modal>}
 </>
}
export {Action as DeleteRecord};
export function DeletedRecords(props:Props){
 const [open,setOpen]=useState(false);
 const request=useServerFn(officeTrash);
 const query=useQuery({queryKey:['trash',props.userId,props.table],enabled:open,queryFn:()=>request({data:{table:props.table}})});
 return <details className="my-4 rounded-xl border border-tan p-3" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary className="cursor-pointer text-sm font-semibold text-pine">Deleted {props.table}</summary>
  {query.isError?'Unable to load deleted records.':query.isPending?'Loading…':query.data.length===0?'No deleted records.':
    query.data.map(item=><div key={item.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-tan pt-3">
      <span>{item.label}</span><Action {...props} {...item} restore/>
    </div>)}
 </details>
}
