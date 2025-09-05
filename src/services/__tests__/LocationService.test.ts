import LocationService from '../LocationService';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

jest.mock('expo-location');
jest.mock('expo-task-manager');
jest.mock('../TripService');
jest.mock('../ApiService');

describe('LocationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestPermissions', () => {
    it('should request location permissions successfully', async () => {
      (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });
      (Location.requestBackgroundPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });

      const result = await LocationService.requestPermissions();

      expect(result).toBe(true);
      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
      expect(Location.requestBackgroundPermissionsAsync).toHaveBeenCalled();
    });

    it('should return false when permissions are denied', async () => {
      (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      const result = await LocationService.requestPermissions();

      expect(result).toBe(false);
    });
  });

  describe('startLocationTracking', () => {
    it('should start location tracking for active trips', async () => {
      (Location.hasServicesEnabledAsync as jest.Mock).mockResolvedValue(true);
      (TaskManager.defineTask as jest.Mock).mockReturnValue(undefined);
      (Location.startLocationUpdatesAsync as jest.Mock).mockResolvedValue(undefined);

      await LocationService.startLocationTracking();

      expect(Location.hasServicesEnabledAsync).toHaveBeenCalled();
      expect(TaskManager.defineTask).toHaveBeenCalled();
      expect(Location.startLocationUpdatesAsync).toHaveBeenCalled();
    });

    it('should throw error when location services are disabled', async () => {
      (Location.hasServicesEnabledAsync as jest.Mock).mockResolvedValue(false);

      await expect(LocationService.startLocationTracking()).rejects.toThrow(
        'Location services are not enabled'
      );
    });
  });

  describe('stopLocationTracking', () => {
    it('should stop location tracking', async () => {
      (Location.stopLocationUpdatesAsync as jest.Mock).mockResolvedValue(undefined);

      await LocationService.stopLocationTracking();

      expect(Location.stopLocationUpdatesAsync).toHaveBeenCalled();
    });
  });

  describe('getCurrentLocation', () => {
    it('should get current location', async () => {
      const mockLocation = {
        coords: {
          latitude: 123.456,
          longitude: 789.012,
          accuracy: 10,
          speed: 5,
          heading: 90,
        },
        timestamp: Date.now(),
      };

      (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue(mockLocation);

      const result = await LocationService.getCurrentLocation();

      expect(result).toEqual({
        lat: mockLocation.coords.latitude,
        lng: mockLocation.coords.longitude,
        accuracy: mockLocation.coords.accuracy,
        speed: mockLocation.coords.speed,
        heading: mockLocation.coords.heading,
        ts: new Date(mockLocation.timestamp),
      });
    });
  });
});