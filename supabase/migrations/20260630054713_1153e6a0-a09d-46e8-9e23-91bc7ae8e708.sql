-- Enums --------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.journal_mode AS ENUM ('free','guided','bullet','unspeakable','one_sentence','prompted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.journal_visibility AS ENUM ('private','shared');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.emotional_weather AS ENUM ('sunny','cloudy','stormy','foggy','calm','rainy','windy');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.counter_type AS ENUM ('days_since','days_streak','count_up','count_down');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- updated_at helper (already exists in project, safe re-create) -------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $fn$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $fn$;

-- journal_entries -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode public.journal_mode NOT NULL DEFAULT 'free',
  content text,
  mood_before text,
  mood_after text,
  visibility public.journal_visibility NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS journal_entries_user_created_idx
  ON public.journal_entries (user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.journal_entries TO authenticated;
GRANT ALL ON public.journal_entries TO service_role;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "journal_entries_select_own" ON public.journal_entries;
CREATE POLICY "journal_entries_select_own" ON public.journal_entries
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "journal_entries_insert_own" ON public.journal_entries;
CREATE POLICY "journal_entries_insert_own" ON public.journal_entries
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "journal_entries_update_own" ON public.journal_entries;
CREATE POLICY "journal_entries_update_own" ON public.journal_entries
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "journal_entries_delete_own" ON public.journal_entries;
CREATE POLICY "journal_entries_delete_own" ON public.journal_entries
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS set_journal_entries_updated_at ON public.journal_entries;
CREATE TRIGGER set_journal_entries_updated_at BEFORE UPDATE ON public.journal_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- memory_shelf --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.memory_shelf (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_entry_id uuid REFERENCES public.journal_entries(id) ON DELETE SET NULL,
  content text NOT NULL,
  label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS memory_shelf_user_created_idx
  ON public.memory_shelf (user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.memory_shelf TO authenticated;
GRANT ALL ON public.memory_shelf TO service_role;
ALTER TABLE public.memory_shelf ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "memory_shelf_select_own" ON public.memory_shelf;
CREATE POLICY "memory_shelf_select_own" ON public.memory_shelf
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "memory_shelf_insert_own" ON public.memory_shelf;
CREATE POLICY "memory_shelf_insert_own" ON public.memory_shelf
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "memory_shelf_update_own" ON public.memory_shelf;
CREATE POLICY "memory_shelf_update_own" ON public.memory_shelf
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "memory_shelf_delete_own" ON public.memory_shelf;
CREATE POLICY "memory_shelf_delete_own" ON public.memory_shelf
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS set_memory_shelf_updated_at ON public.memory_shelf;
CREATE TRIGGER set_memory_shelf_updated_at BEFORE UPDATE ON public.memory_shelf
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- mood_logs -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mood_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  primary_feeling text,
  reason text,
  need_now text,
  emotional_weather public.emotional_weather,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mood_logs_user_created_idx
  ON public.mood_logs (user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mood_logs TO authenticated;
GRANT ALL ON public.mood_logs TO service_role;
ALTER TABLE public.mood_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mood_logs_select_own" ON public.mood_logs;
CREATE POLICY "mood_logs_select_own" ON public.mood_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "mood_logs_insert_own" ON public.mood_logs;
CREATE POLICY "mood_logs_insert_own" ON public.mood_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "mood_logs_update_own" ON public.mood_logs;
CREATE POLICY "mood_logs_update_own" ON public.mood_logs
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "mood_logs_delete_own" ON public.mood_logs;
CREATE POLICY "mood_logs_delete_own" ON public.mood_logs
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- counters ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.counters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL,
  counter_type public.counter_type NOT NULL DEFAULT 'count_up',
  count integer NOT NULL DEFAULT 0,
  start_date timestamptz NOT NULL DEFAULT now(),
  last_reset timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS counters_user_created_idx
  ON public.counters (user_id, created_at ASC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.counters TO authenticated;
GRANT ALL ON public.counters TO service_role;
ALTER TABLE public.counters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "counters_select_own" ON public.counters;
CREATE POLICY "counters_select_own" ON public.counters
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "counters_insert_own" ON public.counters;
CREATE POLICY "counters_insert_own" ON public.counters
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "counters_update_own" ON public.counters;
CREATE POLICY "counters_update_own" ON public.counters
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "counters_delete_own" ON public.counters;
CREATE POLICY "counters_delete_own" ON public.counters
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS set_counters_updated_at ON public.counters;
CREATE TRIGGER set_counters_updated_at BEFORE UPDATE ON public.counters
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();