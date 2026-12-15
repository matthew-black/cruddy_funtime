-- SQLite schema + seed. pool.js runs this automatically the first
-- time the server starts (when lil_crud.sqlite doesn't exist yet).
-- To reset: delete lil_crud.sqlite and restart the server.

-- Table Schema Template:
CREATE TABLE "us" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "name" VARCHAR(500) NOT NULL,
  "ishungry" BOOLEAN DEFAULT FALSE,
  "inserted_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed Data Template:
INSERT INTO "us"
  ("name", "ishungry")
  VALUES
  ('Lexi', true),
  ('Heather', false),
  ('Mahad', true),
  ('Mustafa', false);
