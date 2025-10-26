/**
 * Conflict Detection Utilities
 * Detect and handle sync conflicts between client and server data
 */

import type { IConflictResolution } from '@/types/list.types';

/**
 * Detect if there's a conflict between server and client versions of an entity
 * @param serverEntity - The entity from the server
 * @param clientEntity - The entity from the client
 * @param lastSyncAt - The timestamp of the last successful sync
 * @returns IConflictResolution object if conflict exists, null otherwise
 */
export function detectConflict(
  serverEntity: any,
  clientEntity: any,
  lastSyncAt: string
): IConflictResolution | null {
  if (!serverEntity || !clientEntity || !lastSyncAt) {
    return null;
  }

  const serverUpdated = new Date(serverEntity.updatedAt);
  const lastSync = new Date(lastSyncAt);

  // Conflict exists if server was modified after the last sync
  if (serverUpdated > lastSync) {
    return {
      entityType: serverEntity.items ? 'list' : 'listItem',
      entityId: serverEntity._id || serverEntity.id,
      clientVersion: clientEntity,
      serverVersion: serverEntity,
      conflictReason: 'Modified on server after last sync'
    };
  }

  return null;
}

/**
 * Detect conflicts for multiple entities in bulk sync
 * @param serverEntities - Array of server entities
 * @param clientEntities - Array of client entities
 * @param lastSyncAt - The timestamp of the last successful sync
 * @returns Array of conflict resolutions
 */
export function detectBulkConflicts(
  serverEntities: any[],
  clientEntities: any[],
  lastSyncAt: string
): IConflictResolution[] {
  const conflicts: IConflictResolution[] = [];
  const serverMap = new Map(serverEntities.map(entity => [entity._id || entity.id, entity]));

  for (const clientEntity of clientEntities) {
    const entityId = clientEntity._id || clientEntity.id;
    const serverEntity = serverMap.get(entityId);

    if (serverEntity) {
      const conflict = detectConflict(serverEntity, clientEntity, lastSyncAt);
      if (conflict) {
        conflicts.push(conflict);
      }
    }
  }

  return conflicts;
}

/**
 * Merge two versions of a list item using a simple merge strategy
 * @param clientItem - The client version of the item
 * @param serverItem - The server version of the item
 * @returns Merged item with conflict resolution
 */
export function mergeListItem(clientItem: any, serverItem: any): any {
  const merged = { ...serverItem };

  // For list items, we can merge most fields
  // Priority: client > server for most fields, but keep server timestamps
  if (clientItem.text !== serverItem.text) {
    // If text differs, prefer client version but add note
    merged.text = clientItem.text;
    merged.notes = `${merged.notes || ''}\n[Merged: Text updated from client]`.trim();
  }

  if (clientItem.completed !== serverItem.completed) {
    // For completion status, prefer the more recent change
    const clientTime = new Date(clientItem.updatedAt);
    const serverTime = new Date(serverItem.updatedAt);
    merged.completed = clientTime > serverTime ? clientItem.completed : serverItem.completed;
  }

  if (clientItem.quantity !== serverItem.quantity) {
    merged.quantity = clientItem.quantity || serverItem.quantity;
  }

  if (clientItem.category !== serverItem.category) {
    merged.category = clientItem.category || serverItem.category;
  }

  if (clientItem.priority !== serverItem.priority) {
    merged.priority = clientItem.priority || serverItem.priority;
  }

  // Always use the latest updatedAt
  merged.updatedAt = new Date();

  return merged;
}

/**
 * Merge two versions of a list using a simple merge strategy
 * @param clientList - The client version of the list
 * @param serverList - The server version of the list
 * @returns Merged list with conflict resolution
 */
export function mergeList(clientList: any, serverList: any): any {
  const merged = { ...serverList };

  // Merge basic list properties
  if (clientList.name !== serverList.name) {
    merged.name = clientList.name;
  }

  if (clientList.color !== serverList.color) {
    merged.color = clientList.color || serverList.color;
  }

  if (clientList.icon !== serverList.icon) {
    merged.icon = clientList.icon || serverList.icon;
  }

  // For items, we need to merge the arrays
  // This is complex, so we'll use a simple strategy: prefer server items
  // In a real implementation, you might want more sophisticated merging
  const clientItemMap = new Map(clientList.items?.map((item: any) => [item.id, item]) || []);
  const serverItemMap = new Map(serverList.items?.map((item: any) => [item.id, item]) || []);

  const mergedItems: any[] = [];

  // Add all server items first
  for (const [itemId, serverItem] of serverItemMap) {
    const clientItem = clientItemMap.get(itemId);
    if (clientItem) {
      // Merge if both exist
      mergedItems.push(mergeListItem(clientItem, serverItem));
    } else {
      // Server only
      mergedItems.push(serverItem);
    }
  }

  // Add client-only items
  for (const [itemId, clientItem] of clientItemMap) {
    if (!serverItemMap.has(itemId)) {
      mergedItems.push(clientItem);
    }
  }

  merged.items = mergedItems;
  merged.updatedAt = new Date();

  return merged;
}

/**
 * Resolve a conflict using the specified resolution strategy
 * @param conflict - The conflict to resolve
 * @param resolution - The resolution strategy
 * @returns The resolved entity
 */
export function resolveConflict(
  conflict: IConflictResolution,
  resolution: 'client' | 'server' | 'merge'
): any {
  switch (resolution) {
    case 'client':
      return conflict.clientVersion;
    case 'server':
      return conflict.serverVersion;
    case 'merge':
      if (conflict.entityType === 'list') {
        return mergeList(conflict.clientVersion, conflict.serverVersion);
      } else {
        return mergeListItem(conflict.clientVersion, conflict.serverVersion);
      }
    default:
      throw new Error(`Unknown resolution strategy: ${resolution}`);
  }
}
