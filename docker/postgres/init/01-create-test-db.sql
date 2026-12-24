-- Executed by the postgres image on first start only (when the data volume is empty).
-- The main database (devmatch) is created from POSTGRES_DB; this adds the one e2e tests use.
CREATE DATABASE devmatch_test_db OWNER devmatch_user;
