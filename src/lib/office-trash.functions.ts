import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const officeTrash = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
 .inputValidator((v:unknown)=>z.object({
   table:z.enum(['invoices','timesheets']),
   change:z.object({id:z.string().uuid(),restore:z.boolean()}).optional()
 }).parse(v))
 .handler(async({data,context})=>{
   const {adminDb,isAuthorizedStaff}=await import('./payments.server');
   const db=adminDb();
   if(!await isAuthorizedStaff(db,context.userId)) throw new Error('Office access required.');
   if(data.change){
     const {id,restore}=data.change;
     const q=db.from(data.table).update({deleted_at:restore?null:new Date().toISOString(),
       deleted_by:restore?null:context.userId}).eq('id',id);
     const result=await (restore?q.not('deleted_at','is',null):q.is('deleted_at',null)).select('id').single();
     if(result.error) throw new Error('Could not confirm the change. Refresh the list to check the record.');
     return [];
   }
   const fields=data.table==='invoices'?'id,number,title,deleted_at':'id,employee_name,week_start,deleted_at';
   const result=await db.from(data.table).select(fields).not('deleted_at','is',null).order('deleted_at',{ascending:false});
   if(result.error) throw new Error('Unable to load deleted records.');
   return (result.data as unknown as {id:string;number:number;title:string;employee_name:string;week_start:string}[]).map(x=>({
    id:x.id,label:data.table==='invoices'?'Invoice #'+x.number+' · '+x.title:x.employee_name+' · Week of '+x.week_start
   }));
 });
