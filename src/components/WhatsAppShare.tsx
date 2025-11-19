/**
 * WhatsApp Share Component
 * Generates a styled image of the grocery list and shares it via WhatsApp
 * Matches the design with store details, date/time, customer name, items list, and powered by section
 */

'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import type { IList } from '@/types/list.types';
import type { IRetailerProfile } from '@/types/user.types';

interface WhatsAppShareProps {
  list: IList;
  retailerProfile: IRetailerProfile | null;
  customerName: string;
  customerPhone?: string;
}

export default function WhatsAppShare({
  list,
  retailerProfile,
  customerName,
  customerPhone,
}: WhatsAppShareProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const imageRef = useRef<HTMLDivElement>(null);

  // Format date and time in IST
  const formatDateTimeIST = (date: Date | string) => {
    const d = new Date(date);
    // Convert to IST (UTC+5:30)
    const istDate = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    
    const options: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    };
    
    return istDate.toLocaleDateString('en-IN', options);
  };

  // Format list number (using last 5 digits of list ID)
  const formatListNumber = (listId: string) => {
    return listId.slice(-5);
  };

  // Handle WhatsApp share
  const handleShare = async () => {
    if (!imageRef.current) return;

    setIsGenerating(true);

    try {
      // Dynamically import html2canvas
      const html2canvas = (await import('html2canvas')).default;
      
      // Generate canvas from the styled HTML
      const canvas = await html2canvas(imageRef.current, {
        backgroundColor: '#ffffff',
        scale: 2, // Higher quality
        useCORS: true,
        logging: false,
      });

      // Convert canvas to blob
      canvas.toBlob((blob) => {
        if (!blob) {
          alert('Failed to generate image');
          setIsGenerating(false);
          return;
        }

        // Create a temporary URL for the blob
        const url = URL.createObjectURL(blob);

        // Create a temporary link to download/share
        const link = document.createElement('a');
        link.href = url;
        link.download = `grocery-list-${formatListNumber(list._id)}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Try to open WhatsApp Web with the image
        // Note: WhatsApp Web doesn't support direct image sharing via URL
        // So we'll open WhatsApp Web and user can drag/drop the downloaded image
        const phoneNumber = customerPhone?.replace(/\D/g, '') || '';
        if (phoneNumber) {
          // Open WhatsApp with phone number
          window.open(`https://wa.me/${phoneNumber}`, '_blank');
        } else {
          // Open WhatsApp Web
          window.open('https://web.whatsapp.com/', '_blank');
        }

        // Clean up after a delay
        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);
        
        setIsGenerating(false);
      }, 'image/png');
    } catch (error) {
      console.error('Error generating image:', error);
      alert('Failed to generate image. Please try again.');
      setIsGenerating(false);
    }
  };

  const sortedItems = [...(list.items || [])].sort((a, b) => a.order - b.order);
  const storeName = retailerProfile?.businessName || 'Store';
  const storeAddress = retailerProfile?.address || '';

  return (
    <>
      {/* Hidden styled HTML for image generation */}
      <div ref={imageRef} className="hidden">
        <div
          style={{
            width: '800px',
            padding: '40px',
            backgroundColor: '#ffffff',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            color: '#333333',
          }}
        >
          {/* Store Header Section - Prominent at top */}
          <div
            style={{
              marginBottom: '30px',
              borderBottom: '2px solid #e5e7eb',
              paddingBottom: '20px',
            }}
          >
            {/* Store Logo and Name */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '15px',
                marginBottom: '10px',
              }}
            >
              {/* Store Logo - Green square with white R */}
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  backgroundColor: '#22c55e',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '20px',
                  fontWeight: 'bold',
                  flexShrink: 0,
                }}
              >
                R
              </div>
              <div style={{ flex: 1 }}>
                {/* Store Name - Prominent */}
                <div
                  style={{
                    fontSize: '26px',
                    fontWeight: 'bold',
                    color: '#111827',
                    marginBottom: '8px',
                    lineHeight: '1.2',
                  }}
                >
                  {storeName}
                </div>
                {/* Store Address */}
                {storeAddress && (
                  <div
                    style={{
                      fontSize: '14px',
                      color: '#6b7280',
                      lineHeight: '1.4',
                    }}
                  >
                    {storeAddress}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* List Details Section - Three columns */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '25px',
              marginBottom: '30px',
              paddingBottom: '20px',
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            {/* List Number */}
            <div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#6b7280',
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                List Number
              </div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: '#111827',
                }}
              >
                {formatListNumber(list._id)}
              </div>
            </div>
            {/* Date & Time */}
            <div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#6b7280',
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                Date & Time (IST)
              </div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: '#111827',
                }}
              >
                {formatDateTimeIST(list.assignedAt || list.updatedAt)}
              </div>
            </div>
            {/* Customer */}
            <div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#6b7280',
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                Customer
              </div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: '#111827',
                }}
              >
                {customerName}
                {customerPhone && ` (${customerPhone})`}
              </div>
            </div>
          </div>

          {/* Grocery List Section */}
          <div style={{ marginBottom: '30px' }}>
            {/* Section Title */}
            <div
              style={{
                fontSize: '22px',
                fontWeight: 'bold',
                color: '#111827',
                marginBottom: '20px',
                paddingBottom: '12px',
                borderBottom: '2px solid #e5e7eb',
              }}
            >
              Grocery List / किराने की सूची
            </div>

            {/* Items List */}
            <div>
              {/* Table Header */}
              <div
                style={{
                  paddingBottom: '12px',
                  borderBottom: '1px solid #e5e7eb',
                  marginBottom: '12px',
                }}
              >
                <div
                  style={{
                    fontSize: '15px',
                    fontWeight: '600',
                    color: '#374151',
                  }}
                >
                  Item / आइटम
                </div>
              </div>

              {/* Items - Just list the items without quantity */}
              {sortedItems.length === 0 ? (
                <div
                  style={{
                    padding: '30px',
                    textAlign: 'center',
                    color: '#6b7280',
                    fontSize: '16px',
                  }}
                >
                  No items in this list
                </div>
              ) : (
                sortedItems.map((item, index) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '14px 0',
                      borderBottom: index < sortedItems.length - 1 ? '1px solid #e5e7eb' : 'none',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '17px',
                        color: '#111827',
                        lineHeight: '1.5',
                      }}
                    >
                      {item.text}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Powered By Section - At bottom */}
          <div
            style={{
              marginTop: '40px',
              paddingTop: '25px',
              borderTop: '2px solid #e5e7eb',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                color: '#6b7280',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Powered by
            </div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#111827',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {/* Green diamond logo */}
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  backgroundColor: '#22c55e',
                  borderRadius: '2px',
                  transform: 'rotate(45deg)',
                  display: 'inline-block',
                }}
              />
              dorii.app
            </div>
          </div>
        </div>
      </div>

      {/* Share Button */}
      <Button
        onClick={handleShare}
        disabled={isGenerating}
        className="bg-green-500 hover:bg-green-600 text-white flex items-center gap-2"
      >
        {isGenerating ? (
          <>
            <span className="animate-spin">⏳</span>
            <span>Generating...</span>
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            <span>Share on WhatsApp</span>
          </>
        )}
      </Button>
    </>
  );
}

