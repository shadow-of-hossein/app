create or replace function public.get_my_social_profiles()
returns table (
 profile_id uuid, display_name text, age_group text, country_code text,
 languages text[], interests text[], introduction text,
 relationship_kind text, request_id uuid, request_status text
)
language sql stable security definer set search_path = public
as $$
 select p.id,p.display_name,p.age_group,p.country_code,p.languages,p.interests,p.introduction,
        'friend'::text,null::uuid,null::text
 from public.friendships f
 join public.profiles p on p.id=case when f.user_a=auth.uid() then f.user_b else f.user_a end
 where auth.uid() in (f.user_a,f.user_b)
 union all
 select p.id,p.display_name,p.age_group,p.country_code,p.languages,p.interests,p.introduction,
        case when r.receiver_id=auth.uid() then 'incoming_request' else 'outgoing_request' end,
        r.id,r.status
 from public.friend_requests r
 join public.profiles p on p.id=case when r.sender_id=auth.uid() then r.receiver_id else r.sender_id end
 where auth.uid() in (r.sender_id,r.receiver_id) and r.status='pending'
 and not exists(select 1 from public.user_blocks b where
  (b.blocker_id=auth.uid() and b.blocked_id=p.id) or
  (b.blocker_id=p.id and b.blocked_id=auth.uid()));
$$;
revoke all on function public.get_my_social_profiles() from public;
grant execute on function public.get_my_social_profiles() to authenticated;