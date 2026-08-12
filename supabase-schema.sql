-- Create pod_images table
create table public.pod_images (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  image_url text not null,
  ocr_text text,
  tracking_numbers text[] default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.pod_images enable row level security;

-- Drop existing policies for pod_images if they exist
drop policy if exists "Users can insert their own pods." on public.pod_images;
drop policy if exists "Users can view their own pods." on public.pod_images;
drop policy if exists "Users can delete their own pods." on public.pod_images;
drop policy if exists "Enable insert for authenticated users only" on public.pod_images;
drop policy if exists "Enable read access for own pods" on public.pod_images;
drop policy if exists "Enable delete access for own pods" on public.pod_images;

-- Create policies for pod_images
create policy "Users can insert their own pods."
  on public.pod_images for insert
  to authenticated
  with check ( auth.uid() = user_id );

create policy "Users can view their own pods."
  on public.pod_images for select
  to authenticated
  using ( auth.uid() = user_id );

create policy "Users can delete their own pods."
  on public.pod_images for delete
  to authenticated
  using ( auth.uid() = user_id );

-- Setup Storage bucket
insert into storage.buckets (id, name, public) values ('pods', 'pods', true);

-- Storage RLS
create policy "Users can upload pods"
  on storage.objects for insert
  with check ( bucket_id = 'pods' and auth.uid() = owner );

create policy "Users can view pods"
  on storage.objects for select
  using ( bucket_id = 'pods' );

create policy "Users can delete pods"
  on storage.objects for delete
  using ( bucket_id = 'pods' and auth.uid() = owner );
