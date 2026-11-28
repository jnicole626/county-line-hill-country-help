
create type public.app_role as enum ('staff');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.staff_emails (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.staff_emails to service_role;
alter table public.staff_emails enable row level security;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid unique,
  name text not null,
  phone text,
  email text,
  address text,
  notes text
);
create index customers_email_idx on public.customers (lower(email));
grant select, insert, update, delete on public.customers to authenticated;
grant all on public.customers to service_role;
alter table public.customers enable row level security;
create policy "Staff or owner read customers" on public.customers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'staff')));
create policy "Staff insert customers" on public.customers for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff update customers" on public.customers for update to authenticated
  using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff delete customers" on public.customers for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')));

create or replace function public.my_customer_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.customers where user_id = auth.uid()
$$;
revoke execute on function public.my_customer_ids() from public, anon;
grant execute on function public.my_customer_ids() to authenticated, service_role;

create table public.estimates (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity (start with 1001),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  booking_request_id uuid references public.booking_requests(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined')),
  issue_date date not null default current_date,
  title text not null default '',
  line_items jsonb not null default '[]'::jsonb,
  tax_rate numeric(5,3) not null default 0,
  deposit_percent integer not null default 50,
  notes text,
  signed_name text,
  signed_at timestamptz
);
create index estimates_customer_idx on public.estimates (customer_id, created_at desc);
create index estimates_booking_idx on public.estimates (booking_request_id);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  estimate_id uuid references public.estimates(id) on delete set null,
  title text not null,
  scheduled_date date not null,
  time_window text not null default 'Morning',
  status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed','cancelled')),
  notes text
);
create index jobs_customer_idx on public.jobs (customer_id, scheduled_date);
create index jobs_estimate_idx on public.jobs (estimate_id);
create index jobs_date_idx on public.jobs (scheduled_date);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity (start with 2001),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  estimate_id uuid references public.estimates(id) on delete set null,
  issue_date date not null default current_date,
  title text not null default '',
  line_items jsonb not null default '[]'::jsonb,
  tax_rate numeric(5,3) not null default 0,
  notes text
);
create index invoices_customer_idx on public.invoices (customer_id, created_at desc);
create index invoices_job_idx on public.invoices (job_id);
create index invoices_estimate_idx on public.invoices (estimate_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  estimate_id uuid references public.estimates(id) on delete set null,
  kind text not null default 'payment' check (kind in ('deposit','payment')),
  amount_cents integer not null check (amount_cents > 0),
  method text not null check (method in ('cash','check','card','other')),
  paid_on date not null default current_date,
  note text
);
create index payments_customer_idx on public.payments (customer_id, paid_on desc);
create index payments_invoice_idx on public.payments (invoice_id);
create index payments_estimate_idx on public.payments (estimate_id);

create table public.appointment_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  service text not null,
  preferred_date date not null,
  time_window text not null,
  notes text,
  status text not null default 'new' check (status in ('new','scheduled','declined'))
);
create index appointment_requests_customer_idx on public.appointment_requests (customer_id, created_at desc);

grant select, insert, update, delete on public.estimates, public.jobs, public.invoices, public.payments, public.appointment_requests to authenticated;
grant all on public.estimates, public.jobs, public.invoices, public.payments, public.appointment_requests to service_role;
alter table public.estimates enable row level security;
alter table public.jobs enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.appointment_requests enable row level security;

-- estimates: customers see non-draft ones
create policy "Staff or owner read estimates" on public.estimates for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or (status <> 'draft' and customer_id in (select public.my_customer_ids())));
create policy "Staff insert estimates" on public.estimates for insert to authenticated with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff update estimates" on public.estimates for update to authenticated using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff delete estimates" on public.estimates for delete to authenticated using ((select public.has_role((select auth.uid()), 'staff')));

create policy "Staff or owner read jobs" on public.jobs for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or customer_id in (select public.my_customer_ids()));
create policy "Staff insert jobs" on public.jobs for insert to authenticated with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff update jobs" on public.jobs for update to authenticated using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff delete jobs" on public.jobs for delete to authenticated using ((select public.has_role((select auth.uid()), 'staff')));

create policy "Staff or owner read invoices" on public.invoices for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or customer_id in (select public.my_customer_ids()));
create policy "Staff insert invoices" on public.invoices for insert to authenticated with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff update invoices" on public.invoices for update to authenticated using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff delete invoices" on public.invoices for delete to authenticated using ((select public.has_role((select auth.uid()), 'staff')));

create policy "Staff or owner read payments" on public.payments for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or customer_id in (select public.my_customer_ids()));
create policy "Staff insert payments" on public.payments for insert to authenticated with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff update payments" on public.payments for update to authenticated using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff delete payments" on public.payments for delete to authenticated using ((select public.has_role((select auth.uid()), 'staff')));

create policy "Staff or owner read requests" on public.appointment_requests for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or customer_id in (select public.my_customer_ids()));
create policy "Staff or owner add requests" on public.appointment_requests for insert to authenticated
  with check (((select public.has_role((select auth.uid()), 'staff')) or customer_id in (select public.my_customer_ids())) and status = 'new');
create policy "Staff update requests" on public.appointment_requests for update to authenticated using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff delete requests" on public.appointment_requests for delete to authenticated using ((select public.has_role((select auth.uid()), 'staff')));

-- website booking requests: staff can read and update
grant select, update on public.booking_requests to authenticated;
create policy "Staff read booking requests" on public.booking_requests for select to authenticated using ((select public.has_role((select auth.uid()), 'staff')));
create policy "Staff update booking requests" on public.booking_requests for update to authenticated using ((select public.has_role((select auth.uid()), 'staff'))) with check ((select public.has_role((select auth.uid()), 'staff')));

create policy "Staff read job photos" on storage.objects for select to authenticated
  using (bucket_id = 'job-photos' and (select public.has_role((select auth.uid()), 'staff')));

-- customer accepts their own sent estimate
create or replace function public.accept_estimate(_estimate_id uuid, _signed_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(_signed_name, ''))) < 2 then
    raise exception 'Please type your full name to sign';
  end if;
  update public.estimates
     set status = 'accepted', signed_name = left(trim(_signed_name), 120), signed_at = now()
   where id = _estimate_id and status = 'sent'
     and customer_id in (select id from public.customers where user_id = auth.uid());
  if not found then
    raise exception 'This estimate can no longer be accepted';
  end if;
end;
$$;
revoke execute on function public.accept_estimate(uuid, text) from public, anon;
grant execute on function public.accept_estimate(uuid, text) to authenticated;

-- link confirmed accounts to staff role or a customer record
create or replace function public.handle_confirmed_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is null then return new; end if;
  if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;
  if exists (select 1 from public.staff_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'staff') on conflict do nothing;
    return new;
  end if;
  update public.customers set user_id = new.id
   where id = (select id from public.customers where user_id is null and lower(email) = lower(new.email) order by created_at limit 1);
  if not found and not exists (select 1 from public.customers where user_id = new.id) then
    insert into public.customers (user_id, name, email)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)), new.email);
  end if;
  return new;
end;
$$;
revoke execute on function public.handle_confirmed_user() from public, anon, authenticated;

create trigger on_auth_user_confirmed_insert after insert on auth.users
  for each row execute function public.handle_confirmed_user();
create trigger on_auth_user_confirmed_update after update of email_confirmed_at on auth.users
  for each row execute function public.handle_confirmed_user();
