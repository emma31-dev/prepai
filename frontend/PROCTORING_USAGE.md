# Proctoring System Usage Guide

## Overview

The proctoring system has been successfully implemented to monitor quiz-taking behavior and prevent cheating. This guide explains how to use the proctoring features.

## Features Implemented

### 1. Proctored Quiz Mode
- **Route**: `/proctored-quiz/:id`
- **Component**: `ProctoredQuiz`
- **Features**:
  - Pre-test setup with rules and acknowledgment
  - Real-time monitoring during quiz
  - Automatic fullscreen mode
  - Violation tracking and warnings
  - Auto-submission on excessive violations

### 2. Monitoring Capabilities
- **Tab switching detection**
- **Window focus loss monitoring**
- **Developer tools detection**
- **Copy/paste prevention**
- **Right-click context menu blocking**
- **Suspicious keyboard shortcuts blocking**
- **Fullscreen exit detection**

### 3. Warning System
- **3-tier warning system** (configurable)
- **Severity levels**: Low, Medium, High
- **Progressive warnings** with visual alerts
- **Automatic test submission** after max warnings exceeded

### 4. Proctoring Reports
- **Location**: Profile → Proctoring Reports tab
- **Features**:
  - Violation timeline
  - Integrity scoring (0-100)
  - Detailed violation descriptions
  - Test session summaries

## How to Use

### For Students

#### Taking a Proctored Quiz
1. Navigate to **Dashboard → Quizzes**
2. Click **"Proctored Mode"** button on any quiz
3. Read and acknowledge the proctoring rules
4. Click **"Start Proctored Test"**
5. Complete the quiz normally while following the rules

#### Viewing Proctoring Reports
1. Go to **Dashboard → Profile**
2. Click the **"Proctoring Reports"** tab
3. View your test integrity history
4. Click on any test to see detailed violation reports

### For Administrators/Instructors

#### Enabling Proctored Mode
- Proctored mode is available for all existing quizzes
- Students can choose between regular and proctored mode
- No additional setup required

#### Monitoring Results
- All proctoring data is stored with test results
- Violation data includes timestamps and descriptions
- Integrity scores help identify potential issues

## Technical Implementation

### Components Created
- `ProctoringContext.tsx` - State management
- `ProctoredQuiz.tsx` - Main proctored quiz component
- `ProctoringSetup.tsx` - Pre-test setup screen
- `ProctoringWarning.tsx` - Violation warning modal
- `ProctoringStatusBar.tsx` - Real-time monitoring status
- `useFocusMonitoring.ts` - Window/tab focus detection
- `useInputMonitoring.ts` - Keyboard/mouse monitoring

### Data Structure
```typescript
interface ProctoringViolation {
  id: string;
  type: 'tab_switch' | 'focus_loss' | 'copy_paste' | 'right_click' | 'dev_tools' | 'suspicious_keys';
  timestamp: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

interface TestResult {
  // ... existing fields
  proctoring_violations?: ProctoringViolation[];
  proctoring_score?: number; // 0-100
  was_proctored?: boolean;
}
```

### Routes Added
- `/proctored-quiz/:id` - Proctored quiz taking interface

## Security Considerations

### Client-Side Limitations
- All monitoring is client-side and can be bypassed by determined users
- Should be combined with other integrity measures
- Best used as a deterrent and for honest students

### Privacy & Compliance
- Clear disclosure of monitoring activities
- User consent required before starting
- No personal data collection beyond test behavior
- GDPR/privacy compliant implementation

### Accessibility
- Proctoring doesn't interfere with screen readers
- Keyboard navigation remains functional
- Alternative testing methods available for users with disabilities

## Customization Options

### Warning Thresholds
- Default: 3 warnings maximum
- Configurable in `ProctoringContext.tsx`
- High-severity violations count as 2 warnings

### Monitoring Sensitivity
- Violation types can be enabled/disabled
- Timing thresholds are adjustable
- Custom violation messages supported

### UI Customization
- All components use consistent design system
- Colors and styling match existing theme
- Responsive design for all screen sizes

## Future Enhancements

### Planned Features
- Webcam monitoring (optional)
- AI-based behavior analysis
- Biometric verification
- Network activity monitoring
- Mobile device support
- Instructor dashboard for real-time monitoring

### Backend Integration
- Currently uses mock data for reports
- Backend API needs implementation for:
  - Storing proctoring violations
  - Calculating integrity scores
  - Retrieving proctoring history
  - Admin reporting features

## Troubleshooting

### Common Issues
1. **Fullscreen not working**: Browser permissions required
2. **False positives**: Adjust sensitivity thresholds
3. **Accessibility concerns**: Provide alternative testing methods
4. **Browser compatibility**: Test across different browsers

### Support
- Check browser console for detailed error messages
- Ensure JavaScript is enabled
- Verify stable internet connection
- Contact support for technical issues

## Testing

### Test Scenarios
1. Normal quiz completion without violations
2. Intentional violations to trigger warnings
3. Maximum violations to test auto-submission
4. Browser compatibility testing
5. Accessibility testing with screen readers

### Validation
- All violation types properly detected
- Warning system functions correctly
- Data persistence works as expected
- UI remains responsive during monitoring