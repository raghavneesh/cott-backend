/**
 * QR Code Utility Functions
 * Helper functions for generating QR codes for retailers
 */

import QRCode from "qrcode";

/**
 * Generate deep link for retailer
 * @param uniqueSlug - The retailer's unique slug
 * @returns Deep link string in format: dorii://retailer/{slug}
 */
export function generateRetailerDeepLink(uniqueSlug: string): string {
  return `dorii://retailer/${uniqueSlug}`;
}

/**
 * QR Code generation options
 */
export interface QROptions {
  size?: number;
  format?: "png" | "svg";
  errorCorrectionLevel?: "L" | "M" | "Q" | "H";
  margin?: number;
}

/**
 * Generate QR code as buffer
 * @param data - The data to encode in the QR code
 * @param options - QR code generation options
 * @returns Promise<Buffer> - QR code image as buffer
 */
export async function generateQRCode(
  data: string,
  options: QROptions = {}
): Promise<Buffer> {
  const {
    size = 512,
    format = "png",
    errorCorrectionLevel = "M",
    margin = 4,
  } = options;

  const qrOptions = {
    errorCorrectionLevel,
    type: format === "png" ? "png" : "svg",
    quality: 0.92,
    margin,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
    width: size,
  };

  try {
    if (format === "png") {
      return await QRCode.toBuffer(data, qrOptions);
    } else {
      // For SVG, convert to buffer
      const svgString = await QRCode.toString(data, {
        ...qrOptions,
        type: "svg",
      });
      return Buffer.from(svgString, "utf-8");
    }
  } catch (error) {
    console.error("Error generating QR code:", error);
    throw new Error("Failed to generate QR code");
  }
}

/**
 * Generate QR code as data URL (base64 encoded)
 * Useful for direct embedding in HTML
 * @param data - The data to encode in the QR code
 * @param options - QR code generation options
 * @returns Promise<string> - Data URL string
 */
export async function generateQRCodeDataURL(
  data: string,
  options: QROptions = {}
): Promise<string> {
  const {
    size = 512,
    errorCorrectionLevel = "M",
    margin = 4,
  } = options;

  const qrOptions = {
    errorCorrectionLevel,
    type: "image/png" as const,
    quality: 0.92,
    margin,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
    width: size,
  };

  try {
    return await QRCode.toDataURL(data, qrOptions);
  } catch (error) {
    console.error("Error generating QR code data URL:", error);
    throw new Error("Failed to generate QR code");
  }
}

