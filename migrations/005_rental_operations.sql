create table if not exists managed_listings (
  slug text primary key,
  payload text not null,
  status text not null default 'available',
  updated_at timestamptz not null default now()
);

create table if not exists applications (
  id text primary key,
  customer_id text not null references customers (id),
  listing_slug text not null,
  listing_title text not null,
  status text not null default 'submitted',
  desired_move_in text not null,
  legal_name text not null,
  email text not null,
  phone text not null,
  current_address text not null,
  occupants integer not null,
  pets text,
  employer text not null,
  monthly_income integer not null,
  rental_history text not null,
  references_note text,
  additional text,
  owner_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists availability_days (
  listing_slug text not null,
  day text not null,
  kind text not null,
  primary key (listing_slug, day, kind)
);

create table if not exists bookings (
  id text primary key,
  customer_id text not null references customers (id),
  listing_slug text not null,
  listing_title text not null,
  kind text not null,
  day text not null,
  time_label text not null,
  status text not null default 'requested',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists payments (
  id text primary key,
  customer_id text not null references customers (id),
  listing_slug text not null,
  listing_title text not null,
  purpose text not null,
  amount_cents integer not null,
  currency text not null default 'usd',
  status text not null,
  stripe_session_id text,
  stripe_payment_intent text,
  description text not null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists contact_messages (
  id text primary key,
  customer_id text references customers (id),
  name text not null,
  email text not null,
  phone text,
  listing_slug text,
  subject text not null,
  body text not null,
  status text not null default 'new',
  email_notified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists applications_customer_idx on applications (customer_id, created_at);
create index if not exists applications_listing_idx on applications (listing_slug, status);
create index if not exists bookings_customer_idx on bookings (customer_id, created_at);
create index if not exists bookings_listing_idx on bookings (listing_slug, day);
create index if not exists payments_customer_idx on payments (customer_id, created_at);
create index if not exists payments_session_idx on payments (stripe_session_id);
create index if not exists contact_messages_created_idx on contact_messages (created_at);
