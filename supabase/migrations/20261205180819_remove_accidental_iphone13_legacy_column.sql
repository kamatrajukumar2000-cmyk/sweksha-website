-- Remove an accidental legacy column that contained a phone listing label.
-- Verified before migration: marketplace_listings had zero rows, the column had
-- zero non-NULL values, no dependent database objects, no triggers/views, and
-- browser access was explicitly denied by RLS. No listing/customer data removed.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'marketplace_listings'
      AND column_name = 'iPhone 13'
  ) THEN
    IF EXISTS (
      SELECT 1
      FROM public.marketplace_listings
      WHERE "iPhone 13" IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'Refusing to drop public.marketplace_listings."iPhone 13": column contains data.';
    END IF;

    ALTER TABLE public.marketplace_listings
      DROP COLUMN "iPhone 13";
  END IF;
END
$$;
