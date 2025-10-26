# Backend API Specification for Grocery Helper Lists

## Overview

This document outlines the complete backend API specification required for seamless list management in the Grocery Helper app. The API is designed to support offline-first functionality with background synchronization.

## Core Data Types

### List Entity
```typescript
interface List {
  id: string;                    // UUID for unique identification
  name: string;                  // List name/title
  createdAt: string;             // ISO 8601 timestamp
  updatedAt: string;             // ISO 8601 timestamp
  synced: boolean;               // Sync status flag
  userId: string;                // Owner's user ID
  sharedWith?: string[];         // Array of user IDs with access
  isArchived?: boolean;         // Soft delete flag
  color?: string;                // Optional list color theme
  icon?: string;                 // Optional list icon
}
```

### ListItem Entity
```typescript
interface ListItem {
  id: string;                    // UUID for unique identification
  listId: string;                // Foreign key to List
  text: string;                  // Item text content
  completed: boolean;            // Completion status
  order: number;                 // Sort order within list
  synced: boolean;               // Sync status flag
  createdAt: string;             // ISO 8601 timestamp
  updatedAt: string;             // ISO 8601 timestamp
  notes?: string;                // Optional item notes
  quantity?: number;             // Optional quantity
  category?: string;             // Optional item category
  priority?: 'low' | 'medium' | 'high'; // Optional priority
}
```

### Sync Status Types
```typescript
interface SyncStatus {
  id: string;                    // Entity ID
  entityType: 'list' | 'listItem';
  lastSyncAt: string;            // Last successful sync timestamp
  syncStatus: 'pending' | 'synced' | 'failed' | 'conflict';
  retryCount: number;            // Number of retry attempts
  errorMessage?: string;         // Last error message
}
```

## Simplified API Design

### Why This Approach?

1. **List Items are Short**: Grocery list items are typically 1-3 words, so fetching all items with lists is efficient
2. **Lists are Manageable**: Users typically have 5-20 lists, not hundreds
3. **Sync-First Architecture**: Primary operations go through sync endpoints for consistency
4. **Reduced Complexity**: Fewer endpoints mean simpler client code and fewer edge cases

### API Hierarchy

```
Primary: Sync Endpoints (POST /api/sync/bulk, GET /api/sync/changes)
    ↓
Secondary: Individual CRUD (for fallback and direct access)
    ↓
Tertiary: Sharing & Admin endpoints
```

## Required API Endpoints

### 1. Lists Management (Simplified)

#### GET /api/lists
**Purpose**: Fetch all lists for authenticated user with their items included
**Query Parameters**:
- `page` (optional): Page number for pagination
- `limit` (optional): Items per page (default: 50)
- `search` (optional): Search term for list names
- `sortBy` (optional): Sort field ('name', 'createdAt', 'updatedAt')
- `sortOrder` (optional): Sort direction ('asc', 'desc')
- `includeArchived` (optional): Include archived lists (default: false)

**Response**:
```typescript
interface ListsResponse {
  lists: ListWithItems[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

interface ListWithItems extends List {
  items: ListItem[];
  totalItems: number;
}
```

#### POST /api/lists
**Purpose**: Create a new list
**Request Body**:
```typescript
interface CreateListRequest {
  name: string;
  color?: string;
  icon?: string;
}
```

#### PUT /api/lists/:id
**Purpose**: Update an existing list
**Request Body**:
```typescript
interface UpdateListRequest {
  name?: string;
  color?: string;
  icon?: string;
  isArchived?: boolean;
}
```

#### DELETE /api/lists/:id
**Purpose**: Soft delete a list (set isArchived = true)
**Response**: 204 No Content

### 2. List Items Management (Write Operations Only)

#### POST /api/lists/:listId/items
**Purpose**: Add a new item to a list
**Request Body**:
```typescript
interface CreateListItemRequest {
  text: string;
  notes?: string;
  quantity?: number;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  order?: number; // Optional, defaults to end of list
}
```

#### PUT /api/lists/:listId/items/:itemId
**Purpose**: Update an existing list item
**Request Body**:
```typescript
interface UpdateListItemRequest {
  text?: string;
  completed?: boolean;
  notes?: string;
  quantity?: number;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  order?: number;
}
```

#### DELETE /api/lists/:listId/items/:itemId
**Purpose**: Delete a list item
**Response**: 204 No Content

#### PUT /api/lists/:listId/items/reorder
**Purpose**: Reorder items within a list
**Request Body**:
```typescript
interface ReorderItemsRequest {
  itemIds: string[]; // Array of item IDs in new order
}
```

### 3. Background Sync Endpoints (Primary API)

Since we have comprehensive sync endpoints, the individual CRUD endpoints above are mainly for:
- **Immediate operations** when sync is not available
- **Fallback operations** when sync fails
- **Direct API access** for web clients or admin tools

The **primary interaction** should be through the sync endpoints:

#### POST /api/sync/bulk
**Purpose**: Primary sync endpoint - handles all list and item operations
**Request Body**:
```typescript
interface BulkSyncRequest {
  lists: {
    created: List[];
    updated: List[];
    deleted: string[]; // IDs of deleted lists
  };
  items: {
    created: ListItem[];
    updated: ListItem[];
    deleted: string[]; // IDs of deleted items
  };
  lastSyncAt: string; // Client's last sync timestamp
}
```

**Response**:
```typescript
interface BulkSyncResponse {
  lists: {
    created: List[];
    updated: List[];
    conflicts: ConflictResolution[];
  };
  items: {
    created: ListItem[];
    updated: ListItem[];
    conflicts: ConflictResolution[];
  };
  serverTimestamp: string;
  nextSyncToken: string;
}
```

#### GET /api/sync/changes
**Purpose**: Get incremental changes since last sync
**Query Parameters**:
- `since`: ISO timestamp of last sync
- `token`: Sync token from previous response

**Response**:
```typescript
interface SyncChangesResponse {
  changes: {
    lists: {
      created: List[];
      updated: List[];
      deleted: string[];
    };
    items: {
      created: ListItem[];
      updated: ListItem[];
      deleted: string[];
    };
  };
  serverTimestamp: string;
  hasMore: boolean;
  nextToken?: string;
}
```

### 4. Conflict Resolution

#### POST /api/sync/resolve-conflict
**Purpose**: Resolve sync conflicts
**Request Body**:
```typescript
interface ConflictResolutionRequest {
  entityType: 'list' | 'listItem';
  entityId: string;
  resolution: 'client' | 'server' | 'merge';
  clientData?: List | ListItem; // Required for 'client' resolution
  mergeData?: List | ListItem;  // Required for 'merge' resolution
}
```

### 5. Sharing & Collaboration

#### POST /api/lists/:id/share
**Purpose**: Share a list with another user
**Request Body**:
```typescript
interface ShareListRequest {
  userEmail: string;
  permission: 'read' | 'write';
}
```

#### GET /api/lists/shared
**Purpose**: Get lists shared with current user
**Response**: Same as GET /api/lists

#### DELETE /api/lists/:id/share/:userId
**Purpose**: Remove sharing access for a user

## Background Sync Strategy

### Sync Queue Management
The app maintains a local sync queue for offline operations:

```typescript
interface SyncQueueItem {
  id: string;
  operation: 'create' | 'update' | 'delete';
  entityType: 'list' | 'listItem';
  entityId: string;
  data?: any;
  timestamp: string;
  retryCount: number;
  maxRetries: number;
}
```

### Sync Process Flow

1. **Immediate Local Update**: All operations update local storage immediately
2. **Queue Addition**: Add operation to sync queue with retry logic
3. **Background Sync**: Process queue when network is available
4. **Conflict Detection**: Handle conflicts using last-write-wins or user resolution
5. **Status Updates**: Update sync status flags after successful operations

### Sync Triggers

- **App Launch**: Full sync on app startup
- **Network Reconnection**: Process pending sync queue
- **Periodic Sync**: Every 5 minutes when app is active
- **Manual Refresh**: User-initiated sync
- **Operation Completion**: Immediate sync for critical operations

### Error Handling

- **Network Errors**: Retry with exponential backoff
- **Server Errors**: Queue for retry, notify user if persistent
- **Conflict Errors**: Present resolution options to user
- **Validation Errors**: Show user-friendly error messages

## Authentication & Authorization

All endpoints require JWT authentication via Authorization header:
```
Authorization: Bearer <jwt_token>
```

### Permission Levels
- **Owner**: Full CRUD access to their lists
- **Shared (Write)**: Can modify list items, not list metadata
- **Shared (Read)**: Can only view list and items

## Rate Limiting

- **Standard Operations**: 100 requests per minute per user
- **Bulk Sync**: 10 requests per minute per user
- **Conflict Resolution**: 50 requests per minute per user

## Response Format

All API responses follow this standard format:

```typescript
interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    requestId: string;
  };
}
```

## Error Codes

- `VALIDATION_ERROR`: Invalid request data
- `NOT_FOUND`: Resource not found
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Insufficient permissions
- `CONFLICT`: Sync conflict detected
- `RATE_LIMITED`: Too many requests
- `SERVER_ERROR`: Internal server error

## Database Schema Recommendations

### Lists Table
```sql
CREATE TABLE lists (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  color VARCHAR(7),
  icon VARCHAR(50),
  is_archived BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
);
```

### List Items Table
```sql
CREATE TABLE list_items (
  id UUID PRIMARY KEY,
  list_id UUID NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  order_index INTEGER NOT NULL,
  notes TEXT,
  quantity INTEGER,
  category VARCHAR(100),
  priority VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_list_id (list_id),
  INDEX idx_order (list_id, order_index)
);
```

### Sync Status Table
```sql
CREATE TABLE sync_status (
  id UUID PRIMARY KEY,
  entity_type VARCHAR(20) NOT NULL,
  entity_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  last_sync_at TIMESTAMP,
  sync_status VARCHAR(20) DEFAULT 'pending',
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE KEY unique_entity (entity_type, entity_id, user_id)
);
```

This specification provides a complete foundation for implementing seamless background synchronization while maintaining excellent user experience during offline usage.
