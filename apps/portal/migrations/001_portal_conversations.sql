CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS portal_conversation (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id text NOT NULL, title varchar(120) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_conversation_user_updated_idx ON portal_conversation(user_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS portal_message (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid NOT NULL REFERENCES portal_conversation(id) ON DELETE CASCADE,
 user_id text NOT NULL, role varchar(16) NOT NULL CHECK(role IN ('user','assistant','system')), content text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_message_conversation_created_idx ON portal_message(conversation_id,created_at);
CREATE INDEX IF NOT EXISTS portal_message_user_idx ON portal_message(user_id);