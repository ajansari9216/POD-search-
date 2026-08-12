-- Drop existing policies
DROP POLICY IF EXISTS "Users can insert their own pods." ON public.pod_images;
DROP POLICY IF EXISTS "Users can view their own pods." ON public.pod_images;
DROP POLICY IF EXISTS "Users can delete their own pods." ON public.pod_images;
DROP POLICY IF EXISTS "Users can upload pods" ON storage.objects;
DROP POLICY IF EXISTS "Users can view pods" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete pods" ON storage.objects;

-- Recreate policies correctly for public.pod_images
CREATE POLICY "Users can insert their own pods."
  ON public.pod_images FOR INSERT TO authenticated
  WITH CHECK ( auth.uid() = user_id );

CREATE POLICY "Users can view their own pods."
  ON public.pod_images FOR SELECT TO authenticated
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can delete their own pods."
  ON public.pod_images FOR DELETE TO authenticated
  USING ( auth.uid() = user_id );

-- And storage
CREATE POLICY "Users can upload pods"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ( bucket_id IN ('pods', 'pod-images') AND auth.uid() = owner );

CREATE POLICY "Users can view pods"
  ON storage.objects FOR SELECT TO authenticated
  USING ( bucket_id IN ('pods', 'pod-images') AND auth.uid() = owner );

CREATE POLICY "Users can delete pods"
  ON storage.objects FOR DELETE TO authenticated
  USING ( bucket_id IN ('pods', 'pod-images') AND auth.uid() = owner );
