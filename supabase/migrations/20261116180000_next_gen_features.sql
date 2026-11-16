-- Next-Generation Features Migration
-- 1. Asynchronous Letters ("Letters in a Bottle")
-- 2. Therapeutic Journaling 2.0 ("dual_perspective" journal_mode)

CREATE TABLE IF NOT EXISTS public.bottle_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seeker_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listener_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  topic text NOT NULL DEFAULT 'General',
  language text NOT NULL DEFAULT 'English',
  letter_text text NOT NULL CHECK (char_length(letter_text) <= 2500),
  word_count integer NOT NULL DEFAULT 0 CHECK (word_count <= 300),
  response_text text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'answered', 'archived')),
  claimed_at timestamptz,
  responded_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bottle_letters_seeker_id_idx ON public.bottle_letters (seeker_id);
CREATE INDEX IF NOT EXISTS bottle_letters_listener_id_idx ON public.bottle_letters (listener_id);
CREATE INDEX IF NOT EXISTS bottle_letters_status_created_idx ON public.bottle_letters (status, created_at DESC);

ALTER TABLE public.bottle_letters ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bottle_letters TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bottle_letters' AND policyname = 'seeker_select_own_letters'
  ) THEN
    CREATE POLICY "seeker_select_own_letters" ON public.bottle_letters
      FOR SELECT TO authenticated USING ((select auth.uid()) = seeker_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bottle_letters' AND policyname = 'seeker_insert_own_letters'
  ) THEN
    CREATE POLICY "seeker_insert_own_letters" ON public.bottle_letters
      FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = seeker_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bottle_letters' AND policyname = 'listener_select_open_or_claimed_letters'
  ) THEN
    CREATE POLICY "listener_select_open_or_claimed_letters" ON public.bottle_letters
      FOR SELECT TO authenticated USING (status = 'open' OR (select auth.uid()) = listener_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bottle_letters' AND policyname = 'listener_update_letters'
  ) THEN
    CREATE POLICY "listener_update_letters" ON public.bottle_letters
      FOR UPDATE TO authenticated
      USING (status = 'open' OR (select auth.uid()) = listener_id)
      WITH CHECK ((select auth.uid()) = listener_id OR (select auth.uid()) = seeker_id);
  END IF;
END
$$;

ALTER TYPE public.journal_mode ADD VALUE IF NOT EXISTS 'dual_perspective';
