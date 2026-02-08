# Data Objects

## User Object

```typescript
interface User {
  id: string;                    // UUID - Primary key
  email: string;                 // User's email address (unique)
  password_hash: string;         // Hashed password
  full_name: string;             // User's full name
  avatar_url: string | null;     // Profile picture URL
  account_type: 'standard' | 'admin';  // Account type (no subscriptions)
  google_id: string | null;      // Google account ID for integration
  notion_id: string | null;      // Notion account ID for integration
  integrations: UserIntegrations; // Integration settings and tokens
  streak_count: number;          // Current test streak
  best_streak: number;           // Best streak achieved
  total_tests_taken: number;     // Total number of tests completed
  created_at: string;            // Account creation date (ISO timestamp)
  updated_at: string;            // Last update date (ISO timestamp)
  last_login_at: string | null;  // Last login timestamp
  preferences: UserPreferences;  // User preferences (JSON)
}

interface UserIntegrations {
  google: {
    connected: boolean;
    tokens: GoogleTokens | null;
    drive_folder_id: string | null;
  };
  notion: {
    connected: boolean;
    tokens: NotionTokens | null;
    workspace_id: string | null;
    database_ids: {
      quizzes?: string;
      test_results?: string;
    };
  };
}

interface GoogleTokens {
  access_token: string;
  refresh_token: string;
  expires_at: string;
}

interface NotionTokens {
  access_token: string;
  workspace_name: string;
  workspace_icon: string | null;
}

interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  notifications_enabled: boolean;
  email_notifications: boolean;
  language: string;
}
```

## Resource Object

```typescript
interface Resource {
  id: string;                    // UUID - Primary key
  user_id: string;               // UUID - Foreign key to users table
  title: string;                 // Resource title/name
  category: 'math' | 'english' | 'science' | 'history' | 'geography' | 'other';  // Subject category
  topic: string;                 // Specific topic within category
  description: string | null;    // Optional description
  images: ResourceImage[];       // Array of uploaded images (JSON)
  drive_folder_id: string | null; // Google Drive folder ID for backup
  notion_page_id: string | null; // Notion page ID for organization
  status: 'pending' | 'processed' | 'failed';  // Processing status
  created_at: string;            // Upload date (ISO timestamp)
  updated_at: string;            // Last update date (ISO timestamp)
}

interface ResourceImage {
  id: number;                    // Image number within resource
  url: string;                   // Storage URL for the image
  filename: string;              // Original filename
  size_bytes: number;            // File size in bytes
  uploaded_at: string;           // Upload timestamp
}
```

## Test Object

```typescript
interface Test {
  id: string;                    // UUID - Primary key
  resource_id: string;           // UUID - Foreign key to resources table
  title: string;                 // Test title
  description: string | null;    // Test description
  difficulty: 'easy' | 'medium' | 'hard';  // Difficulty level
  total_questions: number;       // Total number of questions
  time_limit_minutes: number;    // Time limit in minutes
  questions: Question[];         // Array of questions (JSON)
  created_at: string;            // Test creation date (ISO timestamp)
  updated_at: string;            // Last update date (ISO timestamp)
  is_public: boolean;            // Whether test is publicly accessible
  tags: string[];                // Tags for categorization
}

interface Question {
  id: number;                    // Question number within test
  question: string;              // Question text
  options: string[];             // Array of answer options
  correct_answer: number;        // Index of correct answer (0-based)
  explanation: string | null;    // Explanation for the answer
}
```

## Test Result Object

```typescript
interface TestResult {
  id: string;                    // UUID - Primary key
  user_id: string;               // UUID - Foreign key to users table
  test_id: string;               // UUID - Foreign key to tests table
  score: number;                 // Score achieved (0-100)
  correct_answers: number;       // Number of correct answers
  total_questions: number;       // Total questions in the test
  time_taken_seconds: number;    // Time taken to complete (in seconds)
  answers: UserAnswer[];         // User's answers (JSON)
  proctoring_data: ProctoringData; // Proctoring information and violations
  started_at: string;            // When the test was started (ISO timestamp)
  completed_at: string;          // When the test was completed (ISO timestamp)
  status: 'in_progress' | 'completed' | 'abandoned';  // Test status
}

interface ProctoringData {
  violations: ProctoringViolation[]; // List of detected violations
  was_proctored: boolean;        // Whether proctoring was active
  proctoring_score: number;      // Proctoring integrity score (0-100)
}

interface ProctoringViolation {
  id: string;                    // Violation ID
  type: 'tab_switch' | 'focus_loss' | 'copy_paste' | 'right_click' | 'dev_tools' | 'suspicious_keys';
  timestamp: string;             // When violation occurred
  description: string;           // Description of the violation
  severity: 'low' | 'medium' | 'high'; // Severity level
}

interface UserAnswer {
  question_id: number;           // Question number
  selected_answer: number | null; // Index of selected answer (null if skipped)
  is_correct: boolean;           // Whether the answer was correct
  time_spent_seconds: number;    // Time spent on this question
}
```
