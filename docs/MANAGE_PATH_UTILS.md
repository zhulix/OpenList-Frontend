# Manage Path Utilities

This document describes the centralized path management utilities for the manage section of the application.

## Overview

The manage section uses a localStorage-based path management system that is independent of the URL routing system. This allows for persistent navigation state that survives page reloads and provides a consistent interface for all manage components.

## Key Components

### Core Functions

#### `getManageCurrentPath(): string`

Returns the current manage path from the reactive signal.

```typescript
import { getManageCurrentPath } from "~/utils/managePathUtils"

const currentPath = getManageCurrentPath()
console.log(currentPath) // e.g., "/documents/projects"
```

#### `setManageCurrentPath(path: string): void`

Sets the current manage path and persists it to localStorage.

```typescript
import { setManageCurrentPath } from "~/utils/managePathUtils"

setManageCurrentPath("/new/path")
```

#### `refreshManageView(retryPass?: boolean, force?: boolean): void`

Refreshes the manage view using the localStorage-based path. This should be used instead of `usePath().refresh()` in manage components.

**Parameters:**

- `retryPass` (optional): Whether to retry with password, useful for password error recovery
- `force` (optional): Whether to force refresh bypassing cache, useful for manual refresh actions

```typescript
import { refreshManageView } from "~/utils/managePathUtils"

// After a file operation, force refresh to see latest changes
refreshManageView(undefined, true)

// Manual refresh button click (force refresh)
refreshManageView(undefined, true)

// Retry with password (e.g., after password error)
refreshManageView(true)
```

#### `useManagePath()`

Hook that provides a consistent interface for path management.

```typescript
import { useManagePath } from "~/utils/managePathUtils"

const { getCurrentPath, setCurrentPath, getPath, refresh } = useManagePath()

// Get current path (reactive)
const path = getCurrentPath()

// Get current path (non-reactive)
const pathValue = getPath()

// Set new path
setCurrentPath("/new/path")

// Refresh view while maintaining current path
refresh()
```

### Utility Functions

#### `pathJoin(...segments: string[]): string`

Safely joins path segments (re-exported from main utils).

```typescript
import { pathJoin } from "~/utils/managePathUtils"

const fullPath = pathJoin(getCurrentPath(), "subfolder", "file.txt")
```

## Migration Guide

### Before (using pathname() and usePath().refresh())

```typescript
import { useRouter } from "~/hooks"
import { usePath } from "~/hooks"

export const MyComponent = () => {
  const { pathname } = useRouter()
  const { refresh } = usePath()

  const handleAction = async () => {
    const resp = await someAction(pathname())
    handleRespWithNotifySuccess(resp, () => {
      refresh() // This would reset path to URL path, not localStorage path
      onClose()
    })
  }
}
```

### After (using manage path utils)

```typescript
import {
  getManageCurrentPath,
  refreshManageView,
} from "~/utils/managePathUtils"

export const MyComponent = () => {
  const handleAction = async () => {
    const resp = await someAction(getManageCurrentPath())
    handleRespWithNotifySuccess(resp, () => {
      refreshManageView() // This maintains the localStorage-based path
      onClose()
    })
  }
}
```

## Updated Components

The following components have been updated to use the new path management system:

### Toolbar Components

- `src/pages/manage/home/toolbar/Rename.tsx`
- `src/pages/manage/home/toolbar/RecursiveMove.tsx`
- `src/pages/manage/home/toolbar/RemoveEmptyDirectory.tsx`
- `src/pages/manage/home/toolbar/Mkdir.tsx`
- `src/pages/manage/home/toolbar/NewFile.tsx`
- `src/pages/manage/home/toolbar/CopyMove.tsx`
- `src/pages/manage/home/toolbar/Delete.tsx`
- `src/pages/manage/home/toolbar/Decompress.tsx`

### Navigation Components

- `src/pages/manage/home/ManageNav.tsx`
- `src/pages/manage/home/ManageListItem.tsx`

### Core Components

- `src/pages/manage/home/ManageObj.tsx` (now uses the utility internally)
- `src/pages/manage/home/ManageGridItem.tsx` (updated imports)

### Toolbar Infrastructure

- `src/pages/manage/home/toolbar/Right.tsx` (refresh button now uses manage-specific refresh)
- `src/pages/manage/home/toolbar/Toolbar.tsx` (now imports manage-specific upload component)

### Upload Components

- `src/pages/manage/home/uploads/Upload.tsx` (manage-specific upload component created)
- `src/pages/manage/home/uploads/types.ts` (re-exports from home uploads for compatibility)
- `src/pages/manage/home/uploads/util.ts` (re-exports from home uploads for compatibility)

## Key Fix: Path Persistence After File Operations

**Problem Solved:** Previously, file operations (rename, delete, mkdir, etc.) would cause the current directory path to reset to "/" because they were using `usePath().refresh()` which uses the URL-based path instead of the localStorage-managed path.

**Solution:** All toolbar components now use `refreshManageView()` instead of `usePath().refresh()`. This ensures:

1. **Path Persistence:** The current directory path remains unchanged after file operations
2. **Consistent Navigation:** Users stay in their current folder context
3. **localStorage Integration:** The refresh function respects the localStorage-based path management
4. **No Unwanted Navigation:** Only explicit navigation actions change the current path

**Before:** File operations → Path resets to "/" → User loses their place
**After:** File operations → Path stays the same → User continues working in the same folder

### Important: Force Refresh After Operations

**All file operations now use force refresh (`refreshManageView(undefined, true)`) to ensure users see the latest file state immediately after operations complete.**

This applies to:

- File rename, delete, copy, move operations
- Directory creation, deletion operations
- File uploads and decompression
- Any other file management actions

**Rationale:** Force refresh bypasses cache and ensures the UI reflects the actual file system state after operations, providing immediate visual feedback to users.

## Key Fix: Upload Path Resolution

**Problem Solved:** File uploads in the manage section were showing incorrect paths like "/@manage/home/users.json" instead of the expected localStorage-based path because the manage section was importing and using the upload component from `src/pages/home/uploads/Upload.tsx` which uses URL-based routing.

**Root Cause:** The home section's upload component uses:

- `const { pathname } = useRouter()` - Gets URL path like "/@manage/home"
- `const { refresh } = usePath()` - Uses URL-based refresh
- `const uploadPath = pathJoin(pathname(), path)` - Creates incorrect upload paths

**Solution:** Created a manage-specific upload component at `src/pages/manage/home/uploads/Upload.tsx` that:

1. **Uses localStorage-based path management:**

   ```typescript
   // Instead of: const { pathname } = useRouter()
   const uploadPath = pathJoin(getManageCurrentPath(), path)
   ```

2. **Uses manage-specific refresh:**

   ```typescript
   // Instead of: const { refresh } = usePath()
   refreshManageView()
   ```

3. **Maintains compatibility:** Re-exports types and utilities from home uploads to avoid code duplication

**Before:** Upload to "/documents/project/" → Shows path as "/@manage/home/file.txt"
**After:** Upload to "/documents/project/" → Shows correct path as "/documents/project/file.txt"

## Best Practices

### 1. Use the Hook Interface

For components that need frequent path access:

```typescript
const { getCurrentPath, setCurrentPath } = useManagePath()
```

### 2. Use Direct Functions for Simple Cases

For one-off path access:

```typescript
import { getManageCurrentPath } from "~/utils/managePathUtils"

const currentPath = getManageCurrentPath()
```

### 3. Safe Path Joining

Always use `pathJoin` for combining paths:

```typescript
import { pathJoin, getManageCurrentPath } from "~/utils/managePathUtils"

const filePath = pathJoin(getManageCurrentPath(), fileName)
```

### 4. Navigation Patterns

For folder navigation:

```typescript
const navigateToFolder = (folderName: string) => {
  const newPath = pathJoin(getManageCurrentPath(), folderName)
  setManageCurrentPath(newPath)
}
```

## Error Handling

The utilities handle localStorage errors gracefully:

- If localStorage is unavailable (e.g., private browsing), operations continue without persistence
- Default path is "/" when no stored path is available
- No exceptions are thrown for storage failures

## Testing

The utilities include comprehensive tests covering:

- Default path behavior
- localStorage persistence
- Error handling
- Hook interface functionality

Run tests with:

```bash
npm test src/utils/__tests__/managePathUtils.test.ts
```

## Implementation Details

### Storage Key

The localStorage key used is: `"manage_home_current_path"`

### Reactive State

The path state uses SolidJS signals for reactivity, ensuring components update when the path changes.

### Backward Compatibility

The original exports from `ManageObj.tsx` are maintained for backward compatibility during the transition period.
