ALTER TABLE app_users
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN;

UPDATE app_users
SET email_verified = FALSE
WHERE email_verified IS NULL;

ALTER TABLE app_users
    ALTER COLUMN email_verified SET DEFAULT FALSE;

ALTER TABLE app_users
    ALTER COLUMN email_verified SET NOT NULL;
