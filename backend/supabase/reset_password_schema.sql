-- Password Reset Schema for Forgot Password Security Feature
-- This file contains the database schema for reset sessions and tokens

-- Create reset_sessions table for storing password reset sessions
CREATE TABLE IF NOT EXISTS reset_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  question_type VARCHAR(20) NOT NULL CHECK (question_type IN ('lastQuiz', 'age', 'quizCount')),
  correct_answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE
);

-- Create reset_tokens table for storing password reset tokens
CREATE TABLE IF NOT EXISTS reset_tokens (
  token VARCHAR(64) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES reset_sessions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE
);

-- Create indexes for efficient lookups by email, token, and expiration
CREATE INDEX IF NOT EXISTS idx_reset_sessions_email ON reset_sessions(email);
CREATE INDEX IF NOT EXISTS idx_reset_sessions_user_id ON reset_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_reset_sessions_expires_at ON reset_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_reset_sessions_used ON reset_sessions(used) WHERE used = FALSE;

CREATE INDEX IF NOT EXISTS idx_reset_tokens_token ON reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_user_id ON reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_session_id ON reset_tokens(session_id);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_expires_at ON reset_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_used ON reset_tokens(used) WHERE used = FALSE;

-- Enable Row Level Security (RLS) on both tables
ALTER TABLE reset_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reset_tokens ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for reset_sessions
-- Only allow access to own reset sessions
CREATE POLICY reset_sessions_select_own ON reset_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY reset_sessions_insert_own ON reset_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY reset_sessions_update_own ON reset_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY reset_sessions_delete_own ON reset_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for reset_tokens
-- Only allow access to own reset tokens
CREATE POLICY reset_tokens_select_own ON reset_tokens
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY reset_tokens_insert_own ON reset_tokens
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY reset_tokens_update_own ON reset_tokens
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY reset_tokens_delete_own ON reset_tokens
  FOR DELETE USING (auth.uid() = user_id);

-- Create function to automatically clean up expired reset sessions and tokens
CREATE OR REPLACE FUNCTION cleanup_expired_reset_data()
RETURNS void AS $$
BEGIN
  -- Delete expired reset tokens
  DELETE FROM reset_tokens WHERE expires_at < NOW();
  
  -- Delete expired reset sessions
  DELETE FROM reset_sessions WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically clean up expired data periodically
-- Note: In production, this should be handled by a scheduled job/cron
CREATE OR REPLACE FUNCTION trigger_cleanup_expired_reset_data()
RETURNS trigger AS $$
BEGIN
  -- Only run cleanup occasionally to avoid performance impact
  IF random() < 0.1 THEN -- 10% chance on each insert
    PERFORM cleanup_expired_reset_data();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger cleanup on new reset session creation
CREATE TRIGGER cleanup_expired_reset_data_trigger
  AFTER INSERT ON reset_sessions
  FOR EACH ROW
  EXECUTE FUNCTION trigger_cleanup_expired_reset_data();