/**
 * List Model
 * Stores grocery lists with embedded list items for optimal performance
 */

import mongoose, { Schema, Model } from 'mongoose';
import type { IListDocument, IListItemDocument } from '@/types/list.types';

// Define ListItem sub-schema (embedded within List)
const listItemSchema = new Schema<IListItemDocument>({
  id: {
    type: String,
    required: [true, 'Item ID is required'],
    unique: true,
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
    index: true,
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
    index: true,
  },
  sharedWith: [sharedUserSchema],
  // Reference to retailer user assigned to this list
  assignedRetailerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  // Status of the list from retailer's perspective
  retailerStatus: {
    type: String,
    enum: {
      values: ['Received', 'Picking', 'Ready', 'Completed'],
      message: 'Retailer status must be Received, Picking, Ready, or Completed',
    },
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

// Pre-save middleware to ensure item IDs are unique within the list
listSchema.pre('save', function(next) {
  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  
  for (const item of this.items) {
    if (seenIds.has(item.id)) {
      duplicateIds.push(item.id);
    } else {
      seenIds.add(item.id);
    }
  }
  
  if (duplicateIds.length > 0) {
    return next(new Error(`Duplicate item IDs found: ${duplicateIds.join(', ')}`));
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
