/**
 * Admin Dashboard Page
 * Displays a searchable, paginated list of retailers with ability to create new retailers
 */

"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Retailer {
  _id: string;
  userId: {
    _id: string;
    email: string;
    name: string;
    picture?: string;
    userType: string;
  };
  businessName: string;
  address?: string;
  phone?: string;
  uniqueSlug: string;
  createdAt: string;
  updatedAt: string;
}

interface RetailersResponse {
  success: boolean;
  data: {
    retailers: Retailer[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };
}

interface CreateRetailerForm {
  email: string;
  password: string;
  name: string;
  businessName: string;
  uniqueSlug: string;
  address: string;
  phone: string;
}

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading, token } = useAuth();
  const [retailers, setRetailers] = useState<Retailer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formData, setFormData] = useState<CreateRetailerForm>({
    email: "",
    password: "",
    name: "",
    businessName: "",
    uniqueSlug: "",
    address: "",
    phone: "",
  });

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1); // Reset to first page when search changes
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch retailers
  const fetchRetailers = useCallback(async () => {
    if (!token) return;

    try {
      setIsLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (debouncedSearch.trim()) {
        params.append("search", debouncedSearch.trim());
      }

      const response = await fetch(
        `/api/admin/retailers?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data: RetailersResponse | { success: false; error: string } =
        await response.json();

      if (!response.ok || !data.success) {
        setError((data as any).error || "Failed to load retailers");
        setIsLoading(false);
        return;
      }

      setRetailers(data.data.retailers);
      setTotal(data.data.total);
      setHasMore(data.data.hasMore);
    } catch (err) {
      console.error("Error fetching retailers:", err);
      setError("An error occurred while loading retailers");
    } finally {
      setIsLoading(false);
    }
  }, [token, page, limit, debouncedSearch]);

  useEffect(() => {
    if (user && user.userType === "admin" && token) {
      fetchRetailers();
    }
  }, [user, token, fetchRetailers]);

  // Handle form input change
  const handleInputChange = (
    field: keyof CreateRetailerForm,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSubmitError("");
  };

  // Validate form
  const validateForm = (): boolean => {
    if (!formData.email || !formData.email.includes("@")) {
      setSubmitError("Valid email is required");
      return false;
    }
    if (!formData.password || formData.password.length < 8) {
      setSubmitError("Password must be at least 8 characters long");
      return false;
    }
    if (!formData.name.trim()) {
      setSubmitError("Name is required");
      return false;
    }
    if (!formData.businessName.trim()) {
      setSubmitError("Business name is required");
      return false;
    }
    if (!formData.uniqueSlug.trim()) {
      setSubmitError("Unique slug is required");
      return false;
    }
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(formData.uniqueSlug.toLowerCase())) {
      setSubmitError(
        "Slug can only contain lowercase letters, numbers, and hyphens"
      );
      return false;
    }
    return true;
  };

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!validateForm()) {
      return;
    }

    if (!token) {
      setSubmitError("Not authenticated");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch("/api/admin/retailers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
          name: formData.name.trim(),
          businessName: formData.businessName.trim(),
          uniqueSlug: formData.uniqueSlug.trim().toLowerCase(),
          address: formData.address.trim() || undefined,
          phone: formData.phone.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setSubmitError(data.error || "Failed to create retailer");
        return;
      }

      // Reset form and close dialog
      setFormData({
        email: "",
        password: "",
        name: "",
        businessName: "",
        uniqueSlug: "",
        address: "",
        phone: "",
      });
      setIsDialogOpen(false);

      // Reset to page 1 and refresh retailers list - new retailer should appear at top
      setPage(1);

      // Manually fetch with page 1 to ensure refresh
      const params = new URLSearchParams({
        page: "1",
        limit: limit.toString(),
      });
      if (debouncedSearch.trim()) {
        params.append("search", debouncedSearch.trim());
      }

      const refreshResponse = await fetch(
        `/api/admin/retailers?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const refreshData: RetailersResponse | { success: false; error: string } =
        await refreshResponse.json();

      if (refreshResponse.ok && refreshData.success && "data" in refreshData) {
        setRetailers(refreshData.data.retailers);
        setTotal(refreshData.data.total);
        setHasMore(refreshData.data.hasMore);
      }
    } catch (err) {
      console.error("Error creating retailer:", err);
      setSubmitError("An error occurred while creating retailer");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date for display
  const formatDate = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Show 404 if not admin
  if (!authLoading && (!user || user.userType !== "admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
          <p className="text-lg text-gray-600">Page not found</p>
        </div>
      </div>
    );
  }

  // Loading state
  if (authLoading || (isLoading && retailers.length === 0)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  const startIndex = (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-3xl font-bold text-gray-900">
            Retailer Management
          </h1>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>Create Retailer</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Retailer</DialogTitle>
                <DialogDescription>
                  Add a new retailer to the system. All fields marked with * are
                  required.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="email">
                      Email <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="retailer@example.com"
                      value={formData.email}
                      onChange={(e) =>
                        handleInputChange("email", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="password">
                      Password <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="At least 8 characters"
                      value={formData.password}
                      onChange={(e) =>
                        handleInputChange("password", e.target.value)
                      }
                      required
                      minLength={8}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="name">
                      Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="John Doe"
                      value={formData.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="businessName">
                      Business Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="businessName"
                      type="text"
                      placeholder="ABC Grocery Store"
                      value={formData.businessName}
                      onChange={(e) =>
                        handleInputChange("businessName", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="uniqueSlug">
                      Unique Slug <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="uniqueSlug"
                      type="text"
                      placeholder="abc-grocery-store"
                      value={formData.uniqueSlug}
                      onChange={(e) =>
                        handleInputChange("uniqueSlug", e.target.value)
                      }
                      required
                      pattern="[a-z0-9-]+"
                    />
                    <p className="text-xs text-gray-500">
                      Lowercase letters, numbers, and hyphens only
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      type="text"
                      placeholder="123 Main St, City, State 12345"
                      value={formData.address}
                      onChange={(e) =>
                        handleInputChange("address", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1234567890"
                      value={formData.phone}
                      onChange={(e) =>
                        handleInputChange("phone", e.target.value)
                      }
                    />
                  </div>
                  {submitError && (
                    <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                      {submitError}
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      setFormData({
                        email: "",
                        password: "",
                        name: "",
                        businessName: "",
                        uniqueSlug: "",
                        address: "",
                        phone: "",
                      });
                      setSubmitError("");
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Retailer"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="mb-6">
          <Input
            type="text"
            placeholder="Search by business name or slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-md"
          />
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-600">
            {error}
          </div>
        )}

        {/* Retailers List */}
        {retailers.length === 0 && !isLoading ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-500 text-lg">
                {debouncedSearch
                  ? "No retailers found matching your search."
                  : "No retailers found."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {retailers.map((retailer) => (
              <Card
                key={retailer._id}
                className="hover:shadow-md transition-shadow"
              >
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {retailer.businessName}
                      </h3>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p>
                          <span className="font-medium">Email:</span>{" "}
                          {retailer.userId?.email || "N/A"}
                        </p>
                        <p>
                          <span className="font-medium">Owner:</span>{" "}
                          {retailer.userId?.name || "N/A"}
                        </p>
                        {retailer.phone && (
                          <p>
                            <span className="font-medium">Phone:</span>{" "}
                            {retailer.phone}
                          </p>
                        )}
                        {retailer.address && (
                          <p>
                            <span className="font-medium">Address:</span>{" "}
                            {retailer.address}
                          </p>
                        )}
                        <p>
                          <span className="font-medium">Slug:</span>{" "}
                          <code className="bg-gray-100 px-1 py-0.5 rounded text-xs">
                            {retailer.uniqueSlug}
                          </code>
                        </p>
                        <p>
                          <span className="font-medium">Created:</span>{" "}
                          {formatDate(retailer.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > 0 && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-600">
              Showing {startIndex}-{endIndex} of {total} retailers
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                onClick={() => setPage((p) => p + 1)}
                disabled={!hasMore || isLoading}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
