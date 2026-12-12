create table if not exists public.service_inspections (
 id uuid primary key default gen_random_uuid(),
 report_no text not null unique,
 inspection_date date not null,
 company_name text not null,
 customer_name text,
 phone text,
 email text,
 location text,
 technician_name text,
 machine_make text,
 machine_model text,
 serial_number text,
 capacity text,
 machine_status text not null default 'Running',
 checklist jsonb not null default '{}'::jsonb,
 fault_observations text,
 recommendations text,
 summary text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists service_inspections_company_idx on public.service_inspections (company_name);
create index if not exists service_inspections_date_idx on public.service_inspections (inspection_date desc);
alter table public.service_inspections enable row level security;
revoke all on public.service_inspections from anon;
grant select, insert, update on public.service_inspections to authenticated;
drop policy if exists "SWEKSHA admin manages service inspections" on public.service_inspections;
create policy "SWEKSHA admin manages service inspections" on public.service_inspections
 for all to authenticated using (lower(coalesce(auth.jwt()->>'email','')) = 'kamatrajukumar2000@gmail.com')
 with check (lower(coalesce(auth.jwt()->>'email','')) = 'kamatrajukumar2000@gmail.com');

create table if not exists public.service_quotations (
 id uuid primary key default gen_random_uuid(),
 quote_no text not null unique,
 quote_date date not null,
 valid_until date,
 company_name text not null,
 customer_name text,
 phone text,
 email text,
 location text,
 machine_model text,
 scope_items jsonb not null default '[]'::jsonb,
 scope_details text,
 line_items jsonb not null default '{}'::jsonb,
 subtotal numeric(14,2) not null default 0,
 tax_amount numeric(14,2) not null default 0,
 total_amount numeric(14,2) not null default 0,
 terms text,
 quotation_status text not null default 'draft',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists service_quotations_company_idx on public.service_quotations (company_name);
create index if not exists service_quotations_date_idx on public.service_quotations (quote_date desc);
alter table public.service_quotations enable row level security;
revoke all on public.service_quotations from anon;
grant select, insert, update on public.service_quotations to authenticated;
drop policy if exists "SWEKSHA admin manages service quotations" on public.service_quotations;
create policy "SWEKSHA admin manages service quotations" on public.service_quotations
 for all to authenticated using (lower(coalesce(auth.jwt()->>'email','')) = 'kamatrajukumar2000@gmail.com')
 with check (lower(coalesce(auth.jwt()->>'email','')) = 'kamatrajukumar2000@gmail.com');
