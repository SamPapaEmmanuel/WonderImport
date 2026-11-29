-- Goods can be recorded before their supplier is known.
-- Existing supplier links and the foreign key remain intact.
ALTER TABLE "goods" ALTER COLUMN "supplier_id" DROP NOT NULL;
