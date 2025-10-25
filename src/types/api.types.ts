/**
 * API type definitions
 * Defines common API request and response structures
 */

// Generic API success response
export interface IApiSuccessResponse<T = unknown> {
  success: true;
  data: T;
}

// Generic API error response
export interface IApiErrorResponse {
  success: false;
  error: string;
}

// Union type for API responses
export type IApiResponse<T = unknown> = IApiSuccessResponse<T> | IApiErrorResponse;

// Type guard to check if response is error
export function isApiError(response: IApiResponse): response is IApiErrorResponse {
  return response.success === false;
}

// Type guard to check if response is success
export function isApiSuccess<T>(response: IApiResponse<T>): response is IApiSuccessResponse<T> {
  return response.success === true;
}

