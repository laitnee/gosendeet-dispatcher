import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';
import { Logger } from '../utils';
import { LocationUpdate } from '../types';

/**
 * Simple LocationService that focuses on basic location functionality
 * No background tracking, no complex permissions - just works
 */
class SimpleLocationService {
  
  /**
   * Request location permission and get current location
   * Shows clear feedback to user if permissions are denied
   */
  static async getCurrentLocation(): Promise<LocationUpdate | null> {
    try {
      Logger.info('SimpleLocationService: Requesting current location');

      // Check if location services are enabled
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        this.showLocationServicesDisabledAlert();
        return null;
      }

      // Check current permission status
      const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
      
      let finalStatus = existingStatus;
      
      // Request permission if not already granted
      if (existingStatus !== 'granted') {
        Logger.info('SimpleLocationService: Requesting location permission');
        const { status } = await Location.requestForegroundPermissionsAsync();
        finalStatus = status;
      }

      // Handle permission denied
      if (finalStatus !== 'granted') {
        this.showPermissionDeniedAlert();
        return null;
      }

      // Get location
      Logger.info('SimpleLocationService: Getting location');
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeout: 15000, // 15 seconds
      });

      const locationUpdate: LocationUpdate = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy || 0,
        speed: location.coords.speed || undefined,
        heading: location.coords.heading || undefined,
        ts: new Date(location.timestamp),
      };

      Logger.info('SimpleLocationService: Location obtained successfully', {
        lat: locationUpdate.lat,
        lng: locationUpdate.lng,
        accuracy: locationUpdate.accuracy,
      });

      return locationUpdate;

    } catch (error) {
      Logger.error('SimpleLocationService: Error getting location', error as Error);
      this.showLocationErrorAlert(error as Error);
      return null;
    }
  }

  /**
   * Check if we have location permissions
   */
  static async hasLocationPermission(): Promise<boolean> {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      Logger.error('SimpleLocationService: Error checking permissions', error as Error);
      return false;
    }
  }

  /**
   * Open device settings for the user to enable location permissions
   */
  static openLocationSettings(): void {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  }

  // Alert helpers
  private static showLocationServicesDisabledAlert(): void {
    Alert.alert(
      'Location Services Disabled',
      'Please enable location services in your device settings to use this feature.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: this.openLocationSettings },
      ]
    );
  }

  private static showPermissionDeniedAlert(): void {
    Alert.alert(
      'Location Permission Required',
      'This app needs location permission to show your current location on the map. You can enable it in Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: this.openLocationSettings },
      ]
    );
  }

  private static showLocationErrorAlert(error: Error): void {
    let message = 'Unable to get your current location. Please try again.';
    
    if (error.message.includes('timeout')) {
      message = 'Location request timed out. Please make sure you have a clear view of the sky and try again.';
    } else if (error.message.includes('permission')) {
      message = 'Location permission is required. Please enable it in Settings.';
    }

    Alert.alert(
      'Location Error',
      message,
      [
        { text: 'OK' },
        { text: 'Open Settings', onPress: this.openLocationSettings },
      ]
    );
  }
}

export default SimpleLocationService;