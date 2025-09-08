import { useState, useEffect, useCallback, useRef } from 'react';
import { Trip, TripStatus } from '../types';
import TripService from '../services/TripService';
import { Logger } from '../utils';
import { useAsyncErrorBoundary } from '../components/AsyncErrorBoundary';

export interface UseTripsState {
  trips: Trip[];
  loading: boolean;
  error: string | null;
  refreshing: boolean;
}

export interface UseTripsActions {
  refetch: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
  updateTripStatus: (tripId: string, status: TripStatus) => Promise<void>;
  deleteTrip: (tripId: string) => Promise<void>;
}

export interface UseTripsResult extends UseTripsState, UseTripsActions {}

export const useTrips = (autoFetch = true): UseTripsResult => {
  const [state, setState] = useState<UseTripsState>({
    trips: [],
    loading: true,
    error: null,
    refreshing: false,
  });
  
  const { captureAsyncError } = useAsyncErrorBoundary();
  const isMountedRef = useRef(true);

  const setStateIfMounted = useCallback((newState: Partial<UseTripsState>) => {
    if (isMountedRef.current) {
      setState(prevState => ({ ...prevState, ...newState }));
    }
  }, []);

  const fetchTrips = useCallback(async (isRefresh = false) => {
    try {
      setStateIfMounted({ 
        loading: !isRefresh, 
        refreshing: isRefresh, 
        error: null 
      });

      Logger.debug('useTrips: Fetching trips');
      const trips = await TripService.getAllTrips();
      
      setStateIfMounted({
        trips,
        loading: false,
        refreshing: false,
        error: null,
      });

      Logger.debug('useTrips: Trips fetched successfully', { count: trips.length });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch trips';
      
      Logger.error('useTrips: Failed to fetch trips', error as Error);
      
      setStateIfMounted({
        loading: false,
        refreshing: false,
        error: errorMessage,
      });

      // Don't capture error boundary for initial load failures
      if (isRefresh) {
        captureAsyncError(error instanceof Error ? error : new Error(errorMessage));
      }
    }
  }, [setStateIfMounted, captureAsyncError]);

  const refetch = useCallback(async () => {
    await fetchTrips(false);
  }, [fetchTrips]);

  const refresh = useCallback(async () => {
    await fetchTrips(true);
  }, [fetchTrips]);

  const clearError = useCallback(() => {
    setStateIfMounted({ error: null });
  }, [setStateIfMounted]);

  const updateTripStatus = useCallback(async (tripId: string, status: TripStatus) => {
    try {
      Logger.info('useTrips: Updating trip status', { tripId, status });
      
      await TripService.updateTripStatus(tripId, status);
      
      // Update local state optimistically
      setStateIfMounted({
        trips: state.trips.map(trip => 
          trip.tripId === tripId 
            ? { ...trip, status, lastUpdate: new Date() }
            : trip
        ),
      });

      Logger.info('useTrips: Trip status updated successfully', { tripId, status });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update trip status';
      Logger.error('useTrips: Failed to update trip status', error as Error, { tripId, status });
      
      setStateIfMounted({ error: errorMessage });
      captureAsyncError(error instanceof Error ? error : new Error(errorMessage));
      throw error;
    }
  }, [state.trips, setStateIfMounted, captureAsyncError]);

  const deleteTrip = useCallback(async (tripId: string) => {
    try {
      Logger.info('useTrips: Deleting trip', { tripId });
      
      await TripService.deleteTrip(tripId);
      
      // Update local state optimistically
      setStateIfMounted({
        trips: state.trips.filter(trip => trip.tripId !== tripId),
      });

      Logger.info('useTrips: Trip deleted successfully', { tripId });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete trip';
      Logger.error('useTrips: Failed to delete trip', error as Error, { tripId });
      
      setStateIfMounted({ error: errorMessage });
      captureAsyncError(error instanceof Error ? error : new Error(errorMessage));
      throw error;
    }
  }, [state.trips, setStateIfMounted, captureAsyncError]);

  useEffect(() => {
    isMountedRef.current = true;
    
    if (autoFetch) {
      fetchTrips(false);
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [autoFetch, fetchTrips]);

  return {
    ...state,
    refetch,
    refresh,
    clearError,
    updateTripStatus,
    deleteTrip,
  };
};

// Specialized hooks for different trip types
export const useOngoingTrips = (): UseTripsResult => {
  const { trips, loading, error, refreshing, ...actions } = useTrips();
  
  const ongoingTrips = trips.filter(trip => 
    trip.status === 'pending' || trip.status === 'in_transit'
  );

  return {
    trips: ongoingTrips,
    loading,
    error,
    refreshing,
    ...actions,
  };
};

export const useCompletedTrips = (): UseTripsResult => {
  const { trips, loading, error, refreshing, ...actions } = useTrips();
  
  const completedTrips = trips.filter(trip => 
    trip.status === 'delivered' || trip.status === 'cancelled'
  );

  return {
    trips: completedTrips,
    loading,
    error,
    refreshing,
    ...actions,
  };
};

export const useTripsByStatus = (status: TripStatus): UseTripsResult => {
  const { trips, loading, error, refreshing, ...actions } = useTrips();
  
  const filteredTrips = trips.filter(trip => trip.status === status);

  return {
    trips: filteredTrips,
    loading,
    error,
    refreshing,
    ...actions,
  };
};