ALTER TABLE public.formation_progress
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE public.formation_progress
   SET created_at = COALESCE(created_at, now()),
       updated_at = COALESCE(updated_at, now());
