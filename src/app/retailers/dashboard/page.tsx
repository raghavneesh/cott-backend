/**
 * Retailer Dashboard Page
 * Shows all lists assigned to the retailer in descending order
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';
import type { IList } from '@/types/list.types';

export default function RetailerDashboardPage() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [lists, setLists] = useState<IList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');

  // Redirect if not authenticated or not a retailer
  useEffect(() => {
    if (!authLoading && (!user || user.userType !== 'retailer')) {
      router.push('/retailers/login');
    }
  }, [user, authLoading, router]);

  // Fetch lists assigned to retailer
  useEffect(() => {
    const fetchLists = async () => {
      if (!user || user.userType !== 'retailer') return;

      try {
        setIsLoading(true);
        setError('');

        // Get retailer ID (use _id for now, could be retailerProfileId slug later)
        const retailerId = user._id;

        const response = await fetch(`/api/retailer/${retailerId}/lists`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          setError(data.error || 'Failed to load lists');
          setIsLoading(false);
          return;
        }

        // Sort lists by updatedAt descending (most recent first)
        const sortedLists = (data.data?.lists || []).sort((a: IList, b: IList) => {
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });

        setLists(sortedLists);
      } catch (err) {
        console.error('Error fetching lists:', err);
        setError('An error occurred while loading lists');
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.userType === 'retailer') {
      fetchLists();
    }
  }, [user]);

  // Format date for display
  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return d.toLocaleDateString();
  };

  // Get user name for a list (we'll need to fetch this)
  const getUserName = async (userId: string): Promise<string> => {
    try {
      const response = await fetch(`/api/users/${userId}`);
      const data = await response.json();
      return data.user?.name || 'Unknown User';
    } catch {
      return 'Unknown User';
    }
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
          <h1 style={{ fontSize: '24px', fontWeight: '600', color: '#333' }}>
            Retailer Dashboard
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{ fontSize: '14px', color: '#666' }}>{user.name}</span>
            <button
              onClick={logout}
              style={{
                padding: '8px 16px',
                background: '#f0f0f0',
                color: '#333',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#e0e0e0'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#f0f0f0'}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
        {/* View Mode Toggle */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#333' }}>
            Assigned Lists ({lists.length})
          </h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '8px 16px',
                background: viewMode === 'list' ? '#fa7f05' : '#f0f0f0',
                color: viewMode === 'list' ? 'white' : '#333',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
            >
              List View
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              style={{
                padding: '8px 16px',
                background: viewMode === 'kanban' ? '#fa7f05' : '#f0f0f0',
                color: viewMode === 'kanban' ? 'white' : '#333',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
            >
              Kanban View
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            background: '#fee',
            color: '#c33',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '20px',
            fontSize: '14px'
          }}>
            {error}
          </div>
        )}

        {/* Lists Display */}
        {lists.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: '8px',
            padding: '60px 20px',
            textAlign: 'center',
            color: '#666'
          }}>
            <p style={{ fontSize: '16px' }}>No lists assigned yet.</p>
          </div>
        ) : viewMode === 'list' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {lists.map((list) => (
              <ListCard key={list._id} list={list} formatDate={formatDate} />
            ))}
          </div>
        ) : (
          <KanbanBoard lists={lists} formatDate={formatDate} />
        )}
      </div>
    </div>
  );
}

// List Card Component
function ListCard({ list, formatDate }: { list: IList; formatDate: (date: Date | string) => string }) {
  const [userName, setUserName] = useState<string>('Loading...');

  useEffect(() => {
    // Fetch user name
    const fetchUserName = async () => {
      try {
        const response = await fetch(`/api/users/${list.userId}`);
        const data = await response.json();
        setUserName(data.user?.name || 'Unknown User');
      } catch {
        setUserName('Unknown User');
      }
    };
    fetchUserName();
  }, [list.userId]);

  const itemCount = list.items?.length || 0;
  const completedCount = list.items?.filter(item => item.markCompletedByRetailer).length || 0;

  return (
    <Link href={`/retailers/lists/${list._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div style={{
        background: 'white',
        borderRadius: '8px',
        padding: '20px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        cursor: 'pointer',
        transition: 'transform 0.2s, box-shadow 0.2s',
        border: '1px solid #e0e0e0'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
      }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: '#333' }}>
              {list.name}
            </h3>
            <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#666' }}>
              <span>👤 {userName}</span>
              <span>📦 {itemCount} item{itemCount !== 1 ? 's' : ''}</span>
              {completedCount > 0 && (
                <span style={{ color: '#fa7f05' }}>✓ {completedCount} completed</span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            {list.retailerStatus && (
              <span style={{
                padding: '4px 12px',
                background: getStatusColor(list.retailerStatus),
                color: 'white',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                {list.retailerStatus}
              </span>
            )}
            <div style={{ fontSize: '12px', color: '#999', marginTop: '8px' }}>
              Assigned {formatDate(list.updatedAt)}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

// Kanban Board Component
function KanbanBoard({ lists, formatDate }: { lists: IList[]; formatDate: (date: Date | string) => string }) {
  const statuses: Array<'Received' | 'Picking' | 'Ready' | 'Completed'> = ['Received', 'Picking', 'Ready', 'Completed'];
  
  const listsByStatus = statuses.map(status => ({
    status,
    lists: lists.filter(list => list.retailerStatus === status)
  }));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
      {listsByStatus.map(({ status, lists: statusLists }) => (
        <div key={status} style={{
          background: 'white',
          borderRadius: '8px',
          padding: '16px',
          minHeight: '400px'
        }}>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '600',
            marginBottom: '16px',
            paddingBottom: '12px',
            borderBottom: '2px solid ' + getStatusColor(status)
          }}>
            {status} ({statusLists.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {statusLists.map((list) => (
              <Link key={list._id} href={`/retailers/lists/${list._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{
                  background: '#f9f9f9',
                  borderRadius: '6px',
                  padding: '12px',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                  border: '1px solid #e0e0e0'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f0f0f0'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#f9f9f9'}
                >
                  <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: '#333' }}>
                    {list.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    {list.items?.length || 0} items
                  </div>
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>
                    {formatDate(list.updatedAt)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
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

