# Grocery Lists API Documentation

Complete API reference for the Grocery Lists backend with background sync support.

## Overview

The Grocery Lists API provides a complete solution for managing grocery lists with offline-first mobile app support. It includes:

- **CRUD Operations**: Create, read, update, and delete lists and items
- **Background Sync**: Bulk sync and incremental sync for offline-first apps
- **Conflict Resolution**: Handle sync conflicts between client and server
- **Sharing & Collaboration**: Share lists with other users with read/write permissions
- **Soft Delete**: Recover accidentally deleted lists

## Authentication

All API endpoints require JWT authentication via the `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

The JWT token is obtained through the Google OAuth flow via `/api/auth/google`.

## Base URL

```
http://localhost:3000/api
```

## Data Models

### List Entity

```typescript
interface IList {
  _id: string;                    // MongoDB ObjectId
  name: string;                   // List name/title
  userId: string;                 // Owner's user ID
  items: IListItem[];             // Embedded list items
  color?: string;                 // Optional hex color (#RRGGBB)
  icon?: string;                  // Optional icon name
  isArchived: boolean;            // Soft delete flag
  sharedWith?: ISharedUser[];     // Array of shared users
  createdAt: Date;               // Creation timestamp
  updatedAt: Date;               // Last update timestamp
}
```

### List Item Entity

```typescript
interface IListItem {
  id: string;                     // Unique item ID
  text: string;                   // Item text content
  completed: boolean;             // Completion status
  order: number;                  // Sort order within list
  notes?: string;                 // Optional item notes
  quantity?: number;              // Optional quantity
  category?: string;              // Optional item category
  priority?: 'low' | 'medium' | 'high'; // Optional priority
  createdAt: Date;               // Creation timestamp
  updatedAt: Date;               // Last update timestamp
}
```

### Shared User Entity

```typescript
interface ISharedUser {
  userId: string;                 // User ID
  permission: 'read' | 'write';   // Permission level
  sharedAt: Date;                // When sharing was granted
}
```

## API Endpoints

### Lists Management

#### GET /api/lists

Fetch all lists for the authenticated user with embedded items.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50, max: 100)
- `search` (optional): Search term for list names and item text
- `sortBy` (optional): Sort field ('name', 'createdAt', 'updatedAt') (default: 'updatedAt')
- `sortOrder` (optional): Sort direction ('asc', 'desc') (default: 'desc')
- `includeArchived` (optional): Include archived lists (default: false)

**Response:**
```json
{
  "success": true,
  "data": {
    "lists": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
        "name": "Weekly Groceries",
        "userId": "64f8a1b2c3d4e5f6a7b8c9d1",
        "items": [
          {
            "id": "item_1234567890_abcdef",
            "text": "Milk",
            "completed": false,
            "order": 0,
            "quantity": 2,
            "category": "Dairy",
            "priority": "medium",
            "createdAt": "2024-01-15T10:30:00.000Z",
            "updatedAt": "2024-01-15T10:30:00.000Z"
          }
        ],
        "color": "#4CAF50",
        "icon": "shopping-cart",
        "isArchived": false,
        "sharedWith": [],
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 50,
    "hasMore": false
  }
}
```

#### POST /api/lists

Create a new list.

**Request Body:**
```json
{
  "name": "Weekly Groceries",
  "color": "#4CAF50",
  "icon": "shopping-cart"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
    "name": "Weekly Groceries",
    "userId": "64f8a1b2c3d4e5f6a7b8c9d1",
    "items": [],
    "color": "#4CAF50",
    "icon": "shopping-cart",
    "isArchived": false,
    "sharedWith": [],
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### GET /api/lists/[id]

Fetch a specific list by ID.

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
    "name": "Weekly Groceries",
    "userId": "64f8a1b2c3d4e5f6a7b8c9d1",
    "items": [...],
    "color": "#4CAF50",
    "icon": "shopping-cart",
    "isArchived": false,
    "sharedWith": [],
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### PUT /api/lists/[id]

Update list metadata.

**Request Body:**
```json
{
  "name": "Updated List Name",
  "color": "#FF5722",
  "icon": "food",
  "isArchived": false
}
```

#### DELETE /api/lists/[id]

Soft delete a list (set `isArchived = true`). Only the list owner can delete.

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "List deleted successfully"
  }
}
```

### List Items Management

#### POST /api/lists/[id]/items

Add a new item to a list.

**Request Body:**
```json
{
  "text": "Organic Bananas",
  "notes": "Look for ripe ones",
  "quantity": 6,
  "category": "Fruits",
  "priority": "high",
  "order": 0
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "item_1234567890_abcdef",
    "text": "Organic Bananas",
    "completed": false,
    "order": 0,
    "notes": "Look for ripe ones",
    "quantity": 6,
    "category": "Fruits",
    "priority": "high",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### PUT /api/lists/[id]/items/[itemId]

Update a specific list item.

**Request Body:**
```json
{
  "text": "Updated Item Text",
  "completed": true,
  "quantity": 8,
  "priority": "low"
}
```

#### DELETE /api/lists/[id]/items/[itemId]

Delete a specific list item.

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Item deleted successfully"
  }
}
```

#### PUT /api/lists/[id]/items/reorder

Reorder items within a list.

**Request Body:**
```json
{
  "itemIds": ["item_1", "item_3", "item_2"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Items reordered successfully",
    "items": [
      { "id": "item_1", "order": 0 },
      { "id": "item_3", "order": 1 },
      { "id": "item_2", "order": 2 }
    ]
  }
}
```

### Background Sync Endpoints

#### POST /api/sync/bulk

Primary sync endpoint for offline-first mobile apps. Handles all sync operations in one request.

**Request Body:**
```json
{
  "lists": {
    "created": [
      {
        "name": "New List",
        "items": [],
        "color": "#4CAF50"
      }
    ],
    "updated": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
        "name": "Updated List",
        "items": [...],
        "updatedAt": "2024-01-15T11:00:00.000Z"
      }
    ],
    "deleted": ["64f8a1b2c3d4e5f6a7b8c9d1"]
  },
  "items": {
    "created": [
      {
        "listId": "64f8a1b2c3d4e5f6a7b8c9d0",
        "item": {
          "id": "item_1234567890_abcdef",
          "text": "New Item",
          "completed": false,
          "order": 0
        }
      }
    ],
    "updated": [
      {
        "listId": "64f8a1b2c3d4e5f6a7b8c9d0",
        "item": {
          "id": "item_1234567890_abcdef",
          "text": "Updated Item",
          "completed": true,
          "updatedAt": "2024-01-15T11:00:00.000Z"
        }
      }
    ],
    "deleted": [
      {
        "listId": "64f8a1b2c3d4e5f6a7b8c9d0",
        "itemId": "item_1234567890_abcdef"
      }
    ]
  },
  "lastSyncAt": "2024-01-15T10:00:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "lists": {
      "created": [...],
      "updated": [...],
      "conflicts": [
        {
          "entityType": "list",
          "entityId": "64f8a1b2c3d4e5f6a7b8c9d0",
          "clientVersion": {...},
          "serverVersion": {...},
          "conflictReason": "Modified on server after last sync"
        }
      ]
    },
    "items": {
      "created": [...],
      "updated": [...],
      "conflicts": []
    },
    "serverTimestamp": "2024-01-15T12:00:00.000Z",
    "nextSyncToken": "1705320000000_abc123def"
  }
}
```

#### GET /api/sync/changes

Get incremental changes since a specific timestamp.

**Query Parameters:**
- `since` (required): ISO timestamp of last sync
- `token` (optional): Sync token from previous response

**Response:**
```json
{
  "success": true,
  "data": {
    "changes": {
      "lists": {
        "created": [...],
        "updated": [...],
        "deleted": ["64f8a1b2c3d4e5f6a7b8c9d0"]
      },
      "items": {
        "created": [...],
        "updated": [...],
        "deleted": []
      }
    },
    "serverTimestamp": "2024-01-15T12:00:00.000Z",
    "hasMore": false,
    "nextToken": null
  }
}
```

#### POST /api/sync/resolve-conflict

Resolve sync conflicts using specified resolution strategy.

**Request Body:**
```json
{
  "entityType": "list",
  "entityId": "64f8a1b2c3d4e5f6a7b8c9d0",
  "resolution": "client",
  "clientData": {
    "name": "Client Version",
    "items": [...]
  }
}
```

**Resolution Options:**
- `client`: Use client version
- `server`: Use server version
- `merge`: Use merged version (requires `mergeData`)

### Sharing & Collaboration

#### POST /api/lists/[id]/share

Share a list with another user by email.

**Request Body:**
```json
{
  "userEmail": "user@example.com",
  "permission": "write"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "List shared with user@example.com",
    "sharedWith": {
      "userId": "64f8a1b2c3d4e5f6a7b8c9d2",
      "email": "user@example.com",
      "name": "John Doe",
      "permission": "write"
    }
  }
}
```

#### GET /api/lists/shared

Get lists shared with the current user.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50, max: 100)
- `includeArchived` (optional): Include archived lists (default: false)

**Response:**
```json
{
  "success": true,
  "data": {
    "lists": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
        "name": "Shared List",
        "userId": "64f8a1b2c3d4e5f6a7b8c9d2",
        "items": [...],
        "owner": {
          "_id": "64f8a1b2c3d4e5f6a7b8c9d2",
          "name": "John Doe",
          "email": "john@example.com",
          "picture": "https://..."
        },
        "userPermission": "write"
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 50,
    "hasMore": false
  }
}
```

#### DELETE /api/lists/[id]/share/[userId]

Remove sharing access for a specific user. Only the list owner can remove sharing.

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Sharing access removed successfully"
  }
}
```

## Error Handling

All API responses follow a consistent error format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

### Common Error Codes

- `400 Bad Request`: Invalid request data or parameters
- `401 Unauthorized`: Authentication required or invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Duplicate resource (e.g., list name already exists)
- `500 Internal Server Error`: Server error

### Validation Errors

```json
{
  "success": false,
  "error": "List name is required"
}
```

## Rate Limiting

- **Standard Operations**: 100 requests per minute per user
- **Bulk Sync**: 10 requests per minute per user
- **Conflict Resolution**: 50 requests per minute per user

## Sync Flow for Mobile Apps

### 1. Initial Sync

```javascript
// Get all lists on app startup
const response = await fetch('/api/lists', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { data } = await response.json();
// Store lists locally
```

### 2. Background Sync

```javascript
// Sync local changes with server
const syncData = {
  lists: {
    created: localCreatedLists,
    updated: localUpdatedLists,
    deleted: localDeletedListIds
  },
  items: {
    created: localCreatedItems,
    updated: localUpdatedItems,
    deleted: localDeletedItemIds
  },
  lastSyncAt: lastSyncTimestamp
};

const response = await fetch('/api/sync/bulk', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(syncData)
});

const { data } = await response.json();

// Handle conflicts
if (data.lists.conflicts.length > 0) {
  // Present conflict resolution UI to user
  await resolveConflicts(data.lists.conflicts);
}

// Apply server changes to local storage
await applyServerChanges(data);
```

### 3. Conflict Resolution

```javascript
// Resolve conflicts
for (const conflict of conflicts) {
  const resolution = await showConflictResolutionUI(conflict);
  
  await fetch('/api/sync/resolve-conflict', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      entityType: conflict.entityType,
      entityId: conflict.entityId,
      resolution: resolution.type,
      clientData: resolution.clientData,
      mergeData: resolution.mergeData
    })
  });
}
```

## Best Practices

### Offline-First Development

1. **Always update local storage first** for immediate UI feedback
2. **Queue operations** when offline and sync when online
3. **Handle conflicts gracefully** with user-friendly resolution UI
4. **Use incremental sync** for better performance
5. **Implement retry logic** with exponential backoff

### Performance Optimization

1. **Use pagination** for large lists
2. **Implement search** on both client and server
3. **Cache frequently accessed data**
4. **Use lean queries** for read operations
5. **Implement proper indexing** in MongoDB

### Security Considerations

1. **Validate all input** on both client and server
2. **Use proper authentication** for all endpoints
3. **Implement permission checks** for shared resources
4. **Sanitize user data** before storing
5. **Use HTTPS** in production

## Testing

### Manual Testing with cURL

```bash
# Create a list
curl -X POST http://localhost:3000/api/lists \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test List", "color": "#4CAF50"}'

# Add an item
curl -X POST http://localhost:3000/api/lists/LIST_ID/items \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text": "Test Item", "quantity": 2}'

# Sync changes
curl -X POST http://localhost:3000/api/sync/bulk \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"lists": {"created": [], "updated": [], "deleted": []}, "items": {"created": [], "updated": [], "deleted": []}, "lastSyncAt": "2024-01-15T10:00:00.000Z"}'
```

### Postman Collection

Import the provided Postman collection for comprehensive API testing with pre-configured requests and environment variables.

## Support

For issues and questions:
1. Check the [Troubleshooting Guide](./TROUBLESHOOTING.md)
2. Review the [Testing Guide](./TESTING.md)
3. Create an issue in the repository

---

**Ready to build?** Start with the [Setup Checklist](./SETUP_CHECKLIST.md) 🚀
