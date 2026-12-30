-- Add a separate price for selling one individual piece.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS piece_price numeric(12,2);

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_piece_price_nonnegative;

ALTER TABLE public.products
  ADD CONSTRAINT products_piece_price_nonnegative
  CHECK (piece_price IS NULL OR piece_price >= 0);
