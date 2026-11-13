CREATE TABLE public.booking_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'new',
  service TEXT NOT NULL,
  scope JSONB NOT NULL DEFAULT '{}'::jsonb,
  quote_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimate_low INTEGER NOT NULL,
  estimate_high INTEGER NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT NOT NULL,
  preferred_date DATE NOT NULL,
  time_window TEXT NOT NULL,
  notes TEXT,
  photo_paths TEXT[] NOT NULL DEFAULT '{}'
);

GRANT ALL ON public.booking_requests TO service_role;

ALTER TABLE public.booking_requests ENABLE ROW LEVEL SECURITY;

-- No anon/authenticated policies: website visitors can never read, edit or delete requests.
-- New requests are validated and inserted only by the server.

CREATE INDEX booking_requests_created_at_idx ON public.booking_requests (created_at DESC);