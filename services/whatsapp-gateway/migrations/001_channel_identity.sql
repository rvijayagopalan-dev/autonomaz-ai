-- PostgreSQL reference schema for shared channel identity and conversation continuity.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS app_user (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  external_subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, external_subject)
);
CREATE TABLE IF NOT EXISTS channel_identity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('mobile','whatsapp')),
  provider_user_id text NOT NULL,
  verified_at timestamptz,
  linked_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE (channel, provider_user_id)
);
CREATE TABLE IF NOT EXISTS conversation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS conversation_channel (
  conversation_id uuid NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  channel text NOT NULL,
  provider_thread_id text,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, channel)
);
CREATE TABLE IF NOT EXISTS conversation_message (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
  provider_message_id text,
  channel text NOT NULL,
  sender_role text NOT NULL CHECK (sender_role IN ('user','assistant','system','tool')),
  content_type text NOT NULL DEFAULT 'text',
  body_text text,
  media_object_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (channel, provider_message_id)
);
CREATE INDEX IF NOT EXISTS idx_conversation_user_updated ON conversation(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_message_conversation_created ON conversation_message(conversation_id, created_at);
CREATE TABLE IF NOT EXISTS channel_consent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  channel text NOT NULL,
  purpose text NOT NULL,
  consented_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  source text NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_channel_consent_active ON channel_consent(user_id, channel) WHERE revoked_at IS NULL;
