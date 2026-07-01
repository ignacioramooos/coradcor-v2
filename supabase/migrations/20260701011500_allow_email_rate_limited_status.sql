-- Allow the email queue processor to record provider rate-limit responses.
-- The processor already writes this status before cooling down delivery;
-- without this constraint update, a 429 can break the logging path.
ALTER TABLE public.email_send_log
  DROP CONSTRAINT IF EXISTS email_send_log_status_check;

ALTER TABLE public.email_send_log
  ADD CONSTRAINT email_send_log_status_check
  CHECK (status IN ('pending', 'sent', 'suppressed', 'failed', 'bounced', 'complained', 'dlq', 'rate_limited'));