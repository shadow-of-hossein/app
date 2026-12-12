alter table public.profiles alter column age_group drop not null;
alter table public.profiles
  add column if not exists age_group_source text not null default 'unknown'
    check (age_group_source in ('chatgpt_context','legacy_self_reported','unknown')),
  add column if not exists age_group_status text not null default 'unavailable'
    check (age_group_status in ('inferred','unavailable'));

update public.profiles
set age_group_source = 'legacy_self_reported',
    age_group_status = 'unavailable'
where age_group is not null and age_group_source = 'unknown';

create or replace function public.discover_profiles()
returns table (
 id uuid, display_name text, age_group text, country_code text, ui_language text,
 languages text[], interests text[], introduction text, communication_style text,
 friendship_goals text[]
)
language sql stable security definer set search_path = public
as $$
 select p.id,p.display_name,p.age_group,p.country_code,p.ui_language,p.languages,p.interests,p.introduction,p.communication_style,p.friendship_goals
 from public.profiles p
 join public.profiles me on me.id=auth.uid()
 where auth.uid() is not null and p.id<>auth.uid()
 and me.age_group is not null and me.age_group_source='chatgpt_context' and me.age_group_status='inferred'
 and p.age_group is not null and p.age_group_source='chatgpt_context' and p.age_group_status='inferred'
 and p.profile_visibility='discoverable' and p.age_group=me.age_group
 and not exists(select 1 from public.user_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=auth.uid()))
 and not exists(select 1 from public.friend_requests r where ((r.sender_id=auth.uid() and r.receiver_id=p.id) or (r.sender_id=p.id and r.receiver_id=auth.uid())) and r.status in ('pending','accepted'))
 and not exists(select 1 from public.friendships f where (f.user_a=auth.uid() and f.user_b=p.id) or (f.user_a=p.id and f.user_b=auth.uid()))
 order by p.updated_at desc limit 40;
$$;

create or replace function public.send_friend_request(target_user uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare request_uuid uuid;
begin
 if auth.uid() is null or target_user=auth.uid() then raise exception 'Invalid request'; end if;
 if not exists(
   select 1 from public.profiles a join public.profiles b on b.id=target_user
   where a.id=auth.uid() and a.age_group is not null and b.age_group is not null
     and a.age_group_source='chatgpt_context' and b.age_group_source='chatgpt_context'
     and a.age_group_status='inferred' and b.age_group_status='inferred'
     and a.age_group=b.age_group and b.profile_visibility='discoverable'
 ) then raise exception 'Profile unavailable'; end if;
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
