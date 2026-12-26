ALTER TABLE orders ADD COLUMN snapshot TEXT;
ALTER TABLE orders ADD COLUMN generation_id TEXT;
ALTER TABLE orders ADD COLUMN rejected INTEGER NOT NULL DEFAULT 0;
ALTER TABLE readings ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;
UPDATE orders SET snapshot = (
  SELECT json_object('id', id, 'name', name, 'card_count', card_count, 'prompt_template', prompt_template)
  FROM reading_types WHERE reading_types.id = orders.reading_type_id
);
