# Delete Test Feature

## Overview
Added the ability for users to delete their test history entries from the History page. This allows users to manage their test records and remove unwanted or test entries.

## Changes Made

### 1. Backend API (Already Existed)
The backend already had a DELETE endpoint at `/quizzes/:id` that:
- Validates user authentication
- Verifies ownership of the test before deletion
- Deletes the test from the database
- Returns success/error response

**Endpoint:** `DELETE /quizzes/:id`

**Authentication:** Required (Bearer token)

**Response:**
```json
{
  "success": true,
  "message": "Quiz deleted successfully"
}
```

### 2. Frontend Service Layer

#### Updated `frontend/src/services/quizService.ts`:
- Uncommented the `deleteQuiz` function
- Added it to the exported `quizService` object
- Function handles authentication and API communication

**Function Signature:**
```typescript
export const deleteQuiz = async (
  quizId: string,
  accessToken?: string
): Promise<void>
```

### 3. UI Component Updates

#### Updated `frontend/src/components/dashboard/HistoryContent.tsx`:

**Added State:**
- `deletingTestId`: Tracks which test is currently being deleted for loading state

**Added Handler:**
- `handleDeleteTest`: Async function that:
  - Shows confirmation dialog
  - Calls the delete API
  - Refreshes stats to update the UI
  - Handles errors with user feedback

**UI Changes:**
- Added delete button to each test card in list view
- Button appears on hover (opacity transition)
- Shows trash icon normally, spinner when deleting
- Positioned in top-right corner of each card
- Red color scheme to indicate destructive action
- Prevents card click event when clicking delete

## User Experience

### Delete Flow:
1. User hovers over a test card in the History page (List View)
2. Delete button appears in the top-right corner
3. User clicks the delete button
4. Confirmation dialog appears: "Are you sure you want to delete this test? This action cannot be undone."
5. If confirmed:
   - Button shows loading spinner
   - Card becomes semi-transparent
   - Test is deleted from backend
   - Stats are refreshed
   - Card disappears from the list
6. If error occurs:
   - Alert shows error message
   - Card returns to normal state

### Visual Feedback:
- **Hover State**: Delete button fades in
- **Loading State**: Spinner animation, card opacity reduced
- **Error State**: Alert dialog with error message
- **Success State**: Card removed from list, stats updated

## Security

- **Authentication Required**: All delete requests require valid access token
- **Ownership Verification**: Backend verifies user owns the test before deletion
- **Confirmation Dialog**: Prevents accidental deletions
- **No Undo**: Deletion is permanent (as warned in confirmation)

## Technical Details

### Delete Button Styling:
```tsx
<button
  onClick={(e) => handleDeleteTest(test.id, e)}
  disabled={isDeleting}
  className="absolute top-2 right-2 w-8 h-8 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:cursor-not-allowed"
  style={{ 
    backgroundColor: '#fef2f2',
    color: '#dc2626',
  }}
  title="Delete test"
>
```

### Event Handling:
- Uses `event.stopPropagation()` to prevent card click when deleting
- Disables button during deletion to prevent double-clicks
- Shows loading spinner during API call

### State Management:
- Uses `deletingTestId` to track deletion in progress
- Calls `refreshStats()` from StatsContext to update UI
- Handles errors gracefully with try-catch

## Future Enhancements

Potential improvements:
- Bulk delete functionality (select multiple tests)
- Soft delete with undo option (trash bin)
- Delete confirmation with checkbox ("Don't ask again")
- Archive instead of delete option
- Export test data before deletion
- Delete animation (fade out)
- Toast notifications instead of alerts
- Keyboard shortcut for delete (e.g., Delete key)

## Testing Checklist

- [ ] Delete button appears on hover
- [ ] Confirmation dialog shows before deletion
- [ ] Test is deleted from backend
- [ ] UI updates after deletion (card removed)
- [ ] Stats are refreshed correctly
- [ ] Loading state shows during deletion
- [ ] Error handling works (network errors, auth errors)
- [ ] Cannot delete other users' tests
- [ ] Button is disabled during deletion
- [ ] Card click doesn't trigger when clicking delete
- [ ] Works in both light and dark themes
- [ ] Responsive on mobile devices

## Known Limitations

1. **No Undo**: Once deleted, tests cannot be recovered
2. **List View Only**: Delete button only available in list view, not in knowledge map view
3. **No Bulk Delete**: Can only delete one test at a time
4. **No Archive**: Tests are permanently deleted, not archived
5. **Alert Dialogs**: Uses browser confirm/alert instead of custom modals

## Related Files

- `frontend/src/services/quizService.ts` - Delete API function
- `frontend/src/components/dashboard/HistoryContent.tsx` - UI component with delete button
- `frontend/src/contexts/StatsContext.tsx` - Stats refresh functionality
- `backend/src/quizzes.ts` - Backend DELETE endpoint
