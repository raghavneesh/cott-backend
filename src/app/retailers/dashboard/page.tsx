/**
 * Retailer Dashboard Page
 * Shows all lists assigned to the retailer in descending order
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4 mb-8">
        <div className="max-w-7xl mx-auto px-5 flex justify-between items-center">
          <h1 className="text-2xl font-semibold text-gray-900">Retailer Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{user.name}</span>
            <Button
              onClick={logout}
              variant="outline"
              size="sm"
            >
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-5">
        {/* View Mode Toggle */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Assigned Lists ({lists.length})
          </h2>
          <div className="flex gap-2">
            <Button
              onClick={() => setViewMode('list')}
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              className={viewMode === 'list' ? 'bg-orange-500 hover:bg-orange-600' : ''}
            >
              List View
            </Button>
            <Button
              onClick={() => setViewMode('kanban')}
              variant={viewMode === 'kanban' ? 'default' : 'outline'}
              size="sm"
              className={viewMode === 'kanban' ? 'bg-orange-500 hover:bg-orange-600' : ''}
            >
              Kanban View
            </Button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        {/* Lists Display */}
        {lists.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-600">
              <p className="text-lg">No lists assigned yet.</p>
            </CardContent>
          </Card>
        ) : viewMode === 'list' ? (
          <div className="space-y-4">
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
        const response = await fetch(`/api/users/${list.userId}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          },
        });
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
    <Link href={`/retailers/lists/${list._id}`} className="block">
      <Card className="hover:shadow-lg transition-shadow cursor-pointer border border-gray-200">
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h3 className="text-lg font-semibold mb-2 text-gray-900">
                {list.name}
              </h3>
              <div className="flex gap-4 text-sm text-gray-600">
                <span>👤 {userName}</span>
                <span>📦 {itemCount} item{itemCount !== 1 ? 's' : ''}</span>
                {completedCount > 0 && (
                  <span className="text-orange-600 font-medium">
                    ✓ {completedCount} completed
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              {list.retailerStatus && (
                <Badge
                  className="mb-2"
                  style={{ backgroundColor: getStatusColor(list.retailerStatus) }}
                >
                  {list.retailerStatus}
                </Badge>
              )}
              <div className="text-xs text-gray-500 mt-2">
                Assigned {formatDate(list.updatedAt)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {listsByStatus.map(({ status, lists: statusLists }) => (
        <Card key={status} className="min-h-[400px]">
          <CardHeader className="pb-3 border-b-2" style={{ borderBottomColor: getStatusColor(status) }}>
            <CardTitle className="text-base">
              {status} ({statusLists.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {statusLists.map((list) => (
              <Link key={list._id} href={`/retailers/lists/${list._id}`} className="block">
                <Card className="bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer border border-gray-200">
                  <CardContent className="p-3">
                    <div className="text-sm font-semibold mb-1 text-gray-900">
                      {list.name}
                    </div>
                    <div className="text-xs text-gray-600">
                      {list.items?.length || 0} items
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {formatDate(list.updatedAt)}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </CardContent>
        </Card>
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
