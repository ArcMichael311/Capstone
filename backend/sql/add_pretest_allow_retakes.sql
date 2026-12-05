-- Teacher-controlled retake setting for pretests.
-- TRUE  = students may retake the pretest as many times as they like (previous behaviour).
-- FALSE = each student gets exactly one attempt.
ALTER TABLE pretests
  ADD COLUMN IF NOT EXISTS allow_retakes BOOLEAN NOT NULL DEFAULT TRUE;
