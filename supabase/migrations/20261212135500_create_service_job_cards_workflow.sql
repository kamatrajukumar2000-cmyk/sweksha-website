-- SWEKSHA Service Job Cards workflow
create table if not exists public.service_job_cards (
  id uuid primary key default gen_random_uuid(),
  job_no text not null unique,
  created_date date not null default current_date,
  company_name text not null,
  customer_name text,
  phone text,
  email text,
  location text,
  machine_make text,
  machine_model text,
  serial_number text,
  issue_summary text not null,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  job_status text not null default 'new' check (job_status in ('new','inspection_scheduled','inspected','quotation_pending','approved','technician_assigned','in_progress','on_hold','completed','cancelled')),
  assigned_technician text,
  scheduled_date date,
  inspection_id uuid references public.service_inspections(id) on delete set null,
  quotation_id uuid references public.service_quotations(id) on delete set null,
  estimated_amount numeric(12,2),
  final_amount numeric(12,2),
  payment_status text not null default 'not_invoiced' check (payment_status in ('not_invoiced','pending','part_paid','paid')),
  next_follow_up date,
  work_summary text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists service_job_cards_status_idx on public.service_job_cards(job_status);
create index if not exists service_job_cards_created_idx on public.service_job_cards(created_at desc);
create index if not exists service_job_cards_followup_idx on public.service_job_cards(next_follow_up);
alter table public.service_job_cards enable row level security;
revoke all on public.service_job_cards from anon;
grant select, insert, update on public.service_job_cards to authenticated;
drop policy if exists "SWEKSHA admin manages service job cards" on public.service_job_cards;
create policy "SWEKSHA admin manages service job cards"
on public.service_job_cards for all to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'kamatrajukumar2000@gmail.com')
with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'kamatrajukumar2000@gmail.com');
