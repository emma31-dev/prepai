// Password Reset Configuration
// Handles environment variables for password reset functionality with default values

export interface ResetConfig {
  tokenExpiryMinutes: number;
  rateLimitAttempts: number;
  rateLimitWindowHours: number;
}

// Default configuration values
const DEFAULT_CONFIG: ResetConfig = {
  tokenExpiryMinutes: 15,
  rateLimitAttempts: 3,
  rateLimitWindowHours: 1,
};

// Parse environment variables with fallback to defaults
export const resetConfig: ResetConfig = {
  tokenExpiryMinutes: parseInt(process.env.RESET_TOKEN_EXPIRY_MINUTES || '15', 10) || DEFAULT_CONFIG.tokenExpiryMinutes,
  rateLimitAttempts: parseInt(process.env.RESET_RATE_LIMIT_ATTEMPTS || '3', 10) || DEFAULT_CONFIG.rateLimitAttempts,
  rateLimitWindowHours: parseInt(process.env.RESET_RATE_LIMIT_WINDOW_HOURS || '1', 10) || DEFAULT_CONFIG.rateLimitWindowHours,
};

// Validation function to ensure configuration is valid
export function validateResetConfig(config: ResetConfig): void {
  if (config.tokenExpiryMinutes <= 0 || config.tokenExpiryMinutes > 60) {
    throw new Error('RESET_TOKEN_EXPIRY_MINUTES must be between 1 and 60 minutes');
  }
  
  if (config.rateLimitAttempts <= 0 || config.rateLimitAttempts > 10) {
    throw new Error('RESET_RATE_LIMIT_ATTEMPTS must be between 1 and 10');
  }
  
  if (config.rateLimitWindowHours <= 0 || config.rateLimitWindowHours > 24) {
    throw new Error('RESET_RATE_LIMIT_WINDOW_HOURS must be between 1 and 24 hours');
  }
}

// Validate configuration on module load
validateResetConfig(resetConfig);

// Helper functions for common calculations
export function getTokenExpiryDate(): Date {
  const now = new Date();
  now.setMinutes(now.getMinutes() + resetConfig.tokenExpiryMinutes);
  return now;
}

export function getSessionExpiryDate(): Date {
  // Sessions expire after 1 hour (longer than tokens to allow for user delays)
  const now = new Date();
  now.setHours(now.getHours() + 1);
  return now;
}

export function getRateLimitWindowStart(): Date {
  const now = new Date();
  now.setHours(now.getHours() - resetConfig.rateLimitWindowHours);
  return now;
}