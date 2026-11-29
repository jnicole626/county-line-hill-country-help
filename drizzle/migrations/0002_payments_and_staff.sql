-- Additive migration. Apply only to the existing County Line Lovable database.
insert into public.staff_emails (email) values
 ('jennrequenes@co-line-prop.com'), ('jeremyrequenes@co-line-prop.com')
on conflict (email) do nothing;
insert into public.user_roles (user_id, role)
 select id, 'staff'::public.app_role from auth.users
 where email_confirmed_at is not null and lower(email) in
 ('jennrequenes@co-line-prop.com', 'jeremyrequenes@co-line-prop.com')
on conflict (user_id, role) do nothing;

alter table public.payments add column provider_payment_id text;
alter table public.payments add column receipt_status text not null default 'pending'
 check (receipt_status in ('pending','sending','sent','failed'));
alter table public.payments add column receipt_error text;
alter table public.payments add column receipt_sent_at timestamptz;
alter table public.payments add column receipt_email_id text;
alter table public.payments add column receipt_claimed_at timestamptz;
alter table public.payments add column receipt_payload jsonb;
alter table public.payments add column receipt_requested_at timestamptz;
create unique index payments_provider_payment_unique on public.payments(provider_payment_id)
 where provider_payment_id is not null;
-- All payment posting now goes through validated, idempotent server functions.
revoke insert, update, delete on public.payments from authenticated;

create table public.card_checkout_attempts (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 created_by uuid not null,
 customer_id uuid not null references public.customers(id),
 document_type text not null check (document_type in ('invoice','estimate')),
 document_id uuid not null,
 amount_cents integer not null check (amount_cents >= 50),
 session_id text unique,
 payment_id uuid references public.payments(id),
 status text not null default 'pending' check (status in ('pending','paid','expired'))
);
alter table public.card_checkout_attempts enable row level security;
grant all on public.card_checkout_attempts to service_role;

create table public.processed_payment_events (
 event_id text primary key,
 processed_at timestamptz not null default now()
);
alter table public.processed_payment_events enable row level security;
grant all on public.processed_payment_events to service_role;

-- Serializes payment posting on the actual document and validates related records.
create or replace function public.record_portal_payment(
 _id uuid, _customer_id uuid, _invoice_id uuid, _estimate_id uuid,
 _amount_cents integer, _method text, _paid_on date, _note text,
 _provider_payment_id text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
 p public.payments%rowtype;
 i public.invoices%rowtype;
 e public.estimates%rowtype;
 subtotal bigint; total bigint; paid bigint; first_invoice uuid;
begin
 if _amount_cents <= 0 or _amount_cents > 100000000 then raise exception 'Invalid payment amount'; end if;
 if _method not in ('cash','check','card') then raise exception 'Unsupported payment method'; end if;
 if _method = 'card' and _provider_payment_id is null then raise exception 'Unconfirmed card payment'; end if;
 if _method <> 'card' and _provider_payment_id is not null then raise exception 'Invalid payment reference'; end if;
 if _paid_on > (now() at time zone 'America/Chicago')::date then raise exception 'Payment date cannot be in the future'; end if;
 if _invoice_id is null and _estimate_id is null then raise exception 'Select an invoice or estimate'; end if;
 -- Prevent simultaneous same-customer postings and coordinate duplicate retries.
 perform id from public.customers where id = _customer_id for update;
 if not found then raise exception 'Customer not found'; end if;
 select * into p from public.payments where id = _id or
  (_provider_payment_id is not null and provider_payment_id = _provider_payment_id) limit 1;
 if found then
  if p.customer_id <> _customer_id or p.amount_cents <> _amount_cents or p.method <> _method
    or p.invoice_id is distinct from _invoice_id or p.estimate_id is distinct from _estimate_id then
   raise exception 'Payment reference already used for a different payment';
  end if;
  return to_jsonb(p);
 end if;
 if _invoice_id is not null then
  select * into i from public.invoices where id = _invoice_id for update;
  if not found or i.customer_id <> _customer_id then raise exception 'Invoice/customer mismatch'; end if;
  if _estimate_id is distinct from i.estimate_id then raise exception 'Invoice/estimate mismatch'; end if;
  select coalesce(sum(round((v->>'priceCents')::numeric * (v->>'qty')::numeric)),0)
   into subtotal from jsonb_array_elements(i.line_items) v;
  total := subtotal + round(subtotal * i.tax_rate / 100);
  if i.estimate_id is not null then
   select id into first_invoice from public.invoices where estimate_id = i.estimate_id
    order by created_at,id limit 1;
  end if;
  select coalesce(sum(amount_cents),0) into paid from public.payments where customer_id = _customer_id
   and (invoice_id = i.id or (invoice_id is null and estimate_id = i.estimate_id and first_invoice = i.id));
 else
  select * into e from public.estimates where id = _estimate_id for update;
  if not found or e.customer_id <> _customer_id then raise exception 'Estimate/customer mismatch'; end if;
  if e.status <> 'accepted' then raise exception 'Please accept the estimate before paying the deposit'; end if;
  if exists(select 1 from public.invoices where estimate_id = e.id) then
   raise exception 'This estimate has been invoiced; record payment against its invoice';
  end if;
  select coalesce(sum(round((v->>'priceCents')::numeric * (v->>'qty')::numeric)),0)
   into subtotal from jsonb_array_elements(e.line_items) v;
  total := round((subtotal + round(subtotal * e.tax_rate / 100)) * e.deposit_percent / 100);
  select coalesce(sum(amount_cents),0) into paid from public.payments where estimate_id = e.id;
 end if;
 -- Successful card charges must always be reconciled, even if balance changed after checkout.
 -- Manual payments cannot exceed the outstanding balance.
 if _method <> 'card' and _amount_cents > greatest(0,total-paid) then
  raise exception 'Payment exceeds the outstanding balance';
 end if;
 insert into public.payments(id,customer_id,invoice_id,estimate_id,kind,amount_cents,method,paid_on,note,provider_payment_id)
 values(_id,_customer_id,_invoice_id,_estimate_id,
  case when _invoice_id is null then 'deposit' else 'payment' end,
  _amount_cents,_method,_paid_on,left(_note,1000),_provider_payment_id)
 returning * into p;
 return to_jsonb(p);
end;
$$;
revoke execute on function public.record_portal_payment(uuid,uuid,uuid,uuid,integer,text,date,text,text) from public,anon,authenticated;
grant execute on function public.record_portal_payment(uuid,uuid,uuid,uuid,integer,text,date,text,text) to service_role;

-- Receipt delivery is an outbox state, separate from the immutable payment amount.
create or replace function public.claim_payment_receipt(_payment_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.payments%rowtype;
begin
 update public.payments set receipt_status='sending',receipt_claimed_at=now(),receipt_error=null
 where id=_payment_id and receipt_status <> 'sent' and
  (receipt_status <> 'sending' or receipt_claimed_at < now()-interval '10 minutes')
 returning * into p;
 if not found then return null; end if;
 return to_jsonb(p);
end;
$$;
revoke execute on function public.claim_payment_receipt(uuid) from public,anon,authenticated;
grant execute on function public.claim_payment_receipt(uuid) to service_role;

-- Guard staff-entered document amounts and relationships, even outside the UI.
create or replace function public.validate_office_document()
returns trigger language plpgsql set search_path = public as $$
declare item jsonb;
begin
 if new.tax_rate < 0 or new.tax_rate > 100 then raise exception 'Invalid tax rate'; end if;
 if jsonb_typeof(new.line_items) <> 'array' then raise exception 'Line items must be a list'; end if;
 for item in select * from jsonb_array_elements(new.line_items) loop
  if not (item ? 'priceCents' and item ? 'qty') or
   jsonb_typeof(item->'priceCents') <> 'number' or jsonb_typeof(item->'qty') <> 'number' or
   (item->>'priceCents')::numeric < 0 or (item->>'priceCents')::numeric > 100000000 or
   (item->>'priceCents')::numeric <> trunc((item->>'priceCents')::numeric) or
   (item->>'qty')::numeric <= 0 or (item->>'qty')::numeric > 100000 then
    raise exception 'Invalid line item';
  end if;
 end loop;
 if tg_table_name = 'estimates' then
  if new.deposit_percent <> 50 then raise exception 'The deposit is 50 percent'; end if;
 else
  if new.estimate_id is not null and not exists(
   select 1 from public.estimates where id=new.estimate_id and customer_id=new.customer_id
  ) then raise exception 'Invoice/estimate customer mismatch'; end if;
  if new.job_id is not null and not exists(
   select 1 from public.jobs where id=new.job_id and customer_id=new.customer_id
  ) then raise exception 'Invoice/job customer mismatch'; end if;
 end if;
 return new;
end;
$$;
create trigger validate_estimate_document before insert or update on public.estimates
 for each row execute function public.validate_office_document();
create trigger validate_invoice_document before insert or update on public.invoices
 for each row execute function public.validate_office_document();

-- Staff authorization requires an approved, verified account as well as its role.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
 select exists(select 1 from public.user_roles r join auth.users u on u.id=r.user_id
 where r.user_id=_user_id and r.role=_role and u.email_confirmed_at is not null
 and lower(u.email) in ('jennrequenes@co-line-prop.com','jeremyrequenes@co-line-prop.com'))
$$;
