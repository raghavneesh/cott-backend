/**
 * Retailer List Detail Page
 * Shows all items in a list with checkboxes for markCompletedByRetailer
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';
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
          const userResponse = await fetch(`/api/users/${listData.data.userId}`);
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

      // Update local state
      if (list) {
        const updatedItems = list.items.map(item =>
          item.id === itemId
            ? { ...item, markCompletedByRetailer: newValue, completed: newValue }
            : item
        );
        setList({ ...list, items: updatedItems });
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
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: '18px', color: '#666' }}>Loading...</div>
      </div>
    );
  }

  if (!user || user.userType !== 'retailer') {
    return null; // Will redirect in useEffect
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          background: 'white',
          borderRadius: '8px',
          padding: '40px',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
          textAlign: 'center'
        }}>
          <p style={{ color: '#c33', marginBottom: '20px' }}>{error}</p>
          <Link href="/retailers/dashboard">
            <button style={{
              padding: '12px 24px',
              background: '#fa7f05',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '16px',
              cursor: 'pointer'
            }}>
              Back to Dashboard
            </button>
          </Link>
        </div>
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
    <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      {/* Header */}
      <header style={{
        background: 'white',
        borderBottom: '1px solid #e0e0e0',
        padding: '16px 0',
        marginBottom: '32px'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <Link href="/retailers/dashboard" style={{ textDecoration: 'none', color: '#666', fontSize: '14px', marginBottom: '8px', display: 'block' }}>
              ← Back to Dashboard
            </Link>
            <h1 style={{ fontSize: '24px', fontWeight: '600', color: '#333' }}>
              {list.name}
            </h1>
          </div>
          {list.retailerStatus && (
            <span style={{
              padding: '6px 16px',
              background: getStatusColor(list.retailerStatus),
              color: 'white',
              borderRadius: '16px',
              fontSize: '14px',
              fontWeight: '500'
            }}>
              {list.retailerStatus}
            </span>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
        {/* List Info Card */}
        <div style={{
          background: 'white',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '24px',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ display: 'flex', gap: '24px', fontSize: '14px', color: '#666' }}>
            <div>
              <strong style={{ color: '#333' }}>Customer:</strong> {userName}
            </div>
            <div>
              <strong style={{ color: '#333' }}>Total Items:</strong> {itemCount}
            </div>
            <div>
              <strong style={{ color: '#333' }}>Completed:</strong> {completedCount} / {itemCount}
            </div>
            <div>
              <strong style={{ color: '#333' }}>Assigned:</strong> {formatDate(list.updatedAt)}
            </div>
          </div>
        </div>

        {/* Items List */}
        <div style={{
          background: 'white',
          borderRadius: '8px',
          padding: '24px',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '20px', color: '#333' }}>
            Items ({itemCount})
          </h2>

          {sortedItems.length === 0 ? (
            <p style={{ color: '#666', textAlign: 'center', padding: '40px' }}>
              No items in this list.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
        </div>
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
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12px',
      padding: '16px',
      background: isCompleted ? '#FFF4E6' : '#f9f9f9',
      borderRadius: '6px',
      border: `1px solid ${isCompleted ? '#FFE5CC' : '#e0e0e0'}`,
      transition: 'background 0.2s'
    }}>
      <input
        type="checkbox"
        checked={isCompleted}
        onChange={onToggle}
        disabled={isUpdating}
        style={{
          width: '20px',
          height: '20px',
          cursor: isUpdating ? 'not-allowed' : 'pointer',
          accentColor: '#fa7f05',
          marginTop: '2px',
          flexShrink: 0
        }}
      />
      <div style={{ flex: 1 }}>
        <div style={{
          fontSize: '16px',
          fontWeight: isCompleted ? '500' : '400',
          color: isCompleted ? '#666' : '#333',
          textDecoration: isCompleted ? 'line-through' : 'none',
          marginBottom: '4px'
        }}>
          {item.text}
        </div>
        {(item.quantity || item.notes || item.category) && (
          <div style={{ fontSize: '14px', color: '#666', marginTop: '8px' }}>
            {item.quantity && (
              <span style={{ marginRight: '12px' }}>Qty: {item.quantity}</span>
            )}
            {item.category && (
              <span style={{ marginRight: '12px' }}>Category: {item.category}</span>
            )}
            {item.notes && (
              <div style={{ marginTop: '4px', fontStyle: 'italic' }}>
                Note: {item.notes}
              </div>
            )}
          </div>
        )}
      </div>
      {isUpdating && (
        <div style={{ fontSize: '12px', color: '#999', marginTop: '2px' }}>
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

