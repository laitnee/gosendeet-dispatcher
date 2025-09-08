// App Constants
export const APP_CONFIG = {
  NAME: 'GoSendeet Mobile',
  VERSION: '1.0.0',
  BUNDLE_ID: 'com.gosendeet.mobile',
} as const;

// API Constants
export const API_CONFIG = {
  TIMEOUT: 10000, // 10 seconds
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000, // 1 second
} as const;

// Storage Keys
export const STORAGE_KEYS = {
  TRIPS_LIST: 'trips_list',
  APP_STATE: 'app_state',
  USER_PREFERENCES: 'user_preferences',
  OFFLINE_QUEUE: 'offline_queue',
} as const;

// Location Constants
export const LOCATION_CONFIG = {
  ACCURACY: {
    HIGH: 'high',
    BALANCED: 'balanced',
    LOW: 'low',
  },
  UPDATE_INTERVAL: 10000, // 10 seconds
  MIN_DISTANCE_CHANGE: 10, // 10 meters
  TIMEOUT: 15000, // 15 seconds
  MAX_AGE: 300000, // 5 minutes
} as const;

// Trip Status
export const TRIP_STATUS = {
  PENDING: 'pending',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
} as const;

// UI Constants
export const UI_CONFIG = {
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 500,
  TOAST_DURATION: 3000,
  LOADING_TIMEOUT: 30000,
} as const;

// Validation Constants
export const VALIDATION_RULES = {
  PARCEL_ID: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 50,
    PATTERN: /^[a-zA-Z0-9-_]+$/,
  },
  DESTINATION: {
    MIN_LENGTH: 5,
    MAX_LENGTH: 200,
  },
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK: {
    NO_CONNECTION: 'No internet connection available',
    TIMEOUT: 'Request timed out. Please try again.',
    SERVER_ERROR: 'Server error occurred. Please try again later.',
    UNKNOWN: 'An unknown error occurred',
  },
  LOCATION: {
    PERMISSION_DENIED: 'Location permission is required for this feature',
    UNAVAILABLE: 'Location services are not available',
    TIMEOUT: 'Location request timed out',
  },
  VALIDATION: {
    REQUIRED_FIELD: 'This field is required',
    INVALID_FORMAT: 'Invalid format',
    TOO_SHORT: 'Value is too short',
    TOO_LONG: 'Value is too long',
  },
  TRIP: {
    NOT_FOUND: 'Trip not found',
    ALREADY_COMPLETED: 'Trip is already completed',
    INVALID_STATUS: 'Invalid trip status',
  },
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  TRIP: {
    CREATED: 'Trip created successfully',
    UPDATED: 'Trip updated successfully',
    COMPLETED: 'Trip completed successfully',
  },
  LOCATION: {
    UPDATED: 'Location updated successfully',
  },
  GENERAL: {
    SAVED: 'Changes saved successfully',
    SYNCED: 'Data synced successfully',
  },
} as const;

// Feature Flags (for development/testing)
export const FEATURE_FLAGS = {
  MOCK_API: __DEV__,
  DETAILED_LOGGING: __DEV__,
  ERROR_REPORTING: !__DEV__,
  OFFLINE_MODE: true,
  BACKGROUND_LOCATION: true,
} as const;

// Development Constants
export const DEV_CONFIG = {
  LOG_LEVEL: __DEV__ ? 'debug' : 'error',
  ENABLE_FLIPPER: __DEV__,
  SHOW_PERFORMANCE_METRICS: __DEV__,
} as const;