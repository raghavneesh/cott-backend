/**
 * Retailer List Detail Page
 * Shows all items in a list with checkboxes for markCompletedByRetailer
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import type { IList, IListItem } from '@/types/list.types';

export default function RetailerListDetailPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const listId = params?.listId as string;

  const [list, setList] = useState<IList | null>(null);
  const [userName, setUserName] = useState<string>('Loading...');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Redirect if not authenticated or not a retailer
  useEffect(() => {
    if (!authLoading && (!user || user.userType !== 'retailer')) {
      router.push('/retailers/login');
    }
  }, [user, authLoading, router]);

  // Fetch list details
  useEffect(() => {
    const fetchList = async () => {
      if (!user || user.userType !== 'retailer' || !listId) return;

      try {
        setIsLoading(true);
        setError('');

        const retailerId = user._id;

        // Fetch list details
        const listResponse = await fetch(`/api/retailer/${retailerId}/lists/${listId}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          },
        });

        const listData = await listResponse.json();

        if (!listResponse.ok || !listData.success) {
          setError(listData.error || 'Failed to load list');
          setIsLoading(false);
          return;
        }

        setList(listData.data);

        // Fetch user name (list owner)
        try {
          const userResponse = await fetch(`/api/users/${listData.data.userId}`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
            },
          });
          const userData = await userResponse.json();
          setUserName(userData.user?.name || 'Unknown User');
        } catch {
          setUserName('Unknown User');
        }
      } catch (err) {
        console.error('Error fetching list:', err);
        setError('An error occurred while loading the list');
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.userType === 'retailer' && listId) {
      fetchList();
    }
  }, [user, listId, router]);

  // Handle status change
  const handleStatusChange = async (newStatus: 'Received' | 'Picking' | 'Ready' | 'Completed') => {
    if (!user || !list) return;

    setUpdatingStatus(true);

    try {
      const retailerId = user._id;

      const response = await fetch(
        `/api/retailer/${retailerId}/lists/${listId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to update status');
      }

      // Update local state
      if (list) {
        setList({ ...list, retailerStatus: newStatus });
      }
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update status. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handle checkbox change for markCompletedByRetailer
  const handleItemToggle = async (itemId: string, currentValue: boolean) => {
    if (!user || !list) return;

    setUpdatingItems(prev => new Set(prev).add(itemId));

    try {
      const retailerId = user._id;
      const newValue = !currentValue;

      const response = await fetch(
        `/api/retailer/${retailerId}/lists/${listId}/items/${itemId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          },
          body: JSON.stringify({
            markCompletedByRetailer: newValue,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to update item');
      }

      // Update local state with the full updated list from server
      // This ensures we get the updated status if it was auto-updated
      if (data.data) {
        setList(data.data);
      } else if (list) {
        // Fallback: update local state manually
        const updatedItems = list.items.map(item =>
          item.id === itemId
            ? { ...item, markCompletedByRetailer: newValue, completed: newValue }
            : item
        );
        
        // Check if all items are now checked and update status accordingly
        const allItemsChecked = updatedItems.length > 0 && 
          updatedItems.every(item => item.markCompletedByRetailer === true);
        
        const updatedStatus = allItemsChecked && 
          list.retailerStatus !== 'Picking' && 
          list.retailerStatus !== 'Ready' && 
          list.retailerStatus !== 'Completed'
          ? 'Picking'
          : list.retailerStatus;
        
        setList({ ...list, items: updatedItems, retailerStatus: updatedStatus });
      }
    } catch (err) {
      console.error('Error updating item:', err);
      alert('Failed to update item. Please try again.');
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  // Format date for display
  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user || user.userType !== 'retailer') {
    return null; // Will redirect in useEffect
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-red-600 mb-6">{error}</p>
            <Link href="/retailers/dashboard">
              <Button className="bg-orange-500 hover:bg-orange-600">
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!list) {
    return null;
  }

  const itemCount = list.items?.length || 0;
  const completedCount = list.items?.filter(item => item.markCompletedByRetailer).length || 0;
  const sortedItems = [...(list.items || [])].sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4 mb-8">
        <div className="max-w-7xl mx-auto px-5 flex justify-between items-center">
          <div>
            <Link href="/retailers/dashboard" className="text-sm text-gray-600 hover:text-gray-900 mb-2 block">
              ← Back to Dashboard
            </Link>
            <h1 className="text-2xl font-semibold text-gray-900">
              {list.name}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="status-select" className="text-sm font-medium text-gray-700">
              Status:
            </label>
            <select
              id="status-select"
              value={list.retailerStatus || 'Received'}
              onChange={(e) => handleStatusChange(e.target.value as 'Received' | 'Picking' | 'Ready' | 'Completed')}
              disabled={updatingStatus}
              className={`
                px-3 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium
                focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500
                disabled:opacity-50 disabled:cursor-not-allowed
                cursor-pointer
              `}
              style={{
                backgroundColor: getStatusColor(list.retailerStatus || 'Received'),
                color: 'white',
              }}
            >
              <option value="Received">Received</option>
              <option value="Picking">Picking</option>
              <option value="Ready">Ready</option>
              <option value="Completed">Completed</option>
            </select>
            {updatingStatus && (
              <span className="text-xs text-gray-500">Updating...</span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-5">
        {/* List Info Card */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-6 text-sm text-gray-600">
              <div>
                <strong className="text-gray-900">Customer:</strong> {userName}
              </div>
              <div>
                <strong className="text-gray-900">Total Items:</strong> {itemCount}
              </div>
              <div>
                <strong className="text-gray-900">Completed:</strong> {completedCount} / {itemCount}
              </div>
              <div>
                <strong className="text-gray-900">Assigned:</strong> {formatDate(list.updatedAt)}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items List */}
        <Card>
          <CardHeader>
            <CardTitle>Items ({itemCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {sortedItems.length === 0 ? (
              <p className="text-gray-600 text-center py-12">
                No items in this list.
              </p>
            ) : (
              <div className="space-y-3">
                {sortedItems.map((item) => (
                  <ListItem
                    key={item.id}
                    item={item}
                    isUpdating={updatingItems.has(item.id)}
                    onToggle={() => handleItemToggle(item.id, item.markCompletedByRetailer || false)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// List Item Component
function ListItem({
  item,
  isUpdating,
  onToggle,
}: {
  item: IListItem;
  isUpdating: boolean;
  onToggle: () => void;
}) {
  const isCompleted = item.markCompletedByRetailer || false;

  return (
    <div className={`
      flex items-start gap-3 p-4 rounded-lg border transition-colors
      ${isCompleted 
        ? 'bg-orange-50 border-orange-200' 
        : 'bg-gray-50 border-gray-200'
      }
    `}>
      <Checkbox
        checked={isCompleted}
        onCheckedChange={onToggle}
        disabled={isUpdating}
        className="mt-0.5 flex-shrink-0"
      />
      <div 
        className={`flex-1 ${isUpdating ? 'cursor-not-allowed' : 'cursor-pointer'}`} 
        onClick={isUpdating ? undefined : onToggle}
      >
        <div className={`
          text-base mb-1
          ${isCompleted 
            ? 'text-gray-600 line-through font-medium' 
            : 'text-gray-900 font-normal'
          }
        `}>
          {item.text}
        </div>
        {(item.quantity || item.notes || item.category) && (
          <div className="text-sm text-gray-600 mt-2">
            {item.quantity && (
              <span className="mr-3">Qty: {item.quantity}</span>
            )}
            {item.category && (
              <span className="mr-3">Category: {item.category}</span>
            )}
            {item.notes && (
              <div className="mt-1 italic">
                Note: {item.notes}
              </div>
            )}
          </div>
        )}
      </div>
      {isUpdating && (
        <div className="text-xs text-gray-500 mt-1">
          Updating...
        </div>
      )}
    </div>
  );
}

// Helper function to get status color
function getStatusColor(status: string): string {
  switch (status) {
    case 'Received':
      return '#fa7f05';
    case 'Picking':
      return '#0070f3';
    case 'Ready':
      return '#28a745';
    case 'Completed':
      return '#6c757d';
    default:
      return '#999';
  }
}
