# Frontend API Integration Guide

Complete API reference for frontend developers consuming the Grocery Lists API.

## Table of Contents

1. [Getting Started](#getting-started)
2. [Authentication](#authentication)
3. [Lists Management API](#lists-management-api)
4. [List Items Management API](#list-items-management-api)
5. [Background Sync API](#background-sync-api)
6. [Sharing & Collaboration API](#sharing--collaboration-api)
7. [Error Handling](#error-handling)
8. [Best Practices](#best-practices)
9. [Troubleshooting](#troubleshooting)

## Getting Started

### Base URL
- **Development**: `http://localhost:3000/api`
- **Production**: `https://your-domain.com/api`

### Required Headers
All API requests must include:
```
Content-Type: application/json
Authorization: Bearer <JWT_TOKEN>
```

### Response Format
All API responses follow this structure:
```json
{
  "success": true,
  "data": { /* response data */ }
}
```

Error responses:
```json
{
  "success": false,
  "error": "Error message"
}
```

## Authentication

### Token Requirements
- JWT token obtained from Google OAuth flow
- Token must be included in `Authorization` header
- Token expires after 7 days
- Invalid/expired tokens return `401 Unauthorized`

### Authentication Endpoints

#### POST `/api/auth/google`
Exchange Google authorization code for JWT token.

**Request:**
```json
{
  "code": "google_auth_code",
  "redirectUri": "optional_redirect_uri"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "jwt_token",
    "user": {
      "_id": "user_id",
      "email": "user@example.com",
      "name": "User Name",
      "picture": "profile_picture_url"
    }
  }
}
```

#### GET `/api/auth/verify`
Verify JWT token validity.

**Response:**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "user": {
      "_id": "user_id",
      "email": "user@example.com",
      "name": "User Name"
    }
  }
}
```

#### GET `/api/auth/me`
Get current user details.

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "user_id",
    "email": "user@example.com",
    "name": "User Name",
    "picture": "profile_picture_url",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

## Lists Management API

### GET `/api/lists`
Fetch all lists with pagination and search.

**Query Parameters:**
- `page` (number, default: 1) - Page number
- `limit` (number, default: 50, max: 100) - Items per page
- `search` (string, optional) - Search in list names
- `sortBy` (string, default: "updatedAt") - Sort field
- `sortOrder` (string, default: "desc") - Sort order (asc/desc)
- `includeArchived` (boolean, default: false) - Include archived lists

**Response:**
```json
{
  "success": true,
  "data": {
    "lists": [
      {
        "_id": "list_id",
        "name": "Grocery List",
        "userId": "user_id",
        "items": [
          {
            "id": "item_id",
            "text": "Milk",
            "completed": false,
            "order": 0,
            "notes": "2% milk",
            "quantity": 1,
            "category": "Dairy",
            "priority": "medium",
            "createdAt": "2024-01-01T00:00:00.000Z",
            "updatedAt": "2024-01-01T00:00:00.000Z"
          }
        ],
        "color": "#FF5733",
        "icon": "🛒",
        "isArchived": false,
        "sharedWith": [
          {
            "userId": "shared_user_id",
            "permission": "read",
            "sharedAt": "2024-01-01T00:00:00.000Z"
          }
        ],
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 25,
      "hasMore": false
    }
  }
}
```

### POST `/api/lists`
Create a new list.

**Request:**
```json
{
  "name": "Grocery List",
  "color": "#FF5733",
  "icon": "🛒"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "list_id",
    "name": "Grocery List",
    "userId": "user_id",
    "items": [],
    "color": "#FF5733",
    "icon": "🛒",
    "isArchived": false,
    "sharedWith": [],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### GET `/api/lists/:id`
Fetch a specific list by ID.

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "list_id",
    "name": "Grocery List",
    "userId": "user_id",
    "items": [/* array of items */],
    "color": "#FF5733",
    "icon": "🛒",
    "isArchived": false,
    "sharedWith": [/* array of shared users */],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### PUT `/api/lists/:id`
Update list metadata.

**Request:**
```json
{
  "name": "Updated List Name",
  "color": "#33FF57",
  "icon": "📝",
  "isArchived": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "list_id",
    "name": "Updated List Name",
    "userId": "user_id",
    "items": [/* array of items */],
    "color": "#33FF57",
    "icon": "📝",
    "isArchived": false,
    "sharedWith": [/* array of shared users */],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### DELETE `/api/lists/:id`
Soft delete a list (sets `isArchived: true`).

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "List archived successfully"
  }
}
```

## List Items Management API

### POST `/api/lists/:id/items`
Add a new item to a list.

**Request:**
```json
{
  "text": "Milk",
  "notes": "2% milk",
  "quantity": 1,
  "category": "Dairy",
  "priority": "medium",
  "order": 0
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "item_id",
    "text": "Milk",
    "completed": false,
    "order": 0,
    "notes": "2% milk",
    "quantity": 1,
    "category": "Dairy",
    "priority": "medium",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### PUT `/api/lists/:id/items/:itemId`
Update an existing item.

**Request:**
```json
{
  "text": "Updated Milk",
  "completed": true,
  "notes": "Organic 2% milk",
  "quantity": 2,
  "category": "Organic Dairy",
  "priority": "high"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "item_id",
    "text": "Updated Milk",
    "completed": true,
    "order": 0,
    "notes": "Organic 2% milk",
    "quantity": 2,
    "category": "Organic Dairy",
    "priority": "high",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### DELETE `/api/lists/:id/items/:itemId`
Delete an item from the list.

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Item deleted successfully"
  }
}
```

### PUT `/api/lists/:id/items/reorder`
Reorder items within a list.

**Request:**
```json
{
  "itemIds": ["item_id_1", "item_id_2", "item_id_3"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Items reordered successfully",
    "items": [
      {
        "id": "item_id_1",
        "text": "Milk",
        "order": 0,
        /* other item fields */
      },
      {
        "id": "item_id_2",
        "text": "Bread",
        "order": 1,
        /* other item fields */
      },
      {
        "id": "item_id_3",
        "text": "Eggs",
        "order": 2,
        /* other item fields */
      }
    ]
  }
}
```

## Background Sync API

### POST `/api/sync/bulk`
Primary sync endpoint for bulk operations. Handles all sync operations in one request.

**Request:**
```json
{
  "lists": {
    "created": [
      {
        "_id": "temp_list_id",
        "name": "New List",
        "items": [/* array of items */],
        "color": "#FF5733",
        "icon": "🛒",
        "isArchived": false,
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "updated": [
      {
        "_id": "existing_list_id",
        "name": "Updated List",
        "items": [/* array of items */],
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "deleted": ["deleted_list_id_1", "deleted_list_id_2"]
  },
  "items": {
    "created": [
      {
        "listId": "list_id",
        "item": {
          "id": "temp_item_id",
          "text": "New Item",
          "completed": false,
          "order": 0,
          "createdAt": "2024-01-01T00:00:00.000Z",
          "updatedAt": "2024-01-01T00:00:00.000Z"
        }
      }
    ],
    "updated": [
      {
        "listId": "list_id",
        "item": {
          "id": "existing_item_id",
          "text": "Updated Item",
          "completed": true,
          "updatedAt": "2024-01-01T00:00:00.000Z"
        }
      }
    ],
    "deleted": [
      {
        "listId": "list_id",
        "itemId": "deleted_item_id"
      }
    ]
  },
  "lastSyncAt": "2024-01-01T00:00:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "lists": {
      "created": [/* array of created lists with server IDs */],
      "updated": [/* array of updated lists */],
      "conflicts": [
        {
          "entityType": "list",
          "entityId": "conflict_list_id",
          "clientVersion": {/* client's version */},
          "serverVersion": {/* server's version */},
          "lastSyncAt": "2024-01-01T00:00:00.000Z"
        }
      ]
    },
    "items": {
      "created": [/* array of created items */],
      "updated": [/* array of updated items */],
      "conflicts": [/* array of item conflicts */]
    },
    "serverTimestamp": "2024-01-01T00:00:00.000Z",
    "nextSyncToken": "sync_token_string"
  }
}
```

### GET `/api/sync/changes`
Get incremental changes since last sync.

**Query Parameters:**
- `since` (string, required) - ISO timestamp of last sync
- `token` (string, optional) - Sync token for pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "changes": {
      "lists": {
        "created": [/* lists created since timestamp */],
        "updated": [/* lists updated since timestamp */],
        "deleted": ["deleted_list_id_1", "deleted_list_id_2"]
      },
      "items": {
        "created": [/* items created since timestamp */],
        "updated": [/* items updated since timestamp */],
        "deleted": [/* items deleted since timestamp */]
      }
    },
    "serverTimestamp": "2024-01-01T00:00:00.000Z",
    "hasMore": false
  }
}
```

### POST `/api/sync/resolve-conflict`
Resolve sync conflicts.

**Request:**
```json
{
  "entityType": "list",
  "entityId": "conflict_entity_id",
  "resolution": "client",
  "clientData": {/* client's version of the data */},
  "mergeData": {/* merged data for 'merge' resolution */}
}
```

**Resolution Types:**
- `"client"` - Use client's version
- `"server"` - Use server's version  
- `"merge"` - Use provided merge data

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Conflict resolved successfully",
    "resolvedEntity": {/* the final resolved entity */}
  }
}
```

## Sharing & Collaboration API

### POST `/api/lists/:id/share`
Share a list with another user.

**Request:**
```json
{
  "userEmail": "user@example.com",
  "permission": "read"
}
```

**Permission Types:**
- `"read"` - User can view the list
- `"write"` - User can view and modify the list

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "List shared successfully",
    "sharedUser": {
      "userId": "shared_user_id",
      "email": "user@example.com",
      "permission": "read",
      "sharedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### GET `/api/lists/shared`
Get lists shared with the current user.

**Response:**
```json
{
  "success": true,
  "data": {
    "lists": [
      {
        "_id": "shared_list_id",
        "name": "Shared Grocery List",
        "userId": "owner_user_id",
        "items": [/* array of items */],
        "color": "#FF5733",
        "icon": "🛒",
        "isArchived": false,
        "sharedWith": [
          {
            "userId": "current_user_id",
            "permission": "read",
            "sharedAt": "2024-01-01T00:00:00.000Z"
          }
        ],
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### DELETE `/api/lists/:id/share/:userId`
Remove sharing access for a specific user.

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

### HTTP Status Codes

| Status Code | Description | Common Causes |
|-------------|-------------|---------------|
| `200` | Success | Request completed successfully |
| `201` | Created | Resource created successfully |
| `400` | Bad Request | Invalid request data or missing required fields |
| `401` | Unauthorized | Missing or invalid JWT token |
| `403` | Forbidden | Valid token but insufficient permissions |
| `404` | Not Found | Resource doesn't exist or user doesn't have access |
| `409` | Conflict | Resource already exists or sync conflict |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Internal Server Error | Server-side error |

### Error Response Format

All error responses follow this structure:
```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

### Common Error Scenarios

#### Authentication Errors (401)
```json
{
  "success": false,
  "error": "Invalid or expired token"
}
```

#### Permission Errors (403)
```json
{
  "success": false,
  "error": "You do not have permission to perform this action"
}
```

#### Validation Errors (400)
```json
{
  "success": false,
  "error": "List name is required"
}
```

#### Not Found Errors (404)
```json
{
  "success": false,
  "error": "List not found"
}
```

#### Conflict Errors (409)
```json
{
  "success": false,
  "error": "A list with this name already exists"
}
```

#### Rate Limit Errors (429)
```json
{
  "success": false,
  "error": "Too many requests. Please try again later."
}
```

## Best Practices

### Request Headers
- Always include `Content-Type: application/json`
- Always include `Authorization: Bearer <token>`
- Validate token before making requests

### Data Validation
- Validate required fields before sending requests
- Check data types and formats (email, hex colors, etc.)
- Trim whitespace from text inputs
- Validate array lengths and object structures

### Error Handling
- Always handle network errors gracefully
- Show user-friendly error messages
- Implement retry logic for transient failures
- Log errors for debugging purposes

### Performance
- Use pagination for large datasets
- Implement caching for frequently accessed data
- Debounce search requests
- Use optimistic updates for better UX

### Security
- Never log or expose JWT tokens
- Store tokens securely (localStorage, not sessionStorage)
- Validate all user inputs
- Handle token expiration gracefully

## Troubleshooting

### Common Issues

#### 1. 401 Unauthorized Errors
**Problem**: Getting 401 errors on API calls

**Solutions**:
- Check if JWT token exists and is valid
- Verify token hasn't expired (7-day expiration)
- Ensure token is properly formatted in Authorization header
- Refresh token or redirect to login if expired

#### 2. Network Errors
**Problem**: API calls failing with network errors

**Solutions**:
- Check internet connection
- Verify API base URL is correct
- Implement retry logic with exponential backoff
- Handle offline scenarios gracefully

#### 3. Sync Conflicts
**Problem**: Getting sync conflicts during background sync

**Solutions**:
- Implement conflict resolution UI
- Allow users to choose resolution strategy
- Use server timestamp for conflict detection
- Handle merge scenarios appropriately

#### 4. Performance Issues
**Problem**: Slow API responses or too many requests

**Solutions**:
- Implement request debouncing
- Use pagination for large datasets
- Cache frequently accessed data
- Optimize request payload sizes

### Debugging Tips

1. **Enable Network Logging**:
   - Monitor Network tab in browser DevTools
   - Check request/response headers and payloads
   - Verify authentication tokens are included

2. **Validate API Responses**:
   - Check response structure matches expected format
   - Verify success/error status
   - Validate data types and required fields

3. **Test API Endpoints Directly**:
   ```bash
   # Test with cURL
   curl -X GET "http://localhost:3000/api/lists" \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json"
   ```

4. **Check Error Messages**:
   - Read error messages carefully
   - Check server logs for additional context
   - Verify request payload matches API specification

### Testing Checklist

- [ ] Authentication flow works correctly
- [ ] All CRUD operations function properly
- [ ] Error handling works for all scenarios
- [ ] Sync operations handle conflicts correctly
- [ ] Sharing permissions work as expected
- [ ] Pagination and search work correctly
- [ ] Performance is acceptable under load
- [ ] Offline scenarios are handled gracefully
