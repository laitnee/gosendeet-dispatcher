import { AppState, AppStateStatus } from 'react-native';
import LocationService from './LocationService';
import OfflineQueueService from './OfflineQueueService';
import TripService from './TripService';

class AppStateService {
  private static initialized = false;
  private static queueProcessInterval?: ReturnType<typeof setInterval>;

  static async initialize(): Promise<void> {
    if (this.initialized) {
      console.log('AppStateService already initialized');
      return;
    }

    try {
      console.log('Initializing AppStateService...');
      
      await this.setupAppStateListener();
      await this.recoverAppState();
      
      this.queueProcessInterval = OfflineQueueService.startPeriodicProcessing();
      
      this.initialized = true;
      console.log('AppStateService initialized successfully');
    } catch (error) {
      console.error('Error initializing AppStateService:', error);
      throw error;
    }
  }

  static async handleAppStateChange(nextAppState: AppStateStatus): Promise<void> {
    console.log('App state changed to:', nextAppState);

    try {
      if (nextAppState === 'active') {
        await AppStateService.handleAppBecameActive();
      } else if (nextAppState === 'background') {
        await AppStateService.handleAppWentToBackground();
      }
    } catch (error) {
      console.error('Error handling app state change:', error);
    }
  }

  static async cleanup(): Promise<void> {
    try {
      console.log('Cleaning up AppStateService...');
      
      if (this.queueProcessInterval) {
        clearInterval(this.queueProcessInterval);
        this.queueProcessInterval = undefined;
      }
      
      await LocationService.stopLocationTracking();
      
      // Note: removeEventListener is deprecated, but keeping for compatibility
      
      this.initialized = false;
      console.log('AppStateService cleaned up');
    } catch (error) {
      console.error('Error cleaning up AppStateService:', error);
    }
  }

  private static async setupAppStateListener(): Promise<void> {
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  private static async recoverAppState(): Promise<void> {
    try {
      console.log('Recovering app state...');
      
      const activeTrips = await TripService.getOngoingTrips();
      const inTransitTrips = activeTrips.filter(trip => trip.status === 'in_transit');
      
      console.log(`Found ${activeTrips.length} ongoing trips, ${inTransitTrips.length} in transit`);
      
      if (inTransitTrips.length > 0) {
        await this.ensureLocationPermissions();
        await LocationService.resumeTrackingIfNeeded();
      }
      
      await OfflineQueueService.processOfflineQueue();
      
      console.log('App state recovery completed');
    } catch (error) {
      console.error('Error recovering app state:', error);
    }
  }

  private static async handleAppBecameActive(): Promise<void> {
    console.log('App became active - processing queued updates and resuming tracking');
    
    try {
      await OfflineQueueService.processOfflineQueue();
      await LocationService.resumeTrackingIfNeeded();
    } catch (error) {
      console.error('Error handling app became active:', error);
    }
  }

  private static async handleAppWentToBackground(): Promise<void> {
    console.log('App went to background - background location tracking will continue if needed');
    
    try {
      const queueSize = await OfflineQueueService.getQueueSize();
      if (queueSize > 0) {
        console.log(`${queueSize} items in offline queue will be processed when app becomes active`);
      }
    } catch (error) {
      console.error('Error handling app went to background:', error);
    }
  }

  private static async ensureLocationPermissions(): Promise<boolean> {
    try {
      console.log('Checking location permissions...');
      const hasPermissions = await LocationService.hasPermissions();
      
      if (!hasPermissions) {
        console.log('Location permissions not granted, requesting...');
        const granted = await LocationService.requestPermissions();
        
        if (!granted) {
          console.log('Location permissions denied by user');
          return false;
        }
        console.log('Location permissions granted successfully');
      } else {
        console.log('Location permissions already granted');
      }
      
      return true;
    } catch (error) {
      console.error('Error ensuring location permissions:', error);
      return false;
    }
  }
}

export default AppStateService;