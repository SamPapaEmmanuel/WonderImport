-- Add the app's default category list without changing existing categories or goods.
-- Record only newly created categories in the audit log; reruns are safe.
WITH created AS (
    INSERT INTO "categories" ("id", "name", "description", "updated_at")
    SELECT gen_random_uuid(), category.name, category.description, CURRENT_TIMESTAMP
    FROM (VALUES
        ('Electronics', 'Small electronics and gadgets'),
        ('Home Appliances', 'Kitchen, cleaning and household appliances'),
        ('Fashion & Clothing', 'Tops, shirts, trousers, dresses and sleepwear'),
        ('Footwear', 'Sneakers and slippers'),
        ('Bags', 'Handbags, shoulder bags, totes'),
        ('Accessories', 'Hats, belts, glasses and jewellery'),
        ('Toys & Baby Products', 'Toys, baby clothing and baby care products'),
        ('Automobile Parts', 'Vehicle parts and automotive accessories')
    ) AS category(name, description)
    ON CONFLICT ("name") DO NOTHING
    RETURNING "id", "name", "description"
)
INSERT INTO "audit_logs" ("id", "entity", "entity_id", "action", "after", "note")
SELECT gen_random_uuid(), 'Category', "id"::text, 'CREATE'::"AuditAction",
       jsonb_build_object('name', "name", 'description', "description"),
       'Added default app category list'
FROM created;
