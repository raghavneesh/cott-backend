/**
 * List type definitions
 * Defines the structure for grocery lists and list items in the application
 */

// Core entities
export interface IList {
  _id: string;
  name: string;
  userId: string;
  items: IListItem[];
  color?: string;
  icon?: string;
  isArchived: boolean;
  sharedWith?: ISharedUser[];
  assignedRetailerId?: string;
  retailerStatus?: 'Received' | 'Picking' | 'Ready' | 'Completed';
  assignedAt?: Date; // Timestamp when list was assigned to retailer (set only once)
  billAmount?: number; // Bill amount entered by retailer when marking as completed
  createdAt: Date;
  updatedAt: Date;
}

export interface IListItem {
  id: string;
  text: string;
  completed: boolean;
  order: number;
  notes?: string;
  quantity?: number;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  markCompletedByRetailer?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISharedUser {
  userId: string;
  permission: 'read' | 'write';
  sharedAt: Date;
}

// Request/Response types
export interface ICreateListRequest {
  name: string;
  color?: string;
  icon?: string;
}

export interface IUpdateListRequest {
  name?: string;
  color?: string;
  icon?: string;
  isArchived?: boolean;
}

export interface ICreateListItemRequest {
  text: string;
  notes?: string;
  quantity?: number;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  order?: number;
}

export interface IUpdateListItemRequest {
  text?: string;
  completed?: boolean;
  notes?: string;
  quantity?: number;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  order?: number;
  markCompletedByRetailer?: boolean;
}

// Retailer-specific request types
export interface IAssignListToRetailerRequest {
  retailerId: string;
}

export interface IUpdateRetailerStatusRequest {
  status: 'Received' | 'Picking' | 'Ready' | 'Completed';
  billAmount?: number; // Optional bill amount when marking as Completed
}

export interface IRetailerUpdateItemRequest {
  notes?: string;
  quantity?: number;
  markCompletedByRetailer?: boolean;
}

export interface IReorderItemsRequest {
  itemIds: string[]; // Array of item IDs in new order
}

// Sync types
export interface IBulkSyncRequest {
  lists: {
    created: IList[];
    updated: IList[];
    deleted: string[];
  };
  items: {
    created: Array<{ listId: string; item: IListItem }>;
    updated: Array<{ listId: string; item: IListItem }>;
    deleted: Array<{ listId: string; itemId: string }>;
  };
  lastSyncAt: string;
}

export interface IBulkSyncResponse {
  lists: {
    created: IList[];
    updated: IList[];
    conflicts: IConflictResolution[];
  };
  items: {
    created: Array<{ listId: string; item: IListItem }>;
    updated: Array<{ listId: string; item: IListItem }>;
    conflicts: IConflictResolution[];
  };
  serverTimestamp: string;
  nextSyncToken: string;
}

export interface IConflictResolution {
  entityType: 'list' | 'listItem';
  entityId: string;
  clientVersion: any;
  serverVersion: any;
  conflictReason: string;
}

export interface IConflictResolutionRequest {
  entityType: 'list' | 'listItem';
  entityId: string;
  resolution: 'client' | 'server' | 'merge';
  clientData?: IList | IListItem; // Required for 'client' resolution
  mergeData?: IList | IListItem;  // Required for 'merge' resolution
}

export interface ISyncChangesResponse {
  changes: {
    lists: {
      created: IList[];
      updated: IList[];
      deleted: string[];
    };
    items: {
      created: Array<{ listId: string; item: IListItem }>;
      updated: Array<{ listId: string; item: IListItem }>;
      deleted: Array<{ listId: string; itemId: string }>;
    };
  };
  serverTimestamp: string;
  hasMore: boolean;
  nextToken?: string;
}

// Sharing types
export interface IShareListRequest {
  userEmail: string;
  permission: 'read' | 'write';
}

// API Response types
export interface IListsResponse {
  lists: IList[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// Document types for Mongoose
export interface IListDocument {
  _id: string;
  name: string;
  userId: string;
  items: IListItemDocument[];
  color?: string;
  icon?: string;
  isArchived: boolean;
  sharedWith?: ISharedUserDocument[];
  assignedRetailerId?: string;
  retailerStatus?: 'Received' | 'Picking' | 'Ready' | 'Completed';
  assignedAt?: Date; // Timestamp when list was assigned to retailer (set only once)
  billAmount?: number; // Bill amount entered by retailer when marking as completed
  createdAt: Date;
  updatedAt: Date;
}

export interface IListItemDocument {
  id: string;
  text: string;
  completed: boolean;
  order: number;
  notes?: string;
  quantity?: number;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  markCompletedByRetailer?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISharedUserDocument {
  userId: string;
  permission: 'read' | 'write';
  sharedAt: Date;
}
