/**
 * List Model
 * Stores grocery lists with embedded list items for optimal performance
 */

import mongoose, { Schema, Model } from 'mongoose';
import type { IListDocument, IListItemDocument } from '@/types/list.types';
import { generateId } from '@/lib/id-generator';

// Define ListItem sub-schema (embedded within List)
// Note: We don't use unique: true here because it creates a collection-wide unique index,
// not a per-document unique constraint. We handle uniqueness within a list via pre-save middleware.
const listItemSchema = new Schema<IListItemDocument>({
  id: {
    type: String,
    required: [true, 'Item ID is required'],
    // Removed unique: true - it doesn't work correctly for embedded documents
    // and creates a collection-wide index that causes duplicate key errors
  },
  text: {
    type: String,
    required: [true, 'Item text is required'],
    trim: true,
    maxlength: [500, 'Item text cannot exceed 500 characters'],
  },
  completed: {
    type: Boolean,
    default: false,
  },
  order: {
    type: Number,
    required: [true, 'Item order is required'],
    min: [0, 'Order must be non-negative'],
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters'],
  },
  quantity: {
    type: Number,
    min: [0, 'Quantity must be non-negative'],
  },
  category: {
    type: String,
    trim: true,
    maxlength: [100, 'Category cannot exceed 100 characters'],
  },
  priority: {
    type: String,
    enum: {
      values: ['low', 'medium', 'high'],
      message: 'Priority must be low, medium, or high',
    },
  },
  // Flag to track if retailer marked this item as completed
  markCompletedByRetailer: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
  _id: false, // Disable _id for embedded documents
});

// Define SharedUser sub-schema (embedded within List)
const sharedUserSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Shared user ID is required'],
  },
  permission: {
    type: String,
    enum: {
      values: ['read', 'write'],
      message: 'Permission must be read or write',
    },
    required: [true, 'Permission is required'],
  },
  sharedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  _id: false, // Disable _id for embedded documents
});

// Define main List schema
const listSchema = new Schema({
  name: {
    type: String,
    required: [true, 'List name is required'],
    trim: true,
    maxlength: [255, 'List name cannot exceed 255 characters'],
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    // Removed index: true - index is defined at schema level (including compound index)
  },
  items: [listItemSchema],
  color: {
    type: String,
    trim: true,
    match: [/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color'],
  },
  icon: {
    type: String,
    trim: true,
    maxlength: [50, 'Icon name cannot exceed 50 characters'],
  },
  isArchived: {
    type: Boolean,
    default: false,
    // Removed index: true - index is defined at schema level (including compound index)
  },
  sharedWith: [sharedUserSchema],
  // Reference to retailer user assigned to this list
  assignedRetailerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    // Removed index: true - index is defined at schema level to avoid duplicates
  },
  // Status of the list from retailer's perspective
  retailerStatus: {
    type: String,
    enum: {
      values: ['Received', 'Picking', 'Ready', 'Completed'],
      message: 'Retailer status must be Received, Picking, Ready, or Completed',
    },
  },
  // Timestamp when the list was assigned to the retailer
  // This is set only once when the list is first assigned and does not change on updates
  assignedAt: {
    type: Date,
  },
  // Bill amount entered by retailer when marking list as completed
  billAmount: {
    type: Number,
    min: [0, 'Bill amount must be non-negative'],
  },
}, {
  timestamps: true, // Automatically manage createdAt and updatedAt fields
});

// Create compound indexes for performance
listSchema.index({ userId: 1, isArchived: 1 });
listSchema.index({ 'sharedWith.userId': 1 });
listSchema.index({ assignedRetailerId: 1 });
listSchema.index({ updatedAt: -1 });
listSchema.index({ createdAt: -1 });

// Create text index for search functionality
listSchema.index({ name: 'text', 'items.text': 'text' });

// Pre-save middleware to validate and ensure item IDs are unique within the list
// This runs before saving to catch issues early and avoid database errors
listSchema.pre('save', function(next) {
  // Validate that all items have valid IDs
  // If any item is missing an ID, generate one automatically
  for (let i = 0; i < this.items.length; i++) {
    const item = this.items[i];
    
    // Check if item ID is missing or null or empty
    // Use type-safe check to avoid errors with null/undefined
    if (!item.id || item.id === null || item.id === undefined || 
        (typeof item.id === 'string' && item.id.trim() === '')) {
      // Generate a new ID for items missing one
      item.id = generateId();
    }
  }
  
  // Check for duplicate IDs within this list
  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  
  for (const item of this.items) {
    // Skip validation if item still doesn't have an ID (shouldn't happen after above)
    if (!item.id) {
      continue;
    }
    
    if (seenIds.has(item.id)) {
      duplicateIds.push(item.id);
    } else {
      seenIds.add(item.id);
    }
  }
  
  // If duplicates found after ID generation, this is a real error
  if (duplicateIds.length > 0) {
    return next(new Error(`Duplicate item IDs found within list: ${duplicateIds.join(', ')}`));
  }
  
  next();
});

// Instance method to add an item to the list
listSchema.methods.addItem = function(itemData: Partial<IListItemDocument>) {
  const newItem: IListItemDocument = {
    id: itemData.id || this.generateItemId(),
    text: itemData.text || '',
    completed: itemData.completed || false,
    order: itemData.order ?? (this.items?.length || 0),
    notes: itemData.notes,
    quantity: itemData.quantity,
    category: itemData.category,
    priority: itemData.priority,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  this.items = this.items || [];
  this.items.push(newItem);
  return newItem;
};

// Instance method to remove an item from the list
listSchema.methods.removeItem = function(itemId: string) {
  const itemIndex = this.items.findIndex((item: IListItemDocument) => item.id === itemId);
  if (itemIndex === -1) {
    throw new Error(`Item with ID ${itemId} not found`);
  }
  
  this.items.splice(itemIndex, 1);
  return true;
};

// Instance method to update an item in the list
listSchema.methods.updateItem = function(itemId: string, updates: Partial<IListItemDocument>) {
  const item = this.items.find((item: IListItemDocument) => item.id === itemId);
  if (!item) {
    throw new Error(`Item with ID ${itemId} not found`);
  }
  
  Object.assign(item, updates, { updatedAt: new Date() });
  return item;
};

// Instance method to reorder items
listSchema.methods.reorderItems = function(itemIds: string[]) {
  const reorderedItems: IListItemDocument[] = [];
  
  // Add items in the specified order
  for (const itemId of itemIds) {
    const item = this.items.find((item: IListItemDocument) => item.id === itemId);
    if (item) {
      item.order = reorderedItems.length;
      reorderedItems.push(item);
    }
  }
  
  // Add any remaining items that weren't in the reorder list
  for (const item of this.items) {
    if (!itemIds.includes(item.id)) {
      item.order = reorderedItems.length;
      reorderedItems.push(item);
    }
  }
  
  this.items = reorderedItems;
  return true;
};

// Static method to generate unique item ID
listSchema.statics.generateItemId = function(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Ensure only one model instance is created (important for Next.js hot reload)
const List: Model<IListDocument> =
  mongoose.models.List || mongoose.model<IListDocument>('List', listSchema);

export default List;
