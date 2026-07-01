drop policy if exists "Users see own formation" on public.formation_progress;

drop policy if exists "Users can insert own formation progress" on public.formation_progress;
create policy "Users can insert own formation progress"
on public.formation_progress
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own formation progress" on public.formation_progress;
create policy "Users can update own formation progress"
on public.formation_progress
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can view own formation progress" on public.formation_progress;
create policy "Users can view own formation progress"
on public.formation_progress
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Seekers can insert own profile" on public.seeker_profiles;
create policy "Seekers can insert own profile"
on public.seeker_profiles
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Seekers can update own profile" on public.seeker_profiles;
create policy "Seekers can update own profile"
on public.seeker_profiles
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Seekers can view own profile" on public.seeker_profiles;
create policy "Seekers can view own profile"
on public.seeker_profiles
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Listeners can view own profile" on public.listener_profiles;
create policy "Listeners can view own profile"
on public.listener_profiles
for select
to authenticated
using ((select auth.uid()) = user_id);
