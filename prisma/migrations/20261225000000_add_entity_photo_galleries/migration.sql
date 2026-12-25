-- Add photo gallery tables for Research Labs, Facilities, and Associated Centres
CREATE TABLE IF NOT EXISTS "research_lab_images" (
  "id" SERIAL NOT NULL,
  "lab_id" TEXT NOT NULL,
  "image_path" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "caption" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "research_lab_images_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "research_lab_images_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "ResearchLab"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "research_lab_images_lab_id_sort_order_idx"
ON "research_lab_images"("lab_id", "sort_order");

CREATE TABLE IF NOT EXISTS "facility_images" (
  "id" SERIAL NOT NULL,
  "facility_id" TEXT NOT NULL,
  "image_path" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "caption" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "facility_images_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "facility_images_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "facility_images_facility_id_sort_order_idx"
ON "facility_images"("facility_id", "sort_order");

CREATE TABLE IF NOT EXISTS "associated_centre_images" (
  "id" SERIAL NOT NULL,
  "centre_id" TEXT NOT NULL,
  "image_path" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "caption" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "associated_centre_images_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "associated_centre_images_centre_id_fkey" FOREIGN KEY ("centre_id") REFERENCES "AssociatedCentre"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "associated_centre_images_centre_id_sort_order_idx"
ON "associated_centre_images"("centre_id", "sort_order");
