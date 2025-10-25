/**
 * Environment Variable Validation
 * Validates that all required environment variables are set
 */

/**
 * List of required environment variables
 */
const requiredEnvVars = [
  'MONGODB_URI',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'JWT_SECRET',
] as const;

/**
 * List of optional environment variables with defaults
 */
const optionalEnvVars = {
  JWT_EXPIRES_IN: '7d',
  NODE_ENV: 'development',
  NEXT_PUBLIC_API_URL: 'http://localhost:3000',
} as const;

/**
 * Validate that all required environment variables are set
 * Throws an error if any required variable is missing
 */
export function validateEnvironment(): void {
  const missing: string[] = [];

  // Check required variables
  for (const varName of requiredEnvVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  // If any required variables are missing, throw error
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing
        .map((v) => `  - ${v}`)
        .join('\n')}\n\nPlease set them in your .env.local file.`
    );
  }

  // Warn about optional variables using defaults
  for (const [varName, defaultValue] of Object.entries(optionalEnvVars)) {
    if (!process.env[varName]) {
      console.warn(
        `Warning: ${varName} not set, using default: ${defaultValue}`
      );
    }
  }

  console.log('✅ Environment variables validated successfully');
}

/**
 * Get environment variable with type safety
 * Throws error if required variable is not set
 */
export function getEnv(key: string, required: boolean = true): string {
  const value = process.env[key];

  if (!value && required) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }

  return value || '';
}

