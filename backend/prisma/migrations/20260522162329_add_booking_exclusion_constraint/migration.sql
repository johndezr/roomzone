-- Enable btree_gist extension (required for EXCLUDE USING gist on tstzrange)
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Exclusion constraint: no two bookings may have overlapping time ranges.
-- tstzrange uses half-open intervals [startsAt, endsAt).
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_no_overlap"
  EXCLUDE USING gist (tstzrange("startsAt", "endsAt", '[)') WITH &&);