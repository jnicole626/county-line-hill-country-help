import { weeklyTime } from './weekly-time';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const id = z.string().uuid();
const week = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const amount = z.number().int().positive().max(100000000);
const hours = z.number().positive().max(168);
const action = z.discriminatedUnion('kind', [
  z.object({kind:z.literal('list')}),
  z.object({kind:z.literal('submit'), employee:id, week, rate:amount.or(z.literal(0)), draft:z.boolean().optional(),
    existing:z.object({id,revision:z.number().int().nonnegative()}).optional(), entries:z.array(z.object({date:week,clockIn:z.string(),clockOut:z.string(),notes:z.string().optional()})).length(7)}),
  z.object({kind:z.literal('approve'), id, hours, rate:amount, week, name:z.string()}),
  z.object({kind:z.literal('bill'), id, hours, rate:amount, week, name:z.string(),
    shares:z.array(z.object({customerId:id,cents:amount})).min(1).max(100)})
]);

export const weeklyBilling = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator((input:unknown)=>action.parse(input))
  .handler(async ({context,data})=>{
    const {adminDb,isAuthorizedStaff}=await import('./payments.server');
    const db=adminDb();
    if(!await isAuthorizedStaff(db,context.userId)) throw new Error('Office access required.');
    if(data.kind==='bill'){
      if(new Set(data.shares.map(s=>s.customerId)).size!==data.shares.length) throw new Error('Choose each customer once.');
      const {error}=await db.rpc('bill_week',{p_id:data.id,p_actor:context.userId,p_hours:data.hours,
        p_rate:data.rate,p_week:data.week,p_name:data.name,p_shares:data.shares});
      if(error) throw new Error('Could not bill this sheet. Refresh and check its approval and invoice status.');
      return null;
    }
    if(data.kind==='approve'){
      const {error}=await db.from('timesheets').update({status:'approved'}).eq('id',data.id)
        .eq('status','submitted').eq('week_start',data.week).eq('employee_name',data.name)
        .eq('hours',data.hours).eq('hourly_rate_cents',data.rate).is('invoice_id',null).select('id').single();
      if(error) throw new Error('Could not approve. Refresh the sheet first.');
      return null;
    }
    const roles=await db.from('user_roles').select('user_id').eq('role','staff');
    if(roles.error) throw new Error('Staff list unavailable.');
    const staff=await Promise.all(roles.data.map(async row=>{
      const {data:{user}}=await db.auth.admin.getUserById(row.user_id);
      return {id:String(row.user_id), name:String(user?.user_metadata?.full_name || user?.email || row.user_id)};
    }));
    if(data.kind==='submit'){
      const person=staff.find(p=>p.id===data.employee);
      if(!person || new Date(data.week+'T00:00:00Z').getUTCDay()!==1) throw new Error('Select a staff member and a Monday.');
      const result=weeklyTime(data.week,data.entries,data.rate);
      if(result.error) throw new Error(result.error);
      if(!data.draft && (result.hasOpen || !result.minutes || !result.total))
        throw new Error('Finish the times and rate to submit, or save the draft.');
      const daily_entries=result.days.map(({date,clockIn,clockOut,hours,notes})=>({date,clockIn,clockOut,hours,notes:notes??''}));
      const changes={daily_entries,worked_minutes:result.minutes||null,hours:result.hours,
        hourly_rate_cents:data.rate||null,status:data.draft?'draft':'submitted'};
      if(data.existing){
        const {error}=await db.from('timesheets').update({...changes,draft_revision:data.existing.revision+1})
          .eq('id',data.existing.id).eq('employee_user_id',person.id).eq('week_start',data.week)
          .eq('draft_revision',data.existing.revision).eq('status','draft').is('invoice_id',null)
          .select('id').single();
        if(error) throw new Error('This draft could not be saved. Refresh and reopen it to check for changes.');
      }else{
        const existing=await db.from('timesheets').select('id').eq('employee_user_id',person.id).eq('week_start',data.week);
        if(existing.error || existing.data.length) throw new Error('Check the existing timesheet below. Use Resume draft to continue it.');
        const {error}=await db.from('timesheets').insert({...changes,employee_user_id:person.id,employee_name:person.name,
          week_start:data.week,work_date:data.week,draft_revision:1});
        if(error) throw new Error('Could not save this week. Refresh the list to check for an existing sheet.');
      }
      return null;
    }
    const sheets=await db.from('timesheets').select('id,employee_user_id,draft_revision,employee_name,week_start,hours,hourly_rate_cents,status,invoice_id,daily_entries,worked_minutes').order('week_start',{ascending:false});
    const links=await db.from('timesheet_billings').select('timesheet_id,invoice_id,amount_cents,customer_id');
    if(sheets.error || links.error) throw new Error('Could not load weekly billing.');
    return {staff,sheets:sheets.data,links:links.data};
  });

export const staffNotes = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator((input:unknown)=>z.object({post:z.object({id,message:z.string().trim().min(1).max(5000)}).optional()}).parse(input))
  .handler(async({context,data})=>{
    const {adminDb,isAuthorizedStaff}=await import('./payments.server');
    const db=adminDb();
    if(!await isAuthorizedStaff(db,context.userId)) throw new Error('Office access required.');
    if(data.post){
      const {data:{user}}=await db.auth.admin.getUserById(context.userId);
      if(!user?.email) throw new Error('Sign in again.');
      const {error}=await db.from('staff_notes').upsert({...data.post,author_user_id:context.userId,
        author_email:user.email},{onConflict:'id',ignoreDuplicates:true});
      if(error) throw new Error('Could not save this note.');
    }
    const result=await db.from('staff_notes').select('id,created_at,author_email,message').order('created_at',{ascending:false});
    if(result.error) throw new Error('Could not refresh notes.');
    return result.data;
  });
