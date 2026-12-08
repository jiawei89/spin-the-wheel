-- The Google account's avatar URL, shown by the header's account area
-- (components/AccountArea.tsx reads /api/auth/me → user.picture).
ALTER TABLE accounts ADD COLUMN picture TEXT;
