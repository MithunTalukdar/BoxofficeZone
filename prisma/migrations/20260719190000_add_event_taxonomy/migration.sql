-- CreateTable
CREATE TABLE "event_type" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "event_type_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "event_type_name_key" ON "event_type"("name");

-- CreateTable
CREATE TABLE "event_category_option" (
    "id" TEXT NOT NULL,
    "eventTypeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "event_category_option_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_genre_option" (
    "id" TEXT NOT NULL,
    "eventTypeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "event_genre_option_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "event_category_option" ADD CONSTRAINT "event_category_option_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "event_type"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_genre_option" ADD CONSTRAINT "event_genre_option_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "event_type"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed: Event Types
INSERT INTO "event_type" ("id", "name", "sortOrder") VALUES
  (gen_random_uuid()::text, 'Film Festival', 0),
  (gen_random_uuid()::text, 'Screenplay Competition', 1),
  (gen_random_uuid()::text, 'Music Festival', 2),
  (gen_random_uuid()::text, 'Art Exhibition', 3),
  (gen_random_uuid()::text, 'Photography Exhibition', 4);

-- Seed: Categories per Event Type
INSERT INTO "event_category_option" ("id", "eventTypeId", "name", "sortOrder")
SELECT gen_random_uuid()::text, et."id", c.name, c.ord
FROM "event_type" et
JOIN (VALUES
  ('Film Festival', 'Feature Film', 0), ('Film Festival', 'Short Film', 1), ('Film Festival', 'Documentary', 2),
  ('Film Festival', 'Animation', 3), ('Film Festival', 'Music Video', 4), ('Film Festival', 'Web Series', 5), ('Film Festival', 'VR/360°', 6),

  ('Screenplay Competition', 'Feature Screenplay', 0), ('Screenplay Competition', 'Short Screenplay', 1),
  ('Screenplay Competition', 'TV Pilot', 2), ('Screenplay Competition', 'Web Series Script', 3), ('Screenplay Competition', 'Stage Play', 4),

  ('Music Festival', 'Music Video', 0), ('Music Festival', 'Live Performance', 1), ('Music Festival', 'Album / EP', 2),
  ('Music Festival', 'Original Song', 3), ('Music Festival', 'Music Documentary', 4),

  ('Art Exhibition', 'Painting', 0), ('Art Exhibition', 'Sculpture', 1), ('Art Exhibition', 'Digital Art', 2),
  ('Art Exhibition', 'Installation', 3), ('Art Exhibition', 'Mixed Media', 4),

  ('Photography Exhibition', 'Portrait', 0), ('Photography Exhibition', 'Landscape', 1), ('Photography Exhibition', 'Street', 2),
  ('Photography Exhibition', 'Documentary', 3), ('Photography Exhibition', 'Fine Art', 4),
  ('Photography Exhibition', 'Photojournalism', 5), ('Photography Exhibition', 'Fashion', 6)
) AS c(event_type_name, name, ord) ON c.event_type_name = et."name";

-- Seed: Genres per Event Type
INSERT INTO "event_genre_option" ("id", "eventTypeId", "name", "sortOrder")
SELECT gen_random_uuid()::text, et."id", g.name, g.ord
FROM "event_type" et
JOIN (VALUES
  ('Film Festival', 'Drama', 0), ('Film Festival', 'Comedy', 1), ('Film Festival', 'Horror', 2), ('Film Festival', 'Thriller', 3),
  ('Film Festival', 'Sci-Fi', 4), ('Film Festival', 'Documentary', 5), ('Film Festival', 'Animation', 6), ('Film Festival', 'Romance', 7),
  ('Film Festival', 'Action', 8), ('Film Festival', 'Fantasy', 9), ('Film Festival', 'Musical', 10), ('Film Festival', 'Western', 11),

  ('Screenplay Competition', 'Drama', 0), ('Screenplay Competition', 'Comedy', 1), ('Screenplay Competition', 'Horror', 2),
  ('Screenplay Competition', 'Thriller', 3), ('Screenplay Competition', 'Sci-Fi', 4), ('Screenplay Competition', 'Romance', 5),
  ('Screenplay Competition', 'Action', 6), ('Screenplay Competition', 'Fantasy', 7), ('Screenplay Competition', 'Musical', 8), ('Screenplay Competition', 'Western', 9),

  ('Music Festival', 'Pop', 0), ('Music Festival', 'Rock', 1), ('Music Festival', 'Hip-Hop', 2), ('Music Festival', 'Electronic', 3),
  ('Music Festival', 'Jazz', 4), ('Music Festival', 'Classical', 5), ('Music Festival', 'Folk', 6), ('Music Festival', 'R&B', 7),
  ('Music Festival', 'Indie', 8), ('Music Festival', 'Country', 9), ('Music Festival', 'Reggae', 10), ('Music Festival', 'World', 11),

  ('Art Exhibition', 'Abstract', 0), ('Art Exhibition', 'Realism', 1), ('Art Exhibition', 'Surrealism', 2),
  ('Art Exhibition', 'Contemporary', 3), ('Art Exhibition', 'Portrait', 4), ('Art Exhibition', 'Landscape', 5),
  ('Art Exhibition', 'Conceptual', 6), ('Art Exhibition', 'Pop Art', 7), ('Art Exhibition', 'Minimalism', 8),

  ('Photography Exhibition', 'Black & White', 0), ('Photography Exhibition', 'Color', 1), ('Photography Exhibition', 'Analog / Film', 2),
  ('Photography Exhibition', 'Digital', 3), ('Photography Exhibition', 'Long Exposure', 4), ('Photography Exhibition', 'Macro', 5),
  ('Photography Exhibition', 'Aerial / Drone', 6), ('Photography Exhibition', 'Portrait', 7), ('Photography Exhibition', 'Landscape', 8)
) AS g(event_type_name, name, ord) ON g.event_type_name = et."name";
