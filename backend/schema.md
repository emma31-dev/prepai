# Supabase Database Schema

> **Schema Changes (Jan 2026):**
> - **NEW:** `resources` table - stores uploaded materials (category, topic, images)
> - **MODIFIED:** `tests` table - now references `resource_id` instead of `user_id`; removed `subject`, `source_type`, `source_file_url` columns
> - **REMOVED:** `subscriptions` table - no more subscription-based accounts
> - **NEW:** Google Drive and Notion integration fields added to support premium features
> - **NEW:** Proctoring system fields added for anti-cheating functionality
> - **MODIFIED:** User account system changed from subscription tiers to simple standard/admin types
> - **NEW:** Integration tokens and settings stored in JSONB fields for flexibility

## Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     users       │       │   resources     │       │     tests       │       │  test_results   │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │──┐    │ id (PK)         │──┐    │ id (PK)         │──┐    │ id (PK)         │
│ email           │  │    │ user_id (FK)────│──┘    │ resource_id(FK)─│──┘    │ user_id (FK)────│──┐
│ password_hash   │  │    │ title           │       │ title           │       │ test_id (FK)────│──┘
│ full_name       │  │    │ category        │       │ description     │       │ score           │
│ avatar_url      │  │    │ topic           │       │ difficulty      │       │ correct_answers │
│ account_type    │  │    │ description     │       │ total_questions │       │ total_questions │
│ google_id       │  │    │ images (JSON)   │       │ time_limit_mins │       │ time_taken_secs │
│ google_refresh  │  │    │ drive_folder_id │       │ questions (JSON)│       │ answers (JSON)  │
│ google_expires  │  │    │ notion_page_id  │       │ is_public       │       │ proctoring_data │
│ notion_id       │  │    │ status          │       │ tags            │       │ started_at      │
│ integrations    │  │    │ created_at      │       │ created_at      │       │ completed_at    │
│ streak_count    │  │    │ updated_at      │       │ updated_at      │       │ status          │
│ best_streak     │  │    └─────────────────┘       └─────────────────┘       │ created_at      │
│ total_tests     │  │                                                         └─────────────────┘
│ preferences     │  │
│ created_at      │
│ updated_at      │
│ last_login_at   │
└─────────────────┘
```

## Summary of Major Changes

### **Business Model Transformation**
- **From**: Subscription-based SaaS with multiple paid tiers (Free, Pro, Premium)
- **To**: Free platform with optional premium integrations (Google Drive, Notion)
- **Impact**: Removed all payment processing, subscription management, and tier limitations

### **Database Schema Updates**

#### **Users Table Changes:**
- **Removed**: `plan_type`, `plan_expires_at` (subscription fields)
- **Added**: `account_type` ('standard' | 'admin') - simple role system
- **Added**: `google_id` - for Google OAuth integration
- **Added**: `notion_id` - for Notion OAuth integration  
- **Added**: `integrations` (JSONB) - stores connection status and tokens for both services

#### **Resources Table Enhancements:**
- **Added**: `drive_folder_id` - links resources to Google Drive folders
- **Added**: `notion_page_id` - links resources to Notion pages

#### **Test Results Table Enhancements:**
- **Added**: `proctoring_data` (JSONB) - stores violation logs, integrity scores, and monitoring data

#### **Removed Tables:**
- **Deleted**: `subscriptions` table entirely - no more subscription management

### **Feature Integration Changes**

#### **Authentication System:**
- **Enhanced**: Multi-method signup (Email, Google OAuth, Notion OAuth)
- **Added**: Account linking capabilities for existing users
- **Added**: Route-based signup progress tracking with recovery

#### **Premium Features (Integration-Based):**
- **Google Drive**: Automatic backup, 15GB storage, cross-device sync
- **Notion**: Database creation, progress tracking, workspace organization
- **Proctoring**: Real-time monitoring, violation detection, integrity scoring
- **PDF Export**: Professional quiz generation for offline use

#### **User Experience Improvements:**
- **Landing Page**: Student-focused messaging, removed corporate jargon
- **Settings Integration**: Centralized control for all premium features
- **Simplified Onboarding**: Single account type, no payment required

### **Technical Architecture Changes**

#### **Frontend Updates:**
- **Removed**: Pricing page and all subscription UI components
- **Added**: Integration settings management in dashboard
- **Enhanced**: OAuth callback handling for Google and Notion
- **Updated**: All CTA buttons now lead directly to signup

#### **Backend Preparation:**
- **Schema**: Ready for Google Drive API integration
- **Schema**: Ready for Notion API integration  
- **Schema**: Ready for proctoring system implementation
- **Data Model**: Flexible JSONB fields for integration expansion

### **Migration Strategy**
- **Backward Compatible**: Existing users automatically converted to 'standard' accounts
- **Data Preservation**: All existing quizzes and progress maintained
- **Graceful Degradation**: Features work without integrations connected
- **Progressive Enhancement**: Users can add integrations when ready

---

## Migration Scripts

> **IMPORTANT:** Run these migration scripts in order to update existing database schema

### Step 1: Create Resources Table

```sql
-- Create the new resources table
CREATE TABLE resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('math', 'english', 'science', 'history', 'geography', 'other')),
  topic VARCHAR(255) NOT NULL,
  description TEXT,
  resource_type VARCHAR(20) DEFAULT 'image' CHECK (resource_type IN ('image', 'pdf', 'video', 'audio')),
  images JSONB NOT NULL DEFAULT '[]',
  files JSONB DEFAULT '[]',
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for resources table
CREATE INDEX idx_resources_user_id ON resources(user_id);
CREATE INDEX idx_resources_category ON resources(category);
CREATE INDEX idx_resources_type ON resources(resource_type);
CREATE INDEX idx_resources_status ON resources(status);

-- Add trigger for updated_at
CREATE TRIGGER update_resources_updated_at
  BEFORE UPDATE ON resources
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS on resources table
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for resources
CREATE POLICY resources_select_own ON resources
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY resources_insert_own ON resources
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY resources_update_own ON resources
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY resources_delete_own ON resources
  FOR DELETE USING (auth.uid() = user_id);
```

### Step 2: Add Integration Fields

```sql
-- Add Google and Notion integration fields to users table
ALTER TABLE users ADD COLUMN google_id VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN google_refresh_token TEXT;
ALTER TABLE users ADD COLUMN google_token_expires_at BIGINT;
ALTER TABLE users ADD COLUMN notion_id VARCHAR(255);
ALTER TABLE users ADD COLUMN integrations JSONB DEFAULT '{"google": {"connected": false, "tokens": null, "drive_folder_id": null}, "notion": {"connected": false, "tokens": null, "workspace_id": null, "database_ids": {}}}';

-- Add integration fields to resources table
ALTER TABLE resources ADD COLUMN drive_folder_id VARCHAR(255);
ALTER TABLE resources ADD COLUMN notion_page_id VARCHAR(255);

-- Add proctoring data to test_results table
ALTER TABLE test_results ADD COLUMN proctoring_data JSONB DEFAULT '{"violations": [], "was_proctored": false, "proctoring_score": 100}';

-- Create indexes for integration fields (for efficient lookups)
CREATE UNIQUE INDEX idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;
CREATE INDEX idx_users_notion_id ON users(notion_id) WHERE notion_id IS NOT NULL;
CREATE INDEX idx_resources_drive_folder ON resources(drive_folder_id) WHERE drive_folder_id IS NOT NULL;
CREATE INDEX idx_resources_notion_page ON resources(notion_page_id) WHERE notion_page_id IS NOT NULL;
```

### Step 3: Remove Subscription System

```sql
-- Drop subscription-related policies and table
DROP POLICY IF EXISTS subscriptions_select_own ON subscriptions;
DROP TABLE IF EXISTS subscriptions CASCADE;

-- Update users table to remove subscription fields
ALTER TABLE users DROP COLUMN IF EXISTS plan_type;
ALTER TABLE users DROP COLUMN IF EXISTS plan_expires_at;

-- Add simple account_type field instead
ALTER TABLE users ADD COLUMN account_type VARCHAR(20) DEFAULT 'standard' CHECK (account_type IN ('standard', 'admin'));

-- Drop subscription-related indexes
DROP INDEX IF EXISTS idx_users_plan_type;
DROP INDEX IF EXISTS idx_subscriptions_user_id;
DROP INDEX IF EXISTS idx_subscriptions_status;
DROP INDEX IF EXISTS idx_subscriptions_expires_at;
```

### Step 4: Migrate Existing Tests Data

```sql
-- Create default resources for existing tests
-- This creates a resource for each existing test based on its subject
INSERT INTO resources (user_id, title, category, topic, description, status)
SELECT 
  t.user_id,
  COALESCE(t.title, 'Migrated Resource') as title,
  CASE 
    WHEN LOWER(t.subject) LIKE '%math%' THEN 'math'
    WHEN LOWER(t.subject) LIKE '%english%' OR LOWER(t.subject) LIKE '%language%' THEN 'english'
    WHEN LOWER(t.subject) LIKE '%science%' OR LOWER(t.subject) LIKE '%physics%' OR LOWER(t.subject) LIKE '%chemistry%' OR LOWER(t.subject) LIKE '%biology%' THEN 'science'
    WHEN LOWER(t.subject) LIKE '%history%' THEN 'history'
    WHEN LOWER(t.subject) LIKE '%geography%' THEN 'geography'
    ELSE 'other'
  END as category,
  t.subject as topic,
  t.description,
  'processed' as status
FROM tests t
WHERE NOT EXISTS (
  SELECT 1 FROM resources r WHERE r.user_id = t.user_id AND r.topic = t.subject
);
```

### Step 5: Modify Tests Table Structure

```sql
-- Drop old test policies first (they depend on user_id column)
DROP POLICY IF EXISTS tests_select_own ON tests;
DROP POLICY IF EXISTS tests_insert_own ON tests;
DROP POLICY IF EXISTS tests_update_own ON tests;
DROP POLICY IF EXISTS tests_delete_own ON tests;

-- Add the new resource_id column (nullable initially)
ALTER TABLE tests ADD COLUMN resource_id UUID REFERENCES resources(id) ON DELETE CASCADE;

-- Update existing tests to reference the appropriate resource
UPDATE tests 
SET resource_id = (
  SELECT r.id 
  FROM resources r 
  WHERE r.user_id = tests.user_id 
    AND r.topic = tests.subject 
  LIMIT 1
);

-- Make resource_id NOT NULL after data migration
ALTER TABLE tests ALTER COLUMN resource_id SET NOT NULL;

-- Drop old columns that are no longer needed
ALTER TABLE tests DROP COLUMN user_id;
ALTER TABLE tests DROP COLUMN subject;
ALTER TABLE tests DROP COLUMN source_type;
ALTER TABLE tests DROP COLUMN source_file_url;

-- Drop old indexes
DROP INDEX IF EXISTS idx_tests_user_id;
DROP INDEX IF EXISTS idx_tests_subject;

-- Create new index for resource_id
CREATE INDEX idx_tests_resource_id ON tests(resource_id);

-- Create new test policies that check ownership via resources
CREATE POLICY tests_select_own ON tests
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = tests.resource_id AND resources.user_id = auth.uid())
    OR is_public = TRUE
  );

CREATE POLICY tests_insert_own ON tests
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = resource_id AND resources.user_id = auth.uid())
  );

CREATE POLICY tests_update_own ON tests
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = tests.resource_id AND resources.user_id = auth.uid())
  );

CREATE POLICY tests_delete_own ON tests
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = tests.resource_id AND resources.user_id = auth.uid())
  );
```

### Step 6: Update Existing Tables with Integration Fields

```sql
-- Update existing users table with integration fields
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_refresh_token TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_token_expires_at BIGINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notion_id VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS integrations JSONB DEFAULT '{"google": {"connected": false, "tokens": null, "drive_folder_id": null}, "notion": {"connected": false, "tokens": null, "workspace_id": null, "database_ids": {}}}';

-- Update existing resources table with integration fields
ALTER TABLE resources ADD COLUMN IF NOT EXISTS drive_folder_id VARCHAR(255);
ALTER TABLE resources ADD COLUMN IF NOT EXISTS notion_page_id VARCHAR(255);

-- Update existing test_results table with proctoring data
ALTER TABLE test_results ADD COLUMN IF NOT EXISTS proctoring_data JSONB DEFAULT '{"violations": [], "was_proctored": false, "proctoring_score": 100}';

-- Create indexes for new integration fields (for efficient lookups)
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_notion_id ON users(notion_id) WHERE notion_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_resources_drive_folder ON resources(drive_folder_id) WHERE drive_folder_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_resources_notion_page ON resources(notion_page_id) WHERE notion_page_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_test_results_proctored ON test_results((proctoring_data->>'was_proctored')) WHERE (proctoring_data->>'was_proctored')::boolean = true;

-- Initialize integrations field for existing users (if they don't have it)
UPDATE users 
SET integrations = '{"google": {"connected": false, "tokens": null, "drive_folder_id": null}, "notion": {"connected": false, "tokens": null, "workspace_id": null, "database_ids": {}}}'
WHERE integrations IS NULL;

-- Initialize proctoring_data for existing test results (if they don't have it)
UPDATE test_results 
SET proctoring_data = '{"violations": [], "was_proctored": false, "proctoring_score": 100}'
WHERE proctoring_data IS NULL;
```

### Step 7: Verify Migration (Optional)

```sql
-- Verify all tests have valid resource_id
SELECT COUNT(*) as tests_without_resources 
FROM tests 
WHERE resource_id IS NULL;

-- Should return 0

-- Verify resource-test relationships
SELECT 
  r.category,
  r.topic,
  COUNT(t.id) as test_count
FROM resources r
LEFT JOIN tests t ON r.id = t.resource_id
GROUP BY r.id, r.category, r.topic
ORDER BY r.created_at DESC;

-- Verify integration fields are properly added
SELECT 
  COUNT(*) as total_users,
  COUNT(google_id) as users_with_google,
  COUNT(notion_id) as users_with_notion,
  COUNT(CASE WHEN integrations->>'google'->>'connected' = 'true' THEN 1 END) as google_connected,
  COUNT(CASE WHEN integrations->>'notion'->>'connected' = 'true' THEN 1 END) as notion_connected
FROM users;

-- Verify proctoring data is properly initialized
SELECT 
  COUNT(*) as total_results,
  COUNT(CASE WHEN (proctoring_data->>'was_proctored')::boolean = true THEN 1 END) as proctored_tests,
  AVG((proctoring_data->>'proctoring_score')::numeric) as avg_proctoring_score
FROM test_results;
```

---

## SQL Schema

### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  account_type VARCHAR(20) DEFAULT 'standard' CHECK (account_type IN ('standard', 'admin')),
  google_id VARCHAR(255) UNIQUE,
  google_refresh_token TEXT,
  google_token_expires_at BIGINT,
  notion_id VARCHAR(255),
  integrations JSONB DEFAULT '{"google": {"connected": false, "tokens": null, "drive_folder_id": null}, "notion": {"connected": false, "tokens": null, "workspace_id": null, "database_ids": {}}}',
  streak_count INTEGER DEFAULT 0,
  best_streak INTEGER DEFAULT 0,
  total_tests_taken INTEGER DEFAULT 0,
  preferences JSONB DEFAULT '{"theme": "light", "notifications_enabled": true, "email_notifications": true, "language": "en"}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- Index for faster email lookups
CREATE INDEX idx_users_email ON users(email);

-- Index for account type queries
CREATE INDEX idx_users_account_type ON users(account_type);

-- Indexes for integration fields (for efficient lookups)
CREATE UNIQUE INDEX idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;
CREATE INDEX idx_users_notion_id ON users(notion_id) WHERE notion_id IS NOT NULL;
```

### Resources Table 🆕

```sql
CREATE TABLE resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('math', 'english', 'science', 'history', 'geography', 'other')),
  topic VARCHAR(255) NOT NULL,
  description TEXT,
  resource_type VARCHAR(20) DEFAULT 'image' CHECK (resource_type IN ('image', 'pdf', 'video', 'audio')),
  images JSONB NOT NULL DEFAULT '[]',
  files JSONB DEFAULT '[]',
  drive_folder_id VARCHAR(255),
  notion_page_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Foreign key index for user lookups
CREATE INDEX idx_resources_user_id ON resources(user_id);

-- Index for category filtering
CREATE INDEX idx_resources_category ON resources(category);

-- Index for resource type filtering
CREATE INDEX idx_resources_type ON resources(resource_type);

-- Index for status filtering
CREATE INDEX idx_resources_status ON resources(status);

-- Indexes for integration fields
CREATE INDEX idx_resources_drive_folder ON resources(drive_folder_id) WHERE drive_folder_id IS NOT NULL;
CREATE INDEX idx_resources_notion_page ON resources(notion_page_id) WHERE notion_page_id IS NOT NULL;
```

### Tests Table (Modified)

```sql
CREATE TABLE tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  difficulty VARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  total_questions INTEGER NOT NULL,
  time_limit_minutes INTEGER DEFAULT 30,
  questions JSONB NOT NULL,
  is_public BOOLEAN DEFAULT FALSE,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Foreign key index for resource lookups
CREATE INDEX idx_tests_resource_id ON tests(resource_id);

-- Index for public tests
CREATE INDEX idx_tests_is_public ON tests(is_public) WHERE is_public = TRUE;

-- Index for tags (GIN for array search)
CREATE INDEX idx_tests_tags ON tests USING GIN(tags);
```

### Test Results Table

```sql
CREATE TABLE test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id UUID NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  score DECIMAL(5,2) NOT NULL CHECK (score >= 0 AND score <= 100),
  correct_answers INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  time_taken_seconds INTEGER NOT NULL,
  answers JSONB NOT NULL,
  proctoring_data JSONB DEFAULT '{"violations": [], "was_proctored": false, "proctoring_score": 100}',
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Foreign key indexes
CREATE INDEX idx_test_results_user_id ON test_results(user_id);
CREATE INDEX idx_test_results_test_id ON test_results(test_id);

-- Composite index for user's test history
CREATE INDEX idx_test_results_user_completed ON test_results(user_id, completed_at DESC);

-- Index for score analytics
CREATE INDEX idx_test_results_score ON test_results(score);

-- Index for proctored tests
CREATE INDEX idx_test_results_proctored ON test_results((proctoring_data->>'was_proctored')) WHERE (proctoring_data->>'was_proctored')::boolean = true;
```

---

## Triggers

### Auto-update `updated_at` timestamp

```sql
-- Function to update timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$ LANGUAGE plpgsql;

-- Apply to users table
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Apply to resources table
CREATE TRIGGER update_resources_updated_at
  BEFORE UPDATE ON resources
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Apply to tests table
CREATE TRIGGER update_tests_updated_at
  BEFORE UPDATE ON tests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### Update user stats on test completion

```sql
CREATE OR REPLACE FUNCTION update_user_test_stats()
RETURNS TRIGGER AS $
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE users
    SET 
      total_tests_taken = total_tests_taken + 1,
      streak_count = streak_count + 1,
      best_streak = GREATEST(best_streak, streak_count + 1)
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_stats_on_test_complete
  AFTER INSERT OR UPDATE ON test_results
  FOR EACH ROW
  EXECUTE FUNCTION update_user_test_stats();
```

---

## Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;

-- Users can only read/update their own profile
CREATE POLICY users_select_own ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY users_update_own ON users
  FOR UPDATE USING (auth.uid() = id);

-- Users can CRUD their own resources
CREATE POLICY resources_select_own ON resources
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY resources_insert_own ON resources
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY resources_update_own ON resources
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY resources_delete_own ON resources
  FOR DELETE USING (auth.uid() = user_id);

-- Users can access tests from their own resources or public tests
CREATE POLICY tests_select_own ON tests
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = tests.resource_id AND resources.user_id = auth.uid())
    OR is_public = TRUE
  );

CREATE POLICY tests_insert_own ON tests
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = resource_id AND resources.user_id = auth.uid())
  );

CREATE POLICY tests_update_own ON tests
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = tests.resource_id AND resources.user_id = auth.uid())
  );

CREATE POLICY tests_delete_own ON tests
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM resources WHERE resources.id = tests.resource_id AND resources.user_id = auth.uid())
  );

-- Users can only access their own test results
CREATE POLICY test_results_select_own ON test_results
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY test_results_insert_own ON test_results
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY test_results_update_own ON test_results
  FOR UPDATE USING (auth.uid() = user_id);
```

---

## Sample Queries

### Get user with their test stats
```sql
SELECT 
  u.*,
  COUNT(tr.id) as tests_completed,
  AVG(tr.score) as average_score
FROM users u
LEFT JOIN test_results tr ON u.id = tr.user_id AND tr.status = 'completed'
WHERE u.id = $1
GROUP BY u.id;
```

### Get user's resources with test count
```sql
SELECT 
  r.*,
  COUNT(t.id) as tests_generated
FROM resources r
LEFT JOIN tests t ON r.id = t.resource_id
WHERE r.user_id = $1
GROUP BY r.id
ORDER BY r.created_at DESC;
```

### Get user's recent test results with test and resource details
```sql
SELECT 
  tr.*,
  t.title,
  t.difficulty,
  r.category,
  r.topic
FROM test_results tr
JOIN tests t ON tr.test_id = t.id
JOIN resources r ON t.resource_id = r.id
WHERE tr.user_id = $1
ORDER BY tr.completed_at DESC
LIMIT 10;
```

### Get users with Google Drive integration
```sql
SELECT 
  u.id,
  u.email,
  u.full_name,
  u.google_id,
  u.integrations->'google'->>'connected' as google_connected,
  u.integrations->'google'->>'drive_folder_id' as drive_folder_id
FROM users u
WHERE u.google_id IS NOT NULL
  AND (u.integrations->'google'->>'connected')::boolean = true;
```

### Get users with Notion integration
```sql
SELECT 
  u.id,
  u.email,
  u.full_name,
  u.notion_id,
  u.integrations->'notion'->>'connected' as notion_connected,
  u.integrations->'notion'->>'workspace_id' as workspace_id,
  u.integrations->'notion'->'database_ids' as database_ids
FROM users u
WHERE u.notion_id IS NOT NULL
  AND (u.integrations->'notion'->>'connected')::boolean = true;
```

### Get resources with Google Drive backup
```sql
SELECT 
  r.*,
  COUNT(t.id) as tests_generated
FROM resources r
LEFT JOIN tests t ON r.id = t.resource_id
WHERE r.user_id = $1
  AND r.drive_folder_id IS NOT NULL
GROUP BY r.id
ORDER BY r.created_at DESC;
```

### Get resources with Notion integration
```sql
SELECT 
  r.*,
  COUNT(t.id) as tests_generated
FROM resources r
LEFT JOIN tests t ON r.id = t.resource_id
WHERE r.user_id = $1
  AND r.notion_page_id IS NOT NULL
GROUP BY r.id
ORDER BY r.created_at DESC;
```

### Get proctored test results with violation analysis
```sql
SELECT 
  tr.id,
  tr.score,
  tr.completed_at,
  (tr.proctoring_data->>'was_proctored')::boolean as was_proctored,
  (tr.proctoring_data->>'proctoring_score')::numeric as proctoring_score,
  jsonb_array_length(tr.proctoring_data->'violations') as violation_count,
  t.title as test_title
FROM test_results tr
JOIN tests t ON tr.test_id = t.id
WHERE tr.user_id = $1
  AND (tr.proctoring_data->>'was_proctored')::boolean = true
ORDER BY tr.completed_at DESC;
```

### Update user's Google integration status
```sql
UPDATE users 
SET 
  google_id = $2,
  google_refresh_token = $3,
  google_token_expires_at = $4,
  integrations = jsonb_set(
    integrations,
    '{google}',
    jsonb_build_object(
      'connected', true,
      'tokens', $5::jsonb,
      'drive_folder_id', $6
    )
  ),
  updated_at = NOW()
WHERE id = $1;
```

### Get user's Google OAuth tokens for refresh
```sql
SELECT 
  id,
  email,
  google_id,
  google_refresh_token,
  google_token_expires_at
FROM users
WHERE id = $1 AND google_id IS NOT NULL;
```

### Update Google access token after refresh
```sql
UPDATE users 
SET 
  google_token_expires_at = $2,
  updated_at = NOW()
WHERE id = $1;
```

### Check if user's Google token is expired
```sql
SELECT 
  id,
  email,
  google_id,
  google_refresh_token,
  google_token_expires_at,
  CASE 
    WHEN google_token_expires_at IS NULL THEN true
    WHEN google_token_expires_at < EXTRACT(EPOCH FROM NOW()) * 1000 THEN true
    ELSE false
  END as is_token_expired
FROM users
WHERE id = $1;
```

### Find user by Google ID (for OAuth callback)
```sql
SELECT 
  id,
  email,
  full_name,
  avatar_url,
  google_id,
  google_refresh_token,
  google_token_expires_at,
  account_type,
  created_at
FROM users
WHERE google_id = $1;
```

### Find user by email (for linking Google account)
```sql
SELECT 
  id,
  email,
  full_name,
  avatar_url,
  google_id,
  account_type,
  created_at
FROM users
WHERE email = $1;
```

### Create new user with Google OAuth
```sql
INSERT INTO users (
  email,
  password_hash,
  full_name,
  avatar_url,
  google_id,
  google_refresh_token,
  google_token_expires_at,
  integrations
) VALUES (
  $1,
  '',  -- Empty password hash for Google-only users
  $2,
  $3,
  $4,
  $5,
  $6,
  jsonb_set(
    '{"google": {"connected": false, "tokens": null, "drive_folder_id": null}, "notion": {"connected": false, "tokens": null, "workspace_id": null, "database_ids": {}}}'::jsonb,
    '{google}',
    jsonb_build_object(
      'connected', true,
      'tokens', null,
      'drive_folder_id', null
    )
  )
)
RETURNING id, email, full_name, avatar_url, google_id, account_type, created_at;
```

### Link Google account to existing user
```sql
UPDATE users 
SET 
  google_id = $2,
  google_refresh_token = $3,
  google_token_expires_at = $4,
  integrations = jsonb_set(
    COALESCE(integrations, '{"google": {"connected": false}, "notion": {"connected": false}}'::jsonb),
    '{google}',
    jsonb_build_object(
      'connected', true,
      'tokens', null,
      'drive_folder_id', null
    )
  ),
  updated_at = NOW()
WHERE id = $1
RETURNING id, email, full_name, avatar_url, google_id, account_type;
```

### Disconnect Google account from user
```sql
UPDATE users 
SET 
  google_id = NULL,
  google_refresh_token = NULL,
  google_token_expires_at = NULL,
  integrations = jsonb_set(
    integrations,
    '{google}',
    jsonb_build_object(
      'connected', false,
      'tokens', null,
      'drive_folder_id', null
    )
  ),
  updated_at = NOW()
WHERE id = $1;
```

### Update user's Notion integration status
```sql
UPDATE users 
SET 
  notion_id = $2,
  integrations = jsonb_set(
    integrations,
    '{notion}',
    jsonb_build_object(
      'connected', true,
      'tokens', $3::jsonb,
      'workspace_id', $4,
      'database_ids', $5::jsonb
    )
  ),
  updated_at = NOW()
WHERE id = $1;
```

### Update resource with Google Drive backup
```sql
UPDATE resources 
SET 
  drive_folder_id = $2,
  updated_at = NOW()
WHERE id = $1 AND user_id = $3;
```

### Update resource with Notion page
```sql
UPDATE resources 
SET 
  notion_page_id = $2,
  updated_at = NOW()
WHERE id = $1 AND user_id = $3;
```

### Add proctoring violations to test result
```sql
UPDATE test_results 
SET 
  proctoring_data = jsonb_set(
    proctoring_data,
    '{violations}',
    (proctoring_data->'violations') || $2::jsonb
  )
WHERE id = $1;
```

### Update proctoring score
```sql
UPDATE test_results 
SET 
  proctoring_data = jsonb_set(
    proctoring_data,
    '{proctoring_score}',
    to_jsonb($2::numeric)
  )
WHERE id = $1;
```