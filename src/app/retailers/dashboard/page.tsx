/**
 * Retailer Dashboard Page
 * Shows all lists assigned to the retailer in descending order
 */

"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, Printer, QrCode } from "lucide-react";
import type { IList } from "@/types/list.types";

export default function RetailerDashboardPage() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [lists, setLists] = useState<IList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("kanban");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [retailerProfile, setRetailerProfile] = useState<{
    isApproved: boolean;
    isActive: boolean;
    businessName?: string;
    uniqueSlug?: string;
  } | null>(null);
  const [isQRDialogOpen, setIsQRDialogOpen] = useState(false);

  // Redirect if not authenticated or not a retailer
  useEffect(() => {
    if (!authLoading && (!user || user.userType !== "retailer")) {
      router.push("/retailers/login");
    }
  }, [user, authLoading, router]);

  // Fetch retailer profile to check approval and active status
  useEffect(() => {
    const fetchRetailerProfile = async () => {
      if (!user || user.userType !== "retailer") return;

      try {
        const retailerId = user._id;
        const profileResponse = await fetch(`/api/retailer/${retailerId}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
        });

        const profileData = await profileResponse.json();
        if (profileResponse.ok && profileData.success && profileData.data) {
          setRetailerProfile({
            isApproved: profileData.data.isApproved || false,
            isActive: profileData.data.isActive || false,
            businessName: profileData.data.businessName,
            uniqueSlug: profileData.data.uniqueSlug,
          });
        }
      } catch (err) {
        console.error("Error fetching retailer profile:", err);
      }
    };

    if (user && user.userType === "retailer") {
      fetchRetailerProfile();
    }
  }, [user]);

  // Fetch lists assigned to retailer
  useEffect(() => {
    const fetchLists = async () => {
      if (!user || user.userType !== "retailer") return;

      // Don't fetch lists if retailer is unapproved
      if (retailerProfile && !retailerProfile.isApproved) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError("");

        // Get retailer ID (use _id for now, could be retailerProfileId slug later)
        const retailerId = user._id;

        // Build URL with status filter if not 'all'
        const url =
          statusFilter !== "all"
            ? `/api/retailer/${retailerId}/lists?status=${statusFilter}`
            : `/api/retailer/${retailerId}/lists`;

        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          setError(data.error || "Failed to load lists");
          setIsLoading(false);
          return;
        }

        // Sort lists by updatedAt descending (most recent first)
        const sortedLists = (data.data?.lists || []).sort(
          (a: IList, b: IList) => {
            return (
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );
          }
        );

        setLists(sortedLists);

        // Fetch user names for all lists
        const userIds = [...new Set(sortedLists.map((list) => list.userId))];
        const names: Record<string, string> = {};

        await Promise.all(
          userIds.map(async (userId) => {
            try {
              const userResponse = await fetch(`/api/users/${userId}`, {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
                },
              });
              const userData = await userResponse.json();
              names[userId] = userData.user?.name || "Unknown User";
            } catch {
              names[userId] = "Unknown User";
            }
          })
        );

        setUserNames(names);
      } catch (err) {
        console.error("Error fetching lists:", err);
        setError("An error occurred while loading lists");
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.userType === "retailer") {
      fetchLists();
    }
  }, [user, statusFilter, retailerProfile]);

  // Calculate filtered lists based on search query
  const filteredLists = useMemo(() => {
    if (!searchQuery.trim()) {
      return lists;
    }
    return lists.filter((list) => {
      const userName = userNames[list.userId] || "";
      return userName.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [lists, userNames, searchQuery]);

  // Format date for display
  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60)
      return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
    if (diffHours < 24)
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    return d.toLocaleDateString();
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user || user.userType !== "retailer") {
    return null; // Will redirect in useEffect
  }

  // Show waiting message if unapproved
  if (retailerProfile && !retailerProfile.isApproved) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 py-4 flex-shrink-0">
          <div className="max-w-7xl mx-auto px-5 flex justify-between items-center">
            <h1 className="text-2xl font-semibold text-gray-900">
              Retailer Dashboard
            </h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{user.name}</span>
              <Button onClick={logout} variant="outline" size="sm">
                Logout
              </Button>
            </div>
          </div>
        </header>

        {/* Waiting Message */}
        <div className="flex-1 flex items-center justify-center">
          <Card className="max-w-md w-full">
            <CardContent className="p-8 text-center">
              <div className="mb-4">
                <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-yellow-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Awaiting Approval
              </h2>
              <p className="text-gray-600 mb-6">
                Your retailer account is pending approval. You will be able to
                access your dashboard and manage lists once an administrator
                approves your account.
              </p>
              <p className="text-sm text-gray-500">
                Please wait for admin approval. You will receive access shortly.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-5 flex justify-between items-center">
          <h1 className="text-2xl font-semibold text-gray-900">
            Retailer Dashboard
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{user.name}</span>
            <Button onClick={logout} variant="outline" size="sm">
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Inactive Message */}
      {retailerProfile && !retailerProfile.isActive && (
        <div className="bg-yellow-50 border-b border-yellow-200 py-2 flex-shrink-0">
          <div className="max-w-7xl mx-auto px-5">
            <p className="text-sm text-yellow-800 flex items-center gap-2">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              Your retailer account is currently inactive. You can view and work
              on existing assigned lists, but you won't receive new list
              assignments.
            </p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-5 flex-1 flex flex-col overflow-hidden w-full">
        {/* Filters and View Mode Toggle */}
        <div className="mb-4 space-y-4 flex-shrink-0 pt-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Assigned Lists ({filteredLists.length})
            </h2>
            <div className="flex gap-2">
              {/* QR Code Button */}
              {retailerProfile?.isApproved && user && (
                <Button
                  onClick={() => setIsQRDialogOpen(true)}
                  variant="outline"
                  size="sm"
                  className="border-blue-600 text-blue-600 hover:bg-blue-50"
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  View QR Code
                </Button>
              )}
              <Button
                onClick={() => setViewMode("list")}
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                className={
                  viewMode === "list" ? "bg-orange-500 hover:bg-orange-600" : ""
                }
              >
                List View
              </Button>
              <Button
                onClick={() => setViewMode("kanban")}
                variant={viewMode === "kanban" ? "default" : "outline"}
                size="sm"
                className={
                  viewMode === "kanban"
                    ? "bg-orange-500 hover:bg-orange-600"
                    : ""
                }
              >
                Kanban View
              </Button>
            </div>
          </div>

          {/* Filter and Search Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="status-filter"
                className="text-sm font-medium text-gray-700"
              >
                Filter by Status:
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                <option value="all">All Statuses</option>
                <option value="Received">Received</option>
                <option value="Picking">Picking</option>
                <option value="Ready">Ready</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {/* Search by User Name */}
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <label
                htmlFor="user-search"
                className="text-sm font-medium text-gray-700"
              >
                Search by User:
              </label>
              <input
                id="user-search"
                type="text"
                placeholder="Enter user name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-3 py-2 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* QR Code Dialog */}
        {retailerProfile?.isApproved && user && (
          <QRCodeDialog
            isOpen={isQRDialogOpen}
            onClose={() => setIsQRDialogOpen(false)}
            retailerId={user._id}
            businessName={retailerProfile.businessName || "Your Store"}
            uniqueSlug={retailerProfile.uniqueSlug || ""}
          />
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm flex-shrink-0">
            {error}
          </div>
        )}

        {/* Lists Display */}
        <div
          className={`flex-1 min-h-0 ${
            viewMode === "kanban" ? "overflow-hidden" : "overflow-y-auto"
          }`}
        >
          {filteredLists.length === 0 && lists.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-gray-600">
                <p className="text-lg">No lists assigned yet.</p>
              </CardContent>
            </Card>
          ) : filteredLists.length === 0 && lists.length > 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-gray-600">
                <p className="text-lg">No lists found matching your search.</p>
              </CardContent>
            </Card>
          ) : viewMode === "list" ? (
            <div className="space-y-4">
              {filteredLists.map((list) => (
                <ListCard
                  key={list._id}
                  list={list}
                  formatDate={formatDate}
                  userName={userNames[list.userId] || "Loading..."}
                />
              ))}
            </div>
          ) : (
            <KanbanBoard lists={filteredLists} formatDate={formatDate} />
          )}
        </div>
      </div>
    </div>
  );
}

// List Card Component
function ListCard({
  list,
  formatDate,
  userName,
}: {
  list: IList;
  formatDate: (date: Date | string) => string;
  userName: string;
}) {
  const itemCount = list.items?.length || 0;
  const completedCount =
    list.items?.filter((item) => item.markCompletedByRetailer).length || 0;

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
                <span>
                  📦 {itemCount} item{itemCount !== 1 ? "s" : ""}
                </span>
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
                  style={{
                    backgroundColor: getStatusColor(list.retailerStatus),
                  }}
                >
                  {list.retailerStatus}
                </Badge>
              )}
              <div className="text-xs text-gray-500 mt-2">
                Assigned {formatDate(list.assignedAt || list.updatedAt)}
              </div>
              {list.billAmount !== undefined && list.billAmount !== null && (
                <div className="text-xs font-semibold text-green-600 mt-1">
                  💰 ₹{list.billAmount.toFixed(2)}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// Kanban Board Component
function KanbanBoard({
  lists,
  formatDate,
}: {
  lists: IList[];
  formatDate: (date: Date | string) => string;
}) {
  const { user } = useAuth();
  const [updatingStatuses, setUpdatingStatuses] = useState<Set<string>>(
    new Set()
  );
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [localLists, setLocalLists] = useState<IList[]>(lists);
  const [draggedListId, setDraggedListId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [billAmountPrompt, setBillAmountPrompt] = useState<{
    listId: string;
    listName: string;
    show: boolean;
  } | null>(null);
  const [billAmountInput, setBillAmountInput] = useState<string>("");

  // Update local lists when props change
  useEffect(() => {
    setLocalLists(lists);
  }, [lists]);

  // Fetch user names for all lists
  useEffect(() => {
    const fetchUserNames = async () => {
      const userIds = [...new Set(localLists.map((list) => list.userId))];
      const names: Record<string, string> = {};

      await Promise.all(
        userIds.map(async (userId) => {
          try {
            const response = await fetch(`/api/users/${userId}`, {
              headers: {
                Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
              },
            });
            const data = await response.json();
            names[userId] = data.user?.name || "Unknown User";
          } catch {
            names[userId] = "Unknown User";
          }
        })
      );

      setUserNames(names);
    };

    if (localLists.length > 0) {
      fetchUserNames();
    }
  }, [localLists]);

  // Handle status change from kanban card (via dropdown or drag and drop)
  const handleStatusChange = async (
    listId: string,
    newStatus: "Received" | "Picking" | "Ready" | "Completed",
    billAmount?: number | null // null means skip, undefined means show prompt
  ) => {
    if (!user) return;

    // If status is Completed and billAmount is undefined (not null), show prompt for bill amount
    // null means user explicitly skipped, undefined means we should prompt
    if (newStatus === "Completed" && billAmount === undefined) {
      const list = localLists.find((l) => l._id === listId);
      setBillAmountPrompt({
        listId,
        listName: list?.name || "List",
        show: true,
      });
      setBillAmountInput(list?.billAmount?.toString() || "");
      return; // Don't update status yet, wait for user input
    }

    // Optimistically update local state first
    setLocalLists((prevLists) =>
      prevLists.map((list) =>
        list._id === listId
          ? {
              ...list,
              retailerStatus: newStatus,
              billAmount:
                billAmount !== undefined ? billAmount : list.billAmount,
            }
          : list
      )
    );

    setUpdatingStatuses((prev) => new Set(prev).add(listId));

    try {
      const retailerId = user._id;

      const response = await fetch(
        `/api/retailer/${retailerId}/lists/${listId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
          body: JSON.stringify({
            status: newStatus,
            billAmount:
              billAmount !== undefined && billAmount !== null
                ? billAmount
                : undefined,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        // Revert optimistic update on error
        setLocalLists(lists);
        throw new Error(data.error || "Failed to update status");
      }

      // Update with server response to ensure consistency
      setLocalLists((prevLists) =>
        prevLists.map((list) =>
          list._id === listId
            ? {
                ...list,
                retailerStatus: newStatus,
                billAmount: data.data?.billAmount || list.billAmount,
              }
            : list
        )
      );
    } catch (err) {
      console.error("Error updating status:", err);
      alert("Failed to update status. Please try again.");
      // Revert to original lists on error
      setLocalLists(lists);
    } finally {
      setUpdatingStatuses((prev) => {
        const next = new Set(prev);
        next.delete(listId);
        return next;
      });
    }
  };

  // Handle bill amount prompt submission
  const handleBillAmountSubmit = async () => {
    if (!billAmountPrompt) return;

    const amount =
      billAmountInput.trim() === "" ? undefined : parseFloat(billAmountInput);

    if (amount !== undefined && (isNaN(amount) || amount < 0)) {
      alert("Please enter a valid non-negative number");
      return;
    }

    // Close prompt
    setBillAmountPrompt(null);
    const listId = billAmountPrompt.listId;

    // Update status with bill amount
    await handleStatusChange(listId, "Completed", amount);
    setBillAmountInput("");
  };

  // Handle bill amount prompt cancellation
  const handleBillAmountCancel = async () => {
    if (!billAmountPrompt) return;

    // Save listId before closing prompt
    const listId = billAmountPrompt.listId;

    // Close prompt first
    setBillAmountPrompt(null);
    setBillAmountInput("");

    // Still update status to Completed even without bill amount
    // Pass null to indicate user explicitly skipped (don't show prompt again)
    await handleStatusChange(listId, "Completed", null);
  };

  // Handle drag start
  const handleDragStart = (e: React.DragEvent, listId: string) => {
    setDraggedListId(listId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", listId);
  };

  // Handle drag over
  const handleDragOver = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverStatus(status);
  };

  // Handle drag leave
  const handleDragLeave = () => {
    setDragOverStatus(null);
  };

  // Handle drop
  const handleDrop = (
    e: React.DragEvent,
    targetStatus: "Received" | "Picking" | "Ready" | "Completed"
  ) => {
    e.preventDefault();
    setDragOverStatus(null);

    if (!draggedListId) return;

    // Find the dragged list
    const draggedList = localLists.find((list) => list._id === draggedListId);
    if (!draggedList || draggedList.retailerStatus === targetStatus) {
      setDraggedListId(null);
      return;
    }

    // Update status via drag and drop
    handleStatusChange(draggedListId, targetStatus);
    setDraggedListId(null);
  };

  const statuses: Array<"Received" | "Picking" | "Ready" | "Completed"> = [
    "Received",
    "Picking",
    "Ready",
    "Completed",
  ];

  const listsByStatus = statuses.map((status) => ({
    status,
    lists: localLists.filter((list) => list.retailerStatus === status),
  }));

  return (
    <div className="h-full flex flex-col">
      {/* Bill Amount Prompt Modal */}
      {billAmountPrompt?.show && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={handleBillAmountCancel}
        >
          <Card
            className="w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader>
              <CardTitle>Enter Bill Amount</CardTitle>
              <CardDescription>
                Enter the bill amount for "{billAmountPrompt.listName}"
                (optional)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="bill-amount">Bill Amount</Label>
                <Input
                  id="bill-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={billAmountInput}
                  onChange={(e) => setBillAmountInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleBillAmountSubmit();
                    } else if (e.key === "Escape") {
                      handleBillAmountCancel();
                    }
                  }}
                  autoFocus
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={handleBillAmountCancel}>
                  Skip
                </Button>
                <Button
                  onClick={handleBillAmountSubmit}
                  className="bg-orange-500 hover:bg-orange-600"
                >
                  Save
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 min-h-0 h-full max-h-[100vh]">
        {listsByStatus.map(({ status, lists: statusLists }) => (
          <Card
            key={status}
            className={`h-full max-h-[80vh] flex flex-col transition-all ${
              dragOverStatus === status
                ? "ring-2 ring-orange-500 ring-offset-2 bg-orange-50"
                : ""
            }`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, status)}
          >
            <CardHeader
              className="pb-3 border-b-2 flex-shrink-0"
              style={{ borderBottomColor: getStatusColor(status) }}
            >
              <CardTitle className="text-base">
                {status} ({statusLists.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 flex-1 overflow-y-auto max-h-[calc(100vh-120px)]">
              {statusLists.length === 0 &&
                dragOverStatus === status &&
                draggedListId && (
                  <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-300 rounded-lg">
                    Drop here
                  </div>
                )}
              {statusLists.map((list) => (
                <KanbanCard
                  key={list._id}
                  list={list}
                  formatDate={formatDate}
                  userName={userNames[list.userId] || "Loading..."}
                  onStatusChange={handleStatusChange}
                  isUpdating={updatingStatuses.has(list._id)}
                  onDragStart={handleDragStart}
                  isDragging={draggedListId === list._id}
                />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Kanban Card Component with status dropdown and drag support
function KanbanCard({
  list,
  formatDate,
  userName,
  onStatusChange,
  isUpdating,
  onDragStart,
  isDragging,
}: {
  list: IList;
  formatDate: (date: Date | string) => string;
  userName: string;
  onStatusChange: (
    listId: string,
    status: "Received" | "Picking" | "Ready" | "Completed"
  ) => void;
  isUpdating: boolean;
  onDragStart: (e: React.DragEvent, listId: string) => void;
  isDragging: boolean;
}) {
  const handleStatusSelectChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    e.stopPropagation(); // Prevent navigation when clicking dropdown
    onStatusChange(
      list._id,
      e.target.value as "Received" | "Picking" | "Ready" | "Completed"
    );
  };

  const handleDragStart = (e: React.DragEvent) => {
    onDragStart(e, list._id);
  };

  return (
    <Card
      className={`
        bg-gray-50 hover:bg-gray-100 transition-all border border-gray-200 cursor-move
        ${isDragging ? "opacity-50 scale-95" : ""}
        ${isUpdating ? "pointer-events-none" : ""}
      `}
      draggable={!isUpdating}
      onDragStart={handleDragStart}
    >
      <CardContent className="p-3">
        <Link
          href={`/retailers/lists/${list._id}`}
          className="block mb-2"
          onClick={(e) => {
            // Prevent navigation when dragging
            if (isDragging) {
              e.preventDefault();
            }
          }}
        >
          <div className="text-sm font-semibold mb-1 text-gray-900">
            {list.name}
          </div>
          <div className="text-xs text-gray-600 mb-1">👤 {userName}</div>
          <div className="text-xs text-gray-600">
            {list.items?.length || 0} items
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Assigned {formatDate(list.assignedAt || list.updatedAt)}
          </div>
          {list.billAmount !== undefined && list.billAmount !== null && (
            <div className="text-xs font-semibold text-green-600 mt-1">
              💰 ₹{list.billAmount.toFixed(2)}
            </div>
          )}
        </Link>
        <div className="mt-2 pt-2 border-t border-gray-200">
          <label
            htmlFor={`status-${list._id}`}
            className="text-xs text-gray-600 block mb-1"
          >
            Change Status:
          </label>
          <select
            id={`status-${list._id}`}
            value={list.retailerStatus || "Received"}
            onChange={handleStatusSelectChange}
            disabled={isUpdating}
            onClick={(e) => e.stopPropagation()} // Prevent navigation
            onMouseDown={(e) => e.stopPropagation()} // Prevent drag when clicking dropdown
            className={`
              w-full px-2 py-1 rounded text-xs font-medium
              focus:outline-none focus:ring-2 focus:ring-orange-500
              disabled:opacity-50 disabled:cursor-not-allowed
              cursor-pointer
            `}
            style={{
              backgroundColor: getStatusColor(
                list.retailerStatus || "Received"
              ),
              color: "white",
              border: "none",
            }}
          >
            <option value="Received">Received</option>
            <option value="Picking">Picking</option>
            <option value="Ready">Ready</option>
            <option value="Completed">Completed</option>
          </select>
          {isUpdating && (
            <div className="text-xs text-gray-500 mt-1">Updating...</div>
          )}
          <div className="text-xs text-gray-400 mt-1 italic">
            💡 Drag to move between columns
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Helper function to get status color
function getStatusColor(status: string): string {
  switch (status) {
    case "Received":
      return "#fa7f05";
    case "Picking":
      return "#0070f3";
    case "Ready":
      return "#28a745";
    case "Completed":
      return "#6c757d";
    default:
      return "#999";
  }
}

// QR Code Dialog Component
function QRCodeDialog({
  isOpen,
  onClose,
  retailerId,
  businessName,
  uniqueSlug,
}: {
  isOpen: boolean;
  onClose: () => void;
  retailerId: string;
  businessName: string;
  uniqueSlug: string;
}) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const qrCodeUrlRef = useRef<string>("");

  useEffect(() => {
    const fetchQRCode = async () => {
      try {
        setIsLoading(true);
        setError("");

        // Cleanup previous URL if exists
        if (qrCodeUrlRef.current) {
          URL.revokeObjectURL(qrCodeUrlRef.current);
        }

        const token = localStorage.getItem("auth_token");
        const response = await fetch(
          `/api/retailer/${retailerId}/qr-code?size=512`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to generate QR code");
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        qrCodeUrlRef.current = url;
        setQrCodeUrl(url);
      } catch (err) {
        console.error("Error fetching QR code:", err);
        setError("Failed to load QR code");
      } finally {
        setIsLoading(false);
      }
    };

    if (isOpen) {
      fetchQRCode();
    }

    // Cleanup function
    return () => {
      if (qrCodeUrlRef.current) {
        URL.revokeObjectURL(qrCodeUrlRef.current);
      }
    };
  }, [retailerId, isOpen]);

  const handleDownload = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const response = await fetch(
        `/api/retailer/${retailerId}/qr-code?size=1024`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to download QR code");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${businessName.replace(/[^a-z0-9]/gi, "-")}-qr-code.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading QR code:", err);
      alert("Failed to download QR code. Please try again.");
    }
  };

  const handlePrint = () => {
    window.open(`/retailers/qr-print?retailerId=${retailerId}`, "_blank");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <QrCode className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <DialogTitle className="text-xl text-gray-900">
                Your Store QR Code
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-600">
                Share this QR code so customers can connect with your store
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col md:flex-row gap-6 items-center md:items-start py-4">
          {/* QR Code Display */}
          <div className="flex-shrink-0">
            {isLoading ? (
              <div className="w-64 h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="text-gray-400">Loading QR code...</div>
              </div>
            ) : error ? (
              <div className="w-64 h-64 bg-red-50 rounded-lg flex items-center justify-center border-2 border-red-200">
                <div className="text-red-600 text-center px-4">
                  {error}
                  <br />
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => window.location.reload()}
                  >
                    Retry
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-white rounded-lg shadow-md border-2 border-gray-200">
                <img
                  src={qrCodeUrl}
                  alt="Store QR Code"
                  className="w-64 h-64"
                />
              </div>
            )}
          </div>

          {/* Store Info and Actions */}
          <div className="flex-1 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                {businessName}
              </h3>
              <p className="text-sm text-gray-600">
                Slug:{" "}
                <span className="font-mono text-gray-800">{uniqueSlug}</span>
              </p>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <p className="text-sm text-blue-800 flex items-start gap-2">
                <svg
                  className="w-5 h-5 mt-0.5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>
                  Customers can scan this QR code with their phone camera or QR
                  scanner app to quickly connect with your store and start
                  creating grocery lists.
                </span>
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleDownload}
                disabled={isLoading || !!error}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Download className="h-4 w-4 mr-2" />
                Download QR Code
              </Button>
              <Button
                onClick={handlePrint}
                disabled={isLoading || !!error}
                variant="outline"
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                <Printer className="h-4 w-4 mr-2" />
                Print QR Code
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
