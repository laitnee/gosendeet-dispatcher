export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000';

export const APP_CONFIG = {
  USE_MOCK_SERVICE: process.env.EXPO_PUBLIC_USE_MOCK_SERVICE === 'false' ? false : true, // Default to mock service
  PRODUCTION_API_URL: 'https://api.gosendeet.com',
  DEVELOPMENT_API_URL: 'http://localhost:3000',
};

export const LOCATION_TRACKING = {
  ACCURACY: 'high' as const,
  INTERVAL_MOVING: 5000,
  INTERVAL_IDLE: 20000,
  MIN_ACCURACY: 50,
  TASK_NAME: 'background-location-task',
};

export const RETRY_CONFIG = {
  MAX_RETRIES: 5,
  BASE_DELAY: 1000,
  MAX_DELAY: 30000,
  JITTER_FACTOR: 0.1,
};