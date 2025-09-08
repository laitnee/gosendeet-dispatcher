import { useState, useEffect, useCallback, useRef } from 'react';
import * as Location from 'expo-location';
import { Logger } from '../utils';
import { LOCATION_CONFIG } from '../config';
import { useAsyncErrorBoundary } from '../components/AsyncErrorBoundary';

export interface LocationCoordinate {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
}

export interface UseLocationState {
  location: LocationCoordinate | null;
  loading: boolean;
  error: string | null;
  permissionStatus: Location.LocationPermissionResponse | null;
}

export interface UseLocationActions {
  requestLocation: () => Promise<LocationCoordinate | null>;
  requestPermission: () => Promise<boolean>;
  clearError: () => void;
  refresh: () => Promise<void>;
}

export interface UseLocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  distanceInterval?: number;
  timeInterval?: number;
  autoStart?: boolean;
}

export interface UseLocationResult extends UseLocationState, UseLocationActions {}

export const useLocation = (options: UseLocationOptions = {}): UseLocationResult => {
  const {
    enableHighAccuracy = true,
    timeout = LOCATION_CONFIG.MAX_LOCATION_AGE,
    maximumAge = LOCATION_CONFIG.MAX_LOCATION_AGE,
    autoStart = false,
  } = options;

  const [state, setState] = useState<UseLocationState>({
    location: null,
    loading: false,
    error: null,
    permissionStatus: null,
  });

  const { captureAsyncError } = useAsyncErrorBoundary();
  const isMountedRef = useRef(true);
  const watchIdRef = useRef<Location.LocationSubscription | null>(null);

  const setStateIfMounted = useCallback((newState: Partial<UseLocationState>) => {
    if (isMountedRef.current) {
      setState(prevState => ({ ...prevState, ...newState }));
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      Logger.debug('useLocation: Requesting location permission');
      
      const permissionResponse = await Location.requestForegroundPermissionsAsync();
      
      setStateIfMounted({ permissionStatus: permissionResponse });

      if (permissionResponse.status === 'granted') {
        Logger.debug('useLocation: Location permission granted');
        return true;
      } else {
        const errorMessage = 'Location permission denied';
        Logger.warn('useLocation: Location permission denied');
        setStateIfMounted({ error: errorMessage });
        return false;
      }
    } catch (error) {
      const errorMessage = 'Failed to request location permission';
      Logger.error('useLocation: Failed to request permission', error as Error);
      
      setStateIfMounted({ error: errorMessage });
      return false;
    }
  }, [setStateIfMounted]);

  const getCurrentLocation = useCallback(async (): Promise<LocationCoordinate | null> => {
    try {
      Logger.debug('useLocation: Getting current location');
      
      const locationResult = await Location.getCurrentPositionAsync({
        accuracy: enableHighAccuracy 
          ? Location.Accuracy.High 
          : Location.Accuracy.Balanced,
        maximumAge,
        timeInterval: timeout,
      });

      const coordinate: LocationCoordinate = {
        latitude: locationResult.coords.latitude,
        longitude: locationResult.coords.longitude,
        accuracy: locationResult.coords.accuracy ?? undefined,
        altitude: locationResult.coords.altitude ?? undefined,
        heading: locationResult.coords.heading ?? undefined,
        speed: locationResult.coords.speed ?? undefined,
        timestamp: locationResult.timestamp,
      };

      Logger.debug('useLocation: Location obtained', {
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
        accuracy: coordinate.accuracy,
      });

      return coordinate;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get location';
      Logger.error('useLocation: Failed to get current location', error as Error);
      throw new Error(errorMessage);
    }
  }, [enableHighAccuracy, maximumAge, timeout]);

  const requestLocation = useCallback(async (): Promise<LocationCoordinate | null> => {
    try {
      setStateIfMounted({ loading: true, error: null });

      // Check and request permission if needed
      const hasPermission = state.permissionStatus?.status === 'granted' || await requestPermission();
      
      if (!hasPermission) {
        setStateIfMounted({ 
          loading: false, 
          error: 'Location permission is required' 
        });
        return null;
      }

      const location = await getCurrentLocation();
      
      setStateIfMounted({
        location,
        loading: false,
        error: null,
      });

      return location;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get location';
      
      setStateIfMounted({
        loading: false,
        error: errorMessage,
      });

      captureAsyncError(error instanceof Error ? error : new Error(errorMessage));
      return null;
    }
  }, [state.permissionStatus, requestPermission, getCurrentLocation, setStateIfMounted, captureAsyncError]);

  const clearError = useCallback(() => {
    setStateIfMounted({ error: null });
  }, [setStateIfMounted]);

  const refresh = useCallback(async () => {
    await requestLocation();
  }, [requestLocation]);

  // Check initial permission status
  useEffect(() => {
    isMountedRef.current = true;
    
    const checkPermissions = async () => {
      try {
        const permissionStatus = await Location.getForegroundPermissionsAsync();
        setStateIfMounted({ permissionStatus });
        
        if (autoStart && permissionStatus.status === 'granted') {
          await requestLocation();
        }
      } catch (error) {
        Logger.error('useLocation: Failed to check initial permissions', error as Error);
      }
    };

    checkPermissions();

    return () => {
      isMountedRef.current = false;
      if (watchIdRef.current) {
        watchIdRef.current.remove();
      }
    };
  }, [autoStart, requestLocation, setStateIfMounted]);

  return {
    ...state,
    requestLocation,
    requestPermission,
    clearError,
    refresh,
  };
};

// Hook for watching location changes
export const useLocationWatcher = (options: UseLocationOptions = {}): UseLocationResult & {
  startWatching: () => Promise<void>;
  stopWatching: () => void;
  isWatching: boolean;
} => {
  const {
    enableHighAccuracy = true,
    distanceInterval = LOCATION_CONFIG.DISTANCE_FILTER,
    timeInterval = LOCATION_CONFIG.INTERVAL_MOVING,
  } = options;

  const [state, setState] = useState<UseLocationState>({
    location: null,
    loading: false,
    error: null,
    permissionStatus: null,
  });

  const { captureAsyncError } = useAsyncErrorBoundary();
  const isMountedRef = useRef(true);
  const watchIdRef = useRef<Location.LocationSubscription | null>(null);
  const [isWatching, setIsWatching] = useState(false);

  const setStateIfMounted = useCallback((newState: Partial<UseLocationState>) => {
    if (isMountedRef.current) {
      setState(prevState => ({ ...prevState, ...newState }));
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      Logger.debug('useLocationWatcher: Requesting location permission');
      
      const permissionResponse = await Location.requestForegroundPermissionsAsync();
      
      setStateIfMounted({ permissionStatus: permissionResponse });

      if (permissionResponse.status === 'granted') {
        Logger.debug('useLocationWatcher: Location permission granted');
        return true;
      } else {
        const errorMessage = 'Location permission denied';
        Logger.warn('useLocationWatcher: Location permission denied');
        setStateIfMounted({ error: errorMessage });
        return false;
      }
    } catch (error) {
      const errorMessage = 'Failed to request location permission';
      Logger.error('useLocationWatcher: Failed to request permission', error as Error);
      
      setStateIfMounted({ error: errorMessage });
      return false;
    }
  }, [setStateIfMounted]);

  const startWatching = useCallback(async () => {
    try {
      if (watchIdRef.current || isWatching) {
        Logger.debug('useLocationWatcher: Already watching location');
        return;
      }

      setStateIfMounted({ loading: true, error: null });

      // Request permission first
      const hasPermission = await requestPermission();
      if (!hasPermission) {
        setStateIfMounted({ loading: false });
        return;
      }

      Logger.debug('useLocationWatcher: Starting location watching');
      
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: enableHighAccuracy 
            ? Location.Accuracy.High 
            : Location.Accuracy.Balanced,
          timeInterval,
          distanceInterval,
        },
        (locationResult) => {
          const coordinate: LocationCoordinate = {
            latitude: locationResult.coords.latitude,
            longitude: locationResult.coords.longitude,
            accuracy: locationResult.coords.accuracy ?? undefined,
            altitude: locationResult.coords.altitude ?? undefined,
            heading: locationResult.coords.heading ?? undefined,
            speed: locationResult.coords.speed ?? undefined,
            timestamp: locationResult.timestamp,
          };

          setStateIfMounted({ location: coordinate, error: null });
          
          Logger.debug('useLocationWatcher: Location updated', {
            latitude: coordinate.latitude,
            longitude: coordinate.longitude,
          });
        }
      );

      watchIdRef.current = subscription;
      setIsWatching(true);
      setStateIfMounted({ loading: false });
      
      Logger.debug('useLocationWatcher: Location watching started');
    } catch (error) {
      const errorMessage = 'Failed to start location watching';
      Logger.error('useLocationWatcher: Failed to start watching', error as Error);
      
      setStateIfMounted({ loading: false, error: errorMessage });
      setIsWatching(false);
      captureAsyncError(error instanceof Error ? error : new Error(errorMessage));
    }
  }, [enableHighAccuracy, timeInterval, distanceInterval, isWatching, requestPermission, setStateIfMounted, captureAsyncError]);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current) {
      watchIdRef.current.remove();
      watchIdRef.current = null;
      setIsWatching(false);
      Logger.debug('useLocationWatcher: Location watching stopped');
    }
  }, []);

  const requestLocation = useCallback(async (): Promise<LocationCoordinate | null> => {
    // For the watcher, this just starts watching if not already started
    if (!isWatching) {
      await startWatching();
    }
    return state.location;
  }, [isWatching, startWatching, state.location]);

  const clearError = useCallback(() => {
    setStateIfMounted({ error: null });
  }, [setStateIfMounted]);

  const refresh = useCallback(async () => {
    if (isWatching) {
      stopWatching();
    }
    await startWatching();
  }, [isWatching, stopWatching, startWatching]);

  useEffect(() => {
    isMountedRef.current = true;
    
    return () => {
      isMountedRef.current = false;
      stopWatching();
    };
  }, [stopWatching]);

  return {
    ...state,
    requestLocation,
    requestPermission,
    clearError,
    refresh,
    startWatching,
    stopWatching,
    isWatching,
  };
};