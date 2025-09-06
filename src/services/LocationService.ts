import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import TripService from './TripService';
import ApiService from './ApiService';
import OfflineQueueService from './OfflineQueueService';
import { LOCATION_TRACKING } from '../config';
import { LocationUpdate } from '../types';

class LocationService {
  private static isTracking = false;
  
  static async requestPermissions(): Promise<boolean> {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        console.log('Foreground location permission not granted');
        return false;
      }

      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus !== 'granted') {
        console.log('Background location permission not granted');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  static async hasPermissions(): Promise<boolean> {
    try {
      const { status: foregroundStatus } = await Location.getForegroundPermissionsAsync();
      const { status: backgroundStatus } = await Location.getBackgroundPermissionsAsync();
      
      return foregroundStatus === 'granted' && backgroundStatus === 'granted';
    } catch (error) {
      console.error('Error checking location permissions:', error);
      return false;
    }
  }

  static async startLocationTracking(): Promise<void> {
    try {
      if (this.isTracking) {
        console.log('Location tracking already started');
        return;
      }

      const hasPermissions = await this.hasPermissions();
      if (!hasPermissions) {
        throw new Error('Location permissions not granted');
      }

      const isLocationEnabled = await Location.hasServicesEnabledAsync();
      if (!isLocationEnabled) {
        throw new Error('Location services are not enabled');
      }

      TaskManager.defineTask(LOCATION_TRACKING.TASK_NAME, this.backgroundLocationTask);

      const options: Location.LocationTaskOptions = {
        accuracy: Location.Accuracy.High,
        timeInterval: LOCATION_TRACKING.INTERVAL_MOVING,
        distanceInterval: 1,
        deferredUpdatesInterval: LOCATION_TRACKING.INTERVAL_IDLE,
        foregroundService: {
          notificationTitle: 'GoSendeet Tracking',
          notificationBody: 'Tracking active trips in the background',
        },
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
      };

      await Location.startLocationUpdatesAsync(LOCATION_TRACKING.TASK_NAME, options);
      this.isTracking = true;
      
      console.log('Location tracking started');
    } catch (error) {
      console.error('Error starting location tracking:', error);
      throw error;
    }
  }

  static async stopLocationTracking(): Promise<void> {
    try {
      if (!this.isTracking) {
        console.log('Location tracking not started');
        return;
      }

      await Location.stopLocationUpdatesAsync(LOCATION_TRACKING.TASK_NAME);
      this.isTracking = false;
      
      console.log('Location tracking stopped');
    } catch (error) {
      console.error('Error stopping location tracking:', error);
      throw error;
    }
  }

  static async getCurrentLocation(): Promise<LocationUpdate> {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      return {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy || 0,
        speed: location.coords.speed || undefined,
        heading: location.coords.heading || undefined,
        ts: new Date(location.timestamp),
      };
    } catch (error) {
      console.error('Error getting current location:', error);
      throw error;
    }
  }

  static async sendLocationForAllActiveTrips(location: LocationUpdate): Promise<void> {
    try {
      const activeTrips = await TripService.getOngoingTrips();
      const inTransitTrips = activeTrips.filter(trip => trip.status === 'in_transit');

      if (inTransitTrips.length === 0) {
        console.log('No active in-transit trips, stopping location tracking');
        await this.stopLocationTracking();
        return;
      }

      const locationPromises = inTransitTrips.map(async (trip) => {
        try {
          await ApiService.sendLocation(trip.tripId, trip.authToken, location);
          
          await TripService.updateTrip(trip.tripId, {
            lastLocation: location,
          });
          
          console.log(`Location sent for trip ${trip.tripId}`);
        } catch (error) {
          console.error(`Failed to send location for trip ${trip.tripId}:`, error);
          
          await OfflineQueueService.queueLocationUpdate({
            ...location,
            tripId: trip.tripId,
            retryCount: 0,
          });
          
          console.log(`Location queued for offline retry: ${trip.tripId}`);
        }
      });

      await Promise.all(locationPromises);
    } catch (error) {
      console.error('Error sending location for active trips:', error);
    }
  }

  static async resumeTrackingIfNeeded(): Promise<void> {
    try {
      const activeTrips = await TripService.getOngoingTrips();
      const inTransitTrips = activeTrips.filter(trip => trip.status === 'in_transit');

      if (inTransitTrips.length > 0 && !this.isTracking) {
        console.log(`Resuming location tracking for ${inTransitTrips.length} active trips`);
        await this.startLocationTracking();
      } else if (inTransitTrips.length === 0 && this.isTracking) {
        console.log('No active trips, stopping location tracking');
        await this.stopLocationTracking();
      }
    } catch (error) {
      console.error('Error resuming location tracking:', error);
    }
  }

  static isLocationTrackingActive(): boolean {
    return this.isTracking;
  }

  private static backgroundLocationTask = async ({
    data,
    error,
  }: {
    data: { locations: Location.LocationObject[] };
    error: TaskManager.TaskManagerError | null;
  }) => {
    const { locations } = data;
    if (error) {
      console.error('Background location task error:', error);
      return;
    }

    if (!locations || locations.length === 0) {
      console.log('No locations received in background task');
      return;
    }

    try {
      const latestLocation = locations[locations.length - 1];
      
      if (!latestLocation.coords.accuracy || 
          latestLocation.coords.accuracy > LOCATION_TRACKING.MIN_ACCURACY) {
        console.log('Location accuracy too low, skipping update');
        return;
      }

      const locationUpdate: LocationUpdate = {
        lat: latestLocation.coords.latitude,
        lng: latestLocation.coords.longitude,
        accuracy: latestLocation.coords.accuracy,
        speed: latestLocation.coords.speed || undefined,
        heading: latestLocation.coords.heading || undefined,
        ts: new Date(latestLocation.timestamp),
      };

      console.log('Processing background location update:', locationUpdate);
      await LocationService.sendLocationForAllActiveTrips(locationUpdate);
    } catch (error) {
      console.error('Error in background location task:', error);
    }
  };
}

export default LocationService;