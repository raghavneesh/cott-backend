/**
 * MongoDB connection utility
 * Manages database connection with connection pooling
 */

import mongoose from 'mongoose';

// Define type for cached connection
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Track connection state globally
declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

// Initialize global mongoose cache if not exists
const cached: MongooseCache = global.mongooseCache ?? { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Connect to MongoDB with connection pooling
 * 
 * This function is designed to be called on EVERY request, but it's optimized:
 * - First call: Creates new connection (~100-500ms)
 * - Subsequent calls: Returns cached connection (<1ms)
 * 
 * The connection is cached globally and reused across all requests
 * in the same Node.js instance. This is the recommended pattern for
 * Next.js serverless environments.
 * 
 * @returns Mongoose connection instance (cached or new)
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  // Validate MongoDB URI
  if (!process.env.MONGODB_URI) {
    throw new Error('Please define MONGODB_URI environment variable');
  }

  // Return existing connection if available (fast path)
  // This is what happens on 99% of requests after the first one
  if (cached.conn) {
    return cached.conn;
  }

  // Create new connection if no existing promise
  if (!cached.promise) {
    const opts = {
      bufferCommands: false, // Disable mongoose buffering
    };

    cached.promise = mongoose.connect(process.env.MONGODB_URI, opts);
  }

  try {
    // Wait for connection to establish
    cached.conn = await cached.promise;
  } catch (error) {
    // Clear promise on error to allow retry
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

/**
 * Disconnect from MongoDB
 * Use for cleanup in tests or shutdown
 */
export async function disconnectFromDatabase(): Promise<void> {
  if (cached.conn) {
    await cached.conn.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}

