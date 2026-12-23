ALTER TABLE inquiries ADD COLUMN nickname TEXT;
CREATE INDEX IF NOT EXISTS inquiry_board_created ON inquiries(created DESC,id DESC) WHERE nickname IS NOT NULL;
