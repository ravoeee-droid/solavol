create table if not exists public.solavol_review_invitations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_reference text not null check (char_length(project_reference) between 1 and 100),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  customer_email text not null check (char_length(customer_email) between 3 and 254),
  scheduled_for timestamptz,
  provider_id uuid,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'cancelled')),
  feedback_score smallint check (feedback_score between 1 and 5),
  feedback_message text check (char_length(feedback_message) between 5 and 3000),
  feedback_callback boolean not null default false,
  feedback_at timestamptz,
  unique (project_reference, customer_email)
);

alter table public.solavol_review_invitations enable row level security;
revoke all on public.solavol_review_invitations from anon, authenticated;
grant select, insert, update on public.solavol_review_invitations to service_role;
