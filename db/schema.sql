create table if not exists users (
  id serial primary key,
  username text unique not null,
  password_hash text not null,
  role text not null check (role in ('admin', 'user')),
  enabled boolean not null default true,
  failed_logins int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id int not null references users on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists ai_settings (
  id int primary key check (id = 1),
  preset text not null,
  model text not null,
  api_key_enc text,
  created_at timestamptz not null default now()
);

create table if not exists goals (
  user_id int primary key references users on delete cascade,
  calories int not null,
  protein int not null,
  carbs int not null,
  fat int not null,
  water int not null,
  created_at timestamptz not null default now()
);

create table if not exists food_entries (
  id serial primary key,
  user_id int not null references users on delete cascade,
  date date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  name text not null,
  calories int not null,
  protein double precision not null default 0,
  carbs double precision not null default 0,
  fat double precision not null default 0,
  source text not null check (source in ('manual', 'photo', 'barcode')),
  created_at timestamptz not null default now()
);
create index if not exists food_entries_user_date on food_entries (user_id, date);

create table if not exists water_entries (
  id serial primary key,
  user_id int not null references users on delete cascade,
  date date not null,
  ml int not null,
  created_at timestamptz not null default now()
);
create index if not exists water_entries_user_date on water_entries (user_id, date);

create table if not exists weight_entries (
  user_id int not null references users on delete cascade,
  date date not null,
  kg double precision not null,
  created_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- added after v1 (safe to re-run, no semicolons in comments: migrate.mjs splits on them)
alter table users add column if not exists theme text not null default 'peach';

-- AI services tried in order (fallback). Replaces the single ai_settings row, which is copied in once.
create table if not exists ai_providers (
  id serial primary key,
  position int not null,
  preset text not null,
  model text not null,
  api_key_enc text not null,
  created_at timestamptz not null default now()
);
insert into ai_providers (position, preset, model, api_key_enc)
  select 1, preset, model, api_key_enc from ai_settings
  where api_key_enc is not null and not exists (select 1 from ai_providers);

-- height for BMI
alter table users add column if not exists height_cm double precision;

create table if not exists workouts (
  id serial primary key,
  user_id int not null references users on delete cascade,
  date date not null,
  kind text not null,
  minutes int not null,
  calories int not null,
  created_at timestamptz not null default now()
);
create index if not exists workouts_user_date on workouts (user_id, date);

-- ended_at is null while the fast is running. At most one running fast per user.
create table if not exists fasts (
  id serial primary key,
  user_id int not null references users on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  target_hours int not null,
  created_at timestamptz not null default now()
);
create unique index if not exists fasts_one_running on fasts (user_id) where ended_at is null;
create index if not exists fasts_user_started on fasts (user_id, started_at);

-- first-login setup. Birth year (not age) so the age stays right over the years.
alter table users add column if not exists birth_year int;
alter table users add column if not exists sex text;
alter table users add column if not exists activity text;
alter table users add column if not exists aim text;
alter table users add column if not exists set_up boolean not null default false;
