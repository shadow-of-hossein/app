alter table public.profiles
  add column if not exists age_years smallint,
  add column if not exists preferred_age_min smallint,
  add column if not exists preferred_age_max smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='profiles_age_years_range_check') then
    alter table public.profiles add constraint profiles_age_years_range_check check (age_years is null or age_years between 13 and 120);
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_preferred_age_range_check') then
    alter table public.profiles add constraint profiles_preferred_age_range_check
      check ((age_years is null and preferred_age_min is null and preferred_age_max is null)
        or (age_years is not null and preferred_age_min is not null and preferred_age_max is not null
          and preferred_age_min between 13 and 120
          and preferred_age_max between 13 and 120 and preferred_age_min <= preferred_age_max
          and ((age_years < 18 and preferred_age_max < 18) or (age_years >= 18 and preferred_age_min >= 18))));
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_age_group_consistency_check') then
    alter table public.profiles add constraint profiles_age_group_consistency_check
      check (age_years is null or (age_group is not null and age_group = case when age_years < 18 then 'under_18' else '18_plus' end));
  end if;
end $$;

create or replace function public.discover_profiles()
returns table (id uuid, display_name text, age_group text, country_code text, ui_language text,
 languages text[], interests text[], introduction text, communication_style text, friendship_goals text[])
language sql stable security definer set search_path = public
as $$
 select p.id,p.display_name,p.age_group,p.country_code,p.ui_language,p.languages,p.interests,p.introduction,p.communication_style,p.friendship_goals
 from public.profiles p join public.profiles me on me.id=auth.uid()
 where auth.uid() is not null and p.id<>auth.uid()
 and me.age_years is not null and me.preferred_age_min is not null and me.preferred_age_max is not null
 and me.age_group_source='chatgpt_context' and me.age_group_status='inferred'
 and p.age_years is not null and p.preferred_age_min is not null and p.preferred_age_max is not null
 and p.age_group_source='chatgpt_context' and p.age_group_status='inferred'
 and ((me.age_years < 18 and p.age_years < 18) or (me.age_years >= 18 and p.age_years >= 18))
 and p.age_years between me.preferred_age_min and me.preferred_age_max
 and me.age_years between p.preferred_age_min and p.preferred_age_max
 and p.profile_visibility='discoverable'
 and not exists(select 1 from public.user_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=auth.uid()))
 and not exists(select 1 from public.friend_requests r where ((r.sender_id=auth.uid() and r.receiver_id=p.id) or (r.sender_id=p.id and r.receiver_id=auth.uid())) and r.status in ('pending','accepted'))
 and not exists(select 1 from public.friendships f where (f.user_a=auth.uid() and f.user_b=p.id) or (f.user_a=p.id and f.user_b=auth.uid()))
 order by p.updated_at desc limit 40;
$$;

create or replace function public.send_friend_request(target_user uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare request_uuid uuid;
begin
 if auth.uid() is null or target_user=auth.uid() then raise exception 'Invalid request'; end if;
 if not exists(select 1 from public.profiles a join public.profiles b on b.id=target_user
   where a.id=auth.uid() and a.age_years is not null and b.age_years is not null
     and a.preferred_age_min is not null and a.preferred_age_max is not null
     and b.preferred_age_min is not null and b.preferred_age_max is not null
     and a.age_group_source='chatgpt_context' and b.age_group_source='chatgpt_context'
     and a.age_group_status='inferred' and b.age_group_status='inferred'
     and ((a.age_years < 18 and b.age_years < 18) or (a.age_years >= 18 and b.age_years >= 18))
     and b.age_years between a.preferred_age_min and a.preferred_age_max
     and a.age_years between b.preferred_age_min and b.preferred_age_max
     and b.profile_visibility='discoverable') then raise exception 'Profile unavailable'; end if;
 if exists(select 1 from public.user_blocks where (blocker_id=auth.uid() and blocked_id=target_user) or (blocker_id=target_user and blocked_id=auth.uid())) then raise exception 'Profile unavailable'; end if;
 insert into public.friend_requests(sender_id,receiver_id) values(auth.uid(),target_user) returning id into request_uuid;
 return request_uuid;
exception when unique_violation then raise exception 'Request already exists';
end;
$$;
revoke all on function public.discover_profiles() from public;
revoke all on function public.send_friend_request(uuid) from public;
grant execute on function public.discover_profiles() to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;

create or replace function public.protect_imported_age_fields()
returns trigger language plpgsql set search_path = public
as $$
begin
  if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      if new.age_years is not null or new.age_group is not null
        or new.age_group_source <> 'unknown' or new.age_group_status <> 'unavailable' then
        raise exception 'Age information can only be imported by the trusted server integration';
      end if;
    elsif new.age_years is distinct from old.age_years
      or new.age_group is distinct from old.age_group
      or new.age_group_source is distinct from old.age_group_source
      or new.age_group_status is distinct from old.age_group_status then
      raise exception 'Age information can only be changed by the trusted server integration';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_imported_age_fields on public.profiles;
create trigger protect_imported_age_fields before insert or update on public.profiles
for each row execute function public.protect_imported_age_fields();
