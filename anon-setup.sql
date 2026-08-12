-- 1. Make user_id nullable and remove the foreign key constraint if it exists
ALTER TABLE public.pod_images DROP CONSTRAINT IF EXISTS pod_images_user_id_fkey;
ALTER TABLE public.pod_images ALTER COLUMN user_id DROP NOT NULL;

-- 2. Drop existing authenticated policies for pod_images
DROP POLICY IF EXISTS "Users can insert their own pods." ON public.pod_images;
DROP POLICY IF EXISTS "Users can view their own pods." ON public.pod_images;
DROP POLICY IF EXISTS "Users can delete their own pods." ON public.pod_images;

-- 3. Create anonymous policies for pod_images
CREATE POLICY "Allow anonymous insert" ON public.pod_images FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow anonymous select" ON public.pod_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anonymous delete" ON public.pod_images FOR DELETE TO anon, authenticated USING (true);

-- 4. Drop existing authenticated policies for storage
DROP POLICY IF EXISTS "Users can upload pods" ON storage.objects;
DROP POLICY IF EXISTS "Users can view pods" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete pods" ON storage.objects;

-- 5. Create anonymous policies for storage
CREATE POLICY "Allow anonymous upload" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id IN ('pods', 'pod-images'));
CREATE POLICY "Allow anonymous view" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id IN ('pods', 'pod-images'));
CREATE POLICY "Allow anonymous delete" ON storage.objects FOR DELETE TO anon, authenticated USING (bucket_id IN ('pods', 'pod-images'));
