import { Platform } from 'react-native';

// Environment Variables with validation
const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (!value && !defaultValue) {
    throw new Error(`Environment variable ${key} is required`);
  }
  return value || defaultValue!;
};

const getBooleanEnvVar = (key: string, defaultValue: boolean): boolean => {
  const value = process.env[key];
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
};

// API Configuration
export const API_CONFIG = {
  BASE_URL: getEnvVar('EXPO_PUBLIC_API_BASE_URL', 'http://localhost:3000'),
  TIMEOUT: 10000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
  PRODUCTION_URL: 'https://api.gosendeet.com',
  DEVELOPMENT_URL: 'http://localhost:3000',
} as const;

// App Configuration
export const APP_CONFIG = {
  USE_MOCK_SERVICE: getBooleanEnvVar('EXPO_PUBLIC_USE_MOCK_SERVICE', true),
  ENVIRONMENT: getEnvVar('EXPO_PUBLIC_ENVIRONMENT', __DEV__ ? 'development' : 'production'),
  VERSION: '1.0.0',
  BUILD_NUMBER: getEnvVar('EXPO_PUBLIC_BUILD_NUMBER', '1'),
  IS_DEV: __DEV__,
  IS_IOS: Platform.OS === 'ios',
  IS_ANDROID: Platform.OS === 'android',
} as const;

// Location Tracking Configuration
export const LOCATION_CONFIG = {
  ACCURACY: 'high' as const,
  INTERVAL_MOVING: 5000, // 5 seconds
  INTERVAL_IDLE: 20000, // 20 seconds
  MIN_ACCURACY: 50, // meters
  BACKGROUND_TASK_NAME: 'background-location-task',
  PERMISSION_REQUEST_DELAY: 1000,
  MAX_LOCATION_AGE: 300000, // 5 minutes
  DISTANCE_FILTER: 10, // meters
} as const;

// Retry Configuration
export const RETRY_CONFIG = {
  MAX_RETRIES: 5,
  BASE_DELAY: 1000, // 1 second
  MAX_DELAY: 30000, // 30 seconds
  JITTER_FACTOR: 0.1,
  BACKOFF_MULTIPLIER: 2,
} as const;

// Storage Configuration
export const STORAGE_CONFIG = {
  MAX_OFFLINE_QUEUE_SIZE: 100,
  CLEANUP_INTERVAL: 24 * 60 * 60 * 1000, // 24 hours
  MAX_TRIP_HISTORY_DAYS: 30,
  ENCRYPTION_KEY_LENGTH: 256,
} as const;

// Logging Configuration
export const LOG_CONFIG = {
  LEVEL: __DEV__ ? 'debug' : 'error',
  MAX_LOG_SIZE: 1024 * 1024, // 1MB
  MAX_LOG_FILES: 5,
  CONSOLE_LOGGING: __DEV__,
  FILE_LOGGING: !__DEV__,
  REMOTE_LOGGING: !__DEV__,
} as const;

// Feature Flags
export const FEATURE_FLAGS = {
  MOCK_API: getBooleanEnvVar('EXPO_PUBLIC_USE_MOCK_SERVICE', __DEV__),
  OFFLINE_MODE: true,
  BACKGROUND_LOCATION: true,
  ERROR_REPORTING: !__DEV__,
  ANALYTICS: !__DEV__,
  CRASH_REPORTING: !__DEV__,
  PERFORMANCE_MONITORING: !__DEV__,
} as const;

// UI Configuration
export const UI_CONFIG = {
  ANIMATION_DURATION: 300,
  TOAST_DURATION: 3000,
  DEBOUNCE_DELAY: 500,
  LONG_PRESS_DURATION: 500,
  DOUBLE_TAP_DELAY: 300,
  LOADING_TIMEOUT: 30000,
  PULL_TO_REFRESH_DISTANCE: 100,
} as const;

// Validation helper
export const validateConfig = (): void => {
  const requiredEnvVars: string[] = [
    // Add required environment variables here
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }
};

// Initialize configuration validation
if (!__DEV__) {
  validateConfig();
}

// Legacy exports for backward compatibility
export const API_BASE_URL = API_CONFIG.BASE_URL;
export const LOCATION_TRACKING = LOCATION_CONFIG;