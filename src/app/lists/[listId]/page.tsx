/**
 * User List Detail Page
 * Shows list details with items and a send button to assign retailer
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { IList, IListItem } from '@/types/list.types';
import type { IUser, IRetailerProfile } from '@/types/user.types';

export default function UserListDetailPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const listId = params?.listId as string;

  const [list, setList] = useState<IList | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUsedRetailer, setLastUsedRetailer] = useState<{
    user: IUser;
    profile: IRetailerProfile | null;
  } | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);

  // Redirect if not authenticated or not a regular user
  useEffect(() => {
    if (!authLoading && (!user || user.userType !== 'regular')) {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  // Fetch list details and last used retailer
  useEffect(() => {
    const fetchData = async () => {
      if (!user || user.userType !== 'regular' || !listId) return;

      try {
        setIsLoading(true);
        setError('');

        // Fetch list details
        const listResponse = await fetch(`/api/lists/${listId}`, {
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

        // Fetch attached retailers to get the last used one
        const retailersResponse = await fetch('/api/users/retailers/attached', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          },
        });

        const retailersData = await retailersResponse.json();

        if (retailersResponse.ok && retailersData.success && retailersData.data?.length > 0) {
          // Get the first retailer (already sorted by lastUsed descending)
          const firstRetailer = retailersData.data[0];
          setLastUsedRetailer({
            user: firstRetailer.user,
            profile: firstRetailer.profile,
          });
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('An error occurred while loading the list');
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.userType === 'regular' && listId) {
      fetchData();
    }
  }, [user, listId, router]);

  // Handle assign retailer button click
  const handleAssignRetailer = async () => {
    if (!user || !list || !lastUsedRetailer || isAssigning) return;

    // Check if list has items
    if (!list.items || list.items.length === 0) {
      alert('Please add items to the list before assigning to a retailer');
      return;
    }

    // Check if list is already assigned
    if (list.assignedRetailerId) {
      alert('This list is already assigned to a retailer');
      return;
    }

    setIsAssigning(true);

    try {
      const response = await fetch(`/api/lists/${listId}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          retailerId: lastUsedRetailer.user._id,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to assign retailer');
      }

      // Update local state
      setList({
        ...list,
        assignedRetailerId: lastUsedRetailer.user._id,
        retailerStatus: 'Received',
        assignedAt: new Date(),
      });

      alert('List assigned to retailer successfully!');
    } catch (err) {
      console.error('Error assigning retailer:', err);
      alert(err instanceof Error ? err.message : 'Failed to assign retailer. Please try again.');
    } finally {
      setIsAssigning(false);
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

  if (!user || user.userType !== 'regular') {
    return null; // Will redirect in useEffect
  }

  const itemCount = list?.items?.length || 0;
  const hasItems = itemCount > 0;
  const isAssigned = !!list?.assignedRetailerId;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4">
        <div className="max-w-7xl mx-auto px-5 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                ← Back
              </Button>
            </Link>
            <h1 className="text-2xl font-semibold text-gray-900">List Details</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-5 py-8">
        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        {list && (
          <>
            {/* List Info Card */}
            <Card className="mb-6">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl mb-2">{list.name}</CardTitle>
                    <CardDescription>
                      Created {formatDate(list.createdAt)}
                      {list.updatedAt && ` • Updated ${formatDate(list.updatedAt)}`}
                    </CardDescription>
                  </div>
                  {isAssigned && (
                    <Badge className="bg-green-500">
                      Assigned to Retailer
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-600">
                  <p>Items: {itemCount}</p>
                  {list.assignedRetailerId && list.retailerStatus && (
                    <p className="mt-2">
                      Status: <Badge>{list.retailerStatus}</Badge>
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Items List */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Items ({itemCount})</CardTitle>
              </CardHeader>
              <CardContent>
                {itemCount === 0 ? (
                  <p className="text-gray-600 text-center py-12">
                    No items in this list. Add items to assign to a retailer.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {list.items.map((item: IListItem, index: number) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-md"
                      >
                        <span className="text-sm font-medium text-gray-700 w-8">
                          {index + 1}.
                        </span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{item.text}</p>
                          {item.quantity && (
                            <p className="text-xs text-gray-500">Quantity: {item.quantity}</p>
                          )}
                          {item.category && (
                            <p className="text-xs text-gray-500">Category: {item.category}</p>
                          )}
                        </div>
                        {item.completed && (
                          <Badge className="bg-green-500">Completed</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Send Button Section - Fixed at Bottom */}
            {!isAssigned && lastUsedRetailer && (
              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg p-4">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 mb-1">
                      Assign to Retailer
                    </p>
                    <p className="text-xs text-gray-600">
                      {lastUsedRetailer.profile?.businessName || lastUsedRetailer.user.name}
                      {lastUsedRetailer.profile?.businessName && lastUsedRetailer.user.name !== lastUsedRetailer.profile.businessName && (
                        <span> • {lastUsedRetailer.user.name}</span>
                      )}
                    </p>
                  </div>
                  <Button
                    onClick={handleAssignRetailer}
                    disabled={!hasItems || isAssigning}
                    className={`
                      bg-green-500 hover:bg-green-600 text-white
                      rounded-full p-3 h-auto
                      disabled:opacity-50 disabled:cursor-not-allowed
                      flex items-center gap-2
                      transition-all
                    `}
                    title={!hasItems ? 'Add items to the list first' : 'Assign list to retailer'}
                  >
                    {isAssigning ? (
                      <>
                        <span className="animate-spin">⏳</span>
                        <span>Assigning...</span>
                      </>
                    ) : (
                      <>
                        {/* WhatsApp-like send icon */}
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="w-5 h-5"
                        >
                          <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                        </svg>
                        <span>Send</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Show message if no retailer attached */}
            {!isAssigned && !lastUsedRetailer && (
              <Card>
                <CardContent className="py-8 text-center text-gray-600">
                  <p className="text-lg mb-2">No retailer attached</p>
                  <p className="text-sm">
                    Please attach a retailer to your account before assigning lists.
                  </p>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Add bottom padding when send button is visible */}
      {!isAssigned && lastUsedRetailer && (
        <div className="h-24" /> // Spacer for fixed button
      )}
    </div>
  );
}

