-- 079: Track applicant resubmissions on alumni card applications.
-- When a card application is ON HOLD and the applicant edits and saves their
-- card data, the server transitions Onhold -> UnderReview and marks the row as
-- freshly resubmitted until an admin acknowledges it.
-- Additive only: new nullable columns + a new status-history table. Idempotent.

ALTER TABLE public.tblcard
  ADD COLUMN IF NOT EXISTS resubmitted_at timestamptz;

ALTER TABLE public.tblcard
  ADD COLUMN IF NOT EXISTS admin_acknowledged_at timestamptz;

ALTER TABLE public.tblcard
  ADD COLUMN IF NOT EXISTS admin_acknowledged_by integer;

CREATE TABLE IF NOT EXISTS public.tblcard_status_history (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  alumniid integer NOT NULL,
  cardid integer,
  from_status character varying,
  to_status character varying,
  changed_by integer,
  change_source character varying NOT NULL, -- 'applicant_resubmission' | 'admin'
  changed_fields jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tblcard_status_history_pkey PRIMARY KEY (id),
  CONSTRAINT tblcard_status_history_alumniid_fkey FOREIGN KEY (alumniid)
    REFERENCES public.tbl_alumni(alumniid) ON DELETE RESTRICT
);

-- The admin list is filtered by status and the fresh-resubmission flag depends
-- on resubmitted_at.
CREATE INDEX IF NOT EXISTS idx_tblcard_status_resubmitted
  ON public.tblcard (status, resubmitted_at);

CREATE INDEX IF NOT EXISTS idx_tblcard_status_history_alumniid
  ON public.tblcard_status_history (alumniid, created_at);
