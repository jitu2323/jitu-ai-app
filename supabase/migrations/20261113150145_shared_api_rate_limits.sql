-- Shared, atomic API rate limits for serverless deployments.
-- Client addresses are HMACed by the application before reaching this table.
begin;

create table public.api_rate_limits (
  bucket_hash text primary key check (bucket_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count > 0),
  expires_at timestamptz not null
);

create index api_rate_limits_expires_at_idx on public.api_rate_limits (expires_at);

alter table public.api_rate_limits enable row level security;
revoke all on table public.api_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.api_rate_limits to service_role;

create or replace function public.consume_api_rate_limit(
  p_bucket_hash text,
  p_limit integer,
  p_window_ms bigint
)
returns table (allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_window interval;
  v_hits integer;
  v_reset timestamptz;
begin
  if p_bucket_hash !~ '^[a-f0-9]{64}$'
     or p_limit < 1 or p_limit > 10000
     or p_window_ms < 1000 or p_window_ms > 86400000 then
    raise exception 'Invalid rate-limit arguments' using errcode = '22023';
  end if;

  v_window := p_window_ms * interval '1 millisecond';

  -- Opportunistically remove expired buckets in small batches without a cron dependency.
  if random() < 0.01 then
    delete from public.api_rate_limits as expired
      where expired.bucket_hash in (
        select old.bucket_hash
          from public.api_rate_limits as old
          where old.expires_at < v_now - interval '1 hour'
          order by old.expires_at
          limit 500
      );
  end if;

  insert into public.api_rate_limits as limits
    (bucket_hash, window_started_at, hit_count, expires_at)
  values
    (p_bucket_hash, v_now, 1, v_now + v_window)
  on conflict (bucket_hash) do update
    set window_started_at = case
          when limits.expires_at <= v_now then v_now
          else limits.window_started_at
        end,
        hit_count = case
          when limits.expires_at <= v_now then 1
          else limits.hit_count + 1
        end,
        expires_at = case
          when limits.expires_at <= v_now then v_now + v_window
          else limits.expires_at
        end
    where limits.expires_at <= v_now or limits.hit_count < p_limit
  returning hit_count, expires_at into v_hits, v_reset;

  if not found then
    select limits.hit_count, limits.expires_at
      into v_hits, v_reset
      from public.api_rate_limits as limits
      where limits.bucket_hash = p_bucket_hash;
    return query select false, 0, v_reset;
    return;
  end if;

  return query select v_hits <= p_limit, greatest(p_limit - v_hits, 0), v_reset;
end;
$$;

revoke all on function public.consume_api_rate_limit(text, integer, bigint) from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, integer, bigint) to service_role;

commit;
