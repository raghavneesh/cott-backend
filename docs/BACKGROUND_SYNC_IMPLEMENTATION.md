# Background Sync Implementation Guide

## Overview

This guide provides a step-by-step implementation plan for seamless background synchronization in the Grocery Helper app. The sync system ensures users can work offline while maintaining data consistency across devices.

## Simplified Sync Implementation

### Key Simplifications

1. **Single List Fetch**: `GET /api/lists` returns all lists with their items included
2. **Sync-First Operations**: All changes go through sync endpoints primarily
3. **Reduced API Surface**: Fewer endpoints to maintain and test
4. **Simpler Client Logic**: Less complex state management

### Updated Sync Service

```typescript
// services/sync/syncService.ts
interface SyncService {
  // Primary sync operations
  syncAll(): Promise<SyncResult>;
  getChanges(since: string): Promise<SyncChangesResponse>;
  
  // Fallback operations (when sync fails)
  createListDirect(data: CreateListRequest): Promise<List>;
  updateListDirect(id: string, data: UpdateListRequest): Promise<List>;
  deleteListDirect(id: string): Promise<void>;
  
  // Item operations (write-only)
  createItemDirect(listId: string, data: CreateListItemRequest): Promise<ListItem>;
  updateItemDirect(listId: string, itemId: string, data: UpdateListItemRequest): Promise<ListItem>;
  deleteItemDirect(listId: string, itemId: string): Promise<void>;
}
```

### Simplified Sync Flow

```typescript
class SimplifiedSyncService {
  async syncAll(): Promise<SyncResult> {
    try {
      // Get local changes since last sync
      const localChanges = await this.getLocalChanges();
      
      // Send to bulk sync endpoint
      const response = await apiClient.post('/api/sync/bulk', {
        lists: localChanges.lists,
        items: localChanges.items,
        lastSyncAt: this.getLastSyncTime(),
      });
      
      // Apply server changes to local storage
      await this.applyServerChanges(response.data);
      
      // Update sync timestamp
      await this.updateLastSyncTime(response.data.serverTimestamp);
      
      return { success: true, conflicts: response.data.conflicts };
    } catch (error) {
      // Fallback to individual operations
      return await this.fallbackSync();
    }
  }
  
  private async fallbackSync(): Promise<SyncResult> {
    // Use individual CRUD endpoints as fallback
    const pendingChanges = await this.getPendingChanges();
    
    for (const change of pendingChanges) {
      try {
        switch (change.operation) {
          case 'create':
            if (change.entityType === 'list') {
              await this.createListDirect(change.data);
            } else {
              await this.createItemDirect(change.listId, change.data);
            }
            break;
          case 'update':
            if (change.entityType === 'list') {
              await this.updateListDirect(change.entityId, change.data);
            } else {
              await this.updateItemDirect(change.listId, change.entityId, change.data);
            }
            break;
          case 'delete':
            if (change.entityType === 'list') {
              await this.deleteListDirect(change.entityId);
            } else {
              await this.deleteItemDirect(change.listId, change.entityId);
            }
            break;
        }
        
        // Mark as synced
        await this.markAsSynced(change.id);
      } catch (error) {
        console.error('Fallback sync failed:', error);
      }
    }
    
    return { success: true, conflicts: [] };
  }
}
```

### 2. Sync Queue Implementation

```typescript
// services/sync/syncQueue.ts
interface SyncQueueItem {
  id: string;
  operation: 'create' | 'update' | 'delete';
  entityType: 'list' | 'listItem';
  entityId: string;
  data?: any;
  timestamp: string;
  retryCount: number;
  maxRetries: number;
  priority: 'low' | 'normal' | 'high';
}

class SyncQueue {
  private queue: SyncQueueItem[] = [];
  private isProcessing = false;
  
  async add(item: Omit<SyncQueueItem, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const queueItem: SyncQueueItem = {
      ...item,
      id: generateId(),
      timestamp: new Date().toISOString(),
      retryCount: 0,
    };
    
    this.queue.push(queueItem);
    await this.saveQueue();
    
    // Trigger processing if not already running
    if (!this.isProcessing) {
      this.processQueue();
    }
  }
  
  async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) return;
    
    this.isProcessing = true;
    
    try {
      // Sort by priority and timestamp
      const sortedQueue = this.queue.sort((a, b) => {
        const priorityOrder = { high: 3, normal: 2, low: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      });
      
      for (const item of sortedQueue) {
        try {
          await this.processItem(item);
          this.removeFromQueue(item.id);
        } catch (error) {
          await this.handleItemError(item, error);
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }
  
  private async processItem(item: SyncQueueItem): Promise<void> {
    switch (item.entityType) {
      case 'list':
        await this.syncListOperation(item);
        break;
      case 'listItem':
        await this.syncItemOperation(item);
        break;
    }
  }
  
  private async handleItemError(item: SyncQueueItem, error: any): Promise<void> {
    item.retryCount++;
    
    if (item.retryCount >= item.maxRetries) {
      // Move to failed queue or notify user
      await this.handleFailedItem(item, error);
      this.removeFromQueue(item.id);
    } else {
      // Exponential backoff
      const delay = Math.pow(2, item.retryCount) * 1000;
      setTimeout(() => this.processQueue(), delay);
    }
  }
}
```

### 3. Background Sync Hook

```typescript
// hooks/useBackgroundSync.ts
export function useBackgroundSync() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [pendingChanges, setPendingChanges] = useState(0);
  
  const syncService = useMemo(() => new SyncService(), []);
  
  // Auto-sync on network reconnection
  useEffect(() => {
    const handleNetworkChange = (isConnected: boolean) => {
      if (isConnected && pendingChanges > 0) {
        triggerSync();
      }
    };
    
    NetInfo.addEventListener(handleNetworkChange);
    return () => NetInfo.removeEventListener(handleNetworkChange);
  }, [pendingChanges]);
  
  // Periodic sync when app is active
  useEffect(() => {
    const interval = setInterval(() => {
      if (pendingChanges > 0) {
        triggerSync();
      }
    }, 5 * 60 * 1000); // 5 minutes
    
    return () => clearInterval(interval);
  }, [pendingChanges]);
  
  const triggerSync = useCallback(async () => {
    if (syncStatus === 'syncing') return;
    
    setSyncStatus('syncing');
    
    try {
      const result = await syncService.syncAll();
      
      if (result.success) {
        setLastSyncAt(new Date().toISOString());
        setPendingChanges(0);
        setSyncStatus('synced');
      } else {
        setSyncStatus('error');
      }
    } catch (error) {
      setSyncStatus('error');
      console.error('Sync failed:', error);
    }
  }, [syncService, syncStatus]);
  
  const addToSyncQueue = useCallback(async (operation: SyncOperation) => {
    await syncService.addToQueue(operation);
    setPendingChanges(prev => prev + 1);
  }, [syncService]);
  
  return {
    syncStatus,
    lastSyncAt,
    pendingChanges,
    triggerSync,
    addToSyncQueue,
  };
}
```

### 4. Enhanced Lists Hook with Sync

```typescript
// hooks/useListsWithSync.ts
export function useListsWithSync() {
  const localStorage = useListsStorage();
  const { addToSyncQueue, syncStatus } = useBackgroundSync();
  
  // Enhanced create list with sync
  const createList = useCallback(async (name: string): Promise<string> => {
    // Create locally first for immediate UI update
    const listId = await localStorage.createList(name);
    
    // Add to sync queue for background processing
    await addToSyncQueue({
      operation: 'create',
      entityType: 'list',
      entityId: listId,
      data: { name },
      priority: 'normal',
    });
    
    return listId;
  }, [localStorage, addToSyncQueue]);
  
  // Enhanced update list with sync
  const updateList = useCallback(async (id: string, updates: Partial<List>): Promise<void> => {
    // Update locally first
    await localStorage.updateList(id, updates);
    
    // Add to sync queue
    await addToSyncQueue({
      operation: 'update',
      entityType: 'list',
      entityId: id,
      data: updates,
      priority: 'normal',
    });
  }, [localStorage, addToSyncQueue]);
  
  // Enhanced delete list with sync
  const deleteList = useCallback(async (id: string): Promise<void> => {
    // Delete locally first
    await localStorage.deleteList(id);
    
    // Add to sync queue
    await addToSyncQueue({
      operation: 'delete',
      entityType: 'list',
      entityId: id,
      priority: 'high', // High priority for deletions
    });
  }, [localStorage, addToSyncQueue]);
  
  return {
    ...localStorage,
    createList,
    updateList,
    deleteList,
    syncStatus,
  };
}
```

### 5. Conflict Resolution UI

```typescript
// components/sync/ConflictResolutionModal.tsx
interface ConflictResolutionModalProps {
  conflict: ConflictData;
  onResolve: (resolution: ConflictResolution) => void;
  onCancel: () => void;
}

export function ConflictResolutionModal({ conflict, onResolve, onCancel }: ConflictResolutionModalProps) {
  const [resolution, setResolution] = useState<'client' | 'server' | 'merge'>('client');
  
  return (
    <Modal visible={true} animationType="slide">
      <View style={styles.container}>
        <Text style={styles.title}>Sync Conflict Detected</Text>
        
        <Text style={styles.subtitle}>
          This {conflict.entityType} was modified on another device.
        </Text>
        
        <View style={styles.conflictContainer}>
          <View style={styles.version}>
            <Text style={styles.versionTitle}>Your Version</Text>
            <Text style={styles.versionData}>
              {JSON.stringify(conflict.clientData, null, 2)}
            </Text>
          </View>
          
          <View style={styles.version}>
            <Text style={styles.versionTitle}>Server Version</Text>
            <Text style={styles.versionData}>
              {JSON.stringify(conflict.serverData, null, 2)}
            </Text>
          </View>
        </View>
        
        <View style={styles.options}>
          <TouchableOpacity
            style={[styles.option, resolution === 'client' && styles.selectedOption]}
            onPress={() => setResolution('client')}
          >
            <Text>Keep My Version</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.option, resolution === 'server' && styles.selectedOption]}
            onPress={() => setResolution('server')}
          >
            <Text>Use Server Version</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.option, resolution === 'merge' && styles.selectedOption]}
            onPress={() => setResolution('merge')}
          >
            <Text>Merge Changes</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.actions}>
          <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
            <Text>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.resolveButton}
            onPress={() => onResolve({ type: resolution, conflictId: conflict.id })}
          >
            <Text>Resolve</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
```

### 6. Sync Status Indicator

```typescript
// components/sync/SyncStatusIndicator.tsx
export function SyncStatusIndicator() {
  const { syncStatus, lastSyncAt, pendingChanges } = useBackgroundSync();
  
  const getStatusColor = () => {
    switch (syncStatus) {
      case 'syncing': return '#FFA500';
      case 'synced': return '#4CAF50';
      case 'error': return '#F44336';
      default: return '#9E9E9E';
    }
  };
  
  const getStatusText = () => {
    switch (syncStatus) {
      case 'syncing': return 'Syncing...';
      case 'synced': return 'Synced';
      case 'error': return 'Sync Error';
      default: return 'Offline';
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={[styles.indicator, { backgroundColor: getStatusColor() }]} />
      <Text style={styles.text}>{getStatusText()}</Text>
      {pendingChanges > 0 && (
        <Text style={styles.pendingText}>({pendingChanges} pending)</Text>
      )}
      {lastSyncAt && (
        <Text style={styles.lastSyncText}>
          Last sync: {formatRelativeTime(lastSyncAt)}
        </Text>
      )}
    </View>
  );
}
```

## Implementation Steps

### Phase 1: Core Sync Infrastructure
1. Create sync service and queue management
2. Implement basic CRUD operations with sync queue
3. Add network status monitoring
4. Create sync status tracking

### Phase 2: Background Processing
1. Implement periodic sync triggers
2. Add retry logic with exponential backoff
3. Create conflict detection system
4. Add error handling and user notifications

### Phase 3: Conflict Resolution
1. Build conflict resolution UI
2. Implement merge strategies
3. Add user preference for conflict resolution
4. Test conflict scenarios

### Phase 4: Optimization
1. Implement incremental sync
2. Add compression for large payloads
3. Optimize sync frequency based on usage patterns
4. Add sync analytics and monitoring

## Testing Strategy

### Unit Tests
- Sync queue operations
- Conflict detection logic
- Retry mechanisms
- Error handling

### Integration Tests
- End-to-end sync flows
- Network interruption scenarios
- Conflict resolution workflows
- Performance under load

### Manual Testing
- Offline/online transitions
- Multiple device scenarios
- Large data sets
- Edge cases and error conditions

## Performance Considerations

### Memory Management
- Limit sync queue size
- Implement pagination for large datasets
- Use efficient data structures

### Network Optimization
- Batch operations when possible
- Compress payloads
- Implement delta sync for large lists

### Battery Optimization
- Reduce sync frequency when app is backgrounded
- Use efficient background processing
- Minimize CPU usage during sync

This implementation provides a robust foundation for seamless background synchronization while maintaining excellent user experience and data consistency.
