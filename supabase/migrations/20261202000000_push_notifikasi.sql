-- Push notifikasi "data baru" SI LAIKA (lihat docs/notifikasi-push.md).
-- Tabel tidak bisa dibaca/ditulis langsung oleh anon: app hanya memanggil fungsi register/unregister di bawah.

-- Token Expo push per perangkat (opt-in dari layar Notifikasi).
create table if not exists public.device_tokens (
  token text primary key
    check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,100}\]$'),
  platform text not null check (platform in ('android', 'ios')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.device_tokens enable row level security;
revoke all on public.device_tokens from anon, authenticated;

-- Item BPS yang sudah pernah dikirim sebagai push (agar tidak dobel). Diisi Edge Function notify-new-data.
create table if not exists public.push_seen (
  id text primary key,
  created_at timestamptz not null default now()
);
alter table public.push_seen enable row level security;
revoke all on public.push_seen from anon, authenticated;

create or replace function public.register_device(p_token text, p_platform text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.device_tokens (token, platform)
  values (p_token, p_platform)
  on conflict (token) do update set platform = excluded.platform, updated_at = now();
$$;

create or replace function public.unregister_device(p_token text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.device_tokens where token = p_token;
$$;

revoke all on function public.register_device(text, text) from public;
revoke all on function public.unregister_device(text) from public;
grant execute on function public.register_device(text, text) to anon;
grant execute on function public.unregister_device(text) to anon;
