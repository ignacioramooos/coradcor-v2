CREATE TABLE public.philosophy_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  author_name text,
  title text NOT NULL,
  body text,
  file_path text,
  file_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.philosophy_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.philosophy_posts TO authenticated;
GRANT ALL ON public.philosophy_posts TO service_role;
ALTER TABLE public.philosophy_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "posts readable by all" ON public.philosophy_posts FOR SELECT USING (true);
CREATE POLICY "posts insert own" ON public.philosophy_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "posts update own" ON public.philosophy_posts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "posts delete own" ON public.philosophy_posts FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER philosophy_posts_updated BEFORE UPDATE ON public.philosophy_posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.philosophy_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.philosophy_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  author_name text,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.philosophy_comments TO anon;
GRANT SELECT, INSERT, DELETE ON public.philosophy_comments TO authenticated;
GRANT ALL ON public.philosophy_comments TO service_role;
ALTER TABLE public.philosophy_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comments readable" ON public.philosophy_comments FOR SELECT USING (true);
CREATE POLICY "comments insert own" ON public.philosophy_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "comments delete own" ON public.philosophy_comments FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "philo docs read" ON storage.objects FOR SELECT USING (bucket_id = 'philosophy-docs');
CREATE POLICY "philo docs upload own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'philosophy-docs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "philo docs delete own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'philosophy-docs' AND (storage.foldername(name))[1] = auth.uid()::text);