/**
 * QR Code Print Page
 * Print-friendly page for retailer QR codes
 */

"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function QRPrintPage() {
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const retailerId = searchParams.get("retailerId");

  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [businessName, setBusinessName] = useState<string>("");
  const [uniqueSlug, setUniqueSlug] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const fetchData = async () => {
      if (!retailerId || !user) return;

      try {
        setIsLoading(true);
        setError("");

        const token = localStorage.getItem("auth_token");

        // Fetch retailer profile
        const profileResponse = await fetch(`/api/retailer/${retailerId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!profileResponse.ok) {
          throw new Error("Failed to load retailer profile");
        }

        const profileData = await profileResponse.json();
        if (profileData.success && profileData.data) {
          setBusinessName(profileData.data.businessName || "Store");
          setUniqueSlug(profileData.data.uniqueSlug || "");
        }

        // Fetch QR code (large size for printing)
        const qrResponse = await fetch(
          `/api/retailer/${retailerId}/qr-code?size=800`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!qrResponse.ok) {
          throw new Error("Failed to generate QR code");
        }

        const blob = await qrResponse.blob();
        const url = URL.createObjectURL(blob);
        setQrCodeUrl(url);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load QR code. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    if (user && retailerId) {
      fetchData();
    }
  }, [user, retailerId]);

  const handlePrint = () => {
    window.print();
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-600">Loading QR code...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => window.close()} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white print:bg-white">
      {/* Back button - hidden when printing */}
      <div className="no-print p-4 border-b border-gray-200">
        <div className="max-w-3xl mx-auto">
          <Button onClick={() => window.close()} variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>

      {/* Print Content */}
      <div className="max-w-3xl mx-auto p-8 print:p-12">
        <div className="text-center space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-gray-900 print:text-5xl">
              {businessName}
            </h1>
            <p className="text-xl text-gray-600 print:text-2xl">
              Scan to connect with our store
            </p>
          </div>

          {/* QR Code */}
          {qrCodeUrl && (
            <div className="flex justify-center py-6">
              <div className="p-6 bg-white border-4 border-gray-900 rounded-lg inline-block">
                <img
                  src={qrCodeUrl}
                  alt={`QR Code for ${businessName}`}
                  className="w-96 h-96 print:w-[600px] print:h-[600px]"
                />
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="space-y-4 pt-4">
            <div className="text-lg text-gray-700 print:text-xl space-y-2">
              <p className="font-semibold">How to use:</p>
              <ol className="list-decimal list-inside space-y-1 text-left max-w-md mx-auto">
                <li>Open your phone camera or QR scanner app</li>
                <li>Point it at this QR code</li>
                <li>Follow the prompts to connect</li>
              </ol>
            </div>

            <div className="text-sm text-gray-500 print:text-base">
              Store ID: <span className="font-mono">{uniqueSlug}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Print Button - hidden when printing */}
      <div className="no-print fixed bottom-8 right-8">
        <Button
          onClick={handlePrint}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
        >
          Print QR Code
        </Button>
      </div>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }

          @page {
            margin: 1cm;
            size: A4;
          }

          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
