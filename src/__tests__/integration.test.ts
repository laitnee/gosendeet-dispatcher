import TripService from '../services/TripService';
import ApiService from '../services/ApiService';
import LocationService from '../services/LocationService';
import OfflineQueueService from '../services/OfflineQueueService';
import AppStateService from '../services/AppStateService';
import { Trip, CreateTripRequest, LocationUpdate } from '../types';

jest.mock('expo-secure-store');
jest.mock('expo-location');
jest.mock('expo-task-manager');

global.fetch = jest.fn();

describe('Integration Tests - Complete User Flows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Complete Trip Lifecycle', () => {
    it('should handle complete trip lifecycle from creation to completion', async () => {
      const createRequest: CreateTripRequest = {
        parcelId: 'PKG-12345',
        destination: 'New York, NY',
      };

      const createResponse = {
        tripId: 'trip-123',
        linkPublic: 'https://track.example.com/public/trip-123',
        linkSecure: 'https://track.example.com/secure/trip-123',
        authToken: 'auth-token-123',
      };

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(createResponse),
      });

      const mockSecureStore = require('expo-secure-store');
      mockSecureStore.setItemAsync.mockResolvedValue(undefined);
      mockSecureStore.getItemAsync.mockImplementation((key: string) => {
        if (key === 'trips_list') {
          return Promise.resolve(JSON.stringify(['trip-123']));
        }
        if (key === 'trip_trip-123') {
          return Promise.resolve(JSON.stringify({
            tripId: 'trip-123',
            parcelId: 'PKG-12345',
            destination: 'New York, NY',
            status: 'pending',
            linkPublic: 'https://track.example.com/public/trip-123',
            linkSecure: 'https://track.example.com/secure/trip-123',
            authToken: 'auth-token-123',
            createdAt: '2023-01-01T00:00:00.000Z',
            lastUpdate: '2023-01-01T00:00:00.000Z',
          }));
        }
        return Promise.resolve(null);
      });

      const response = await ApiService.createTrip(createRequest);
      expect(response).toEqual(createResponse);

      const trip: Trip = {
        tripId: response.tripId,
        parcelId: createRequest.parcelId,
        destination: createRequest.destination,
        status: 'pending',
        linkPublic: response.linkPublic,
        linkSecure: response.linkSecure,
        authToken: response.authToken,
        lastUpdate: new Date('2023-01-01'),
        createdAt: new Date('2023-01-01'),
      };

      await TripService.saveTrip(trip);
      expect(mockSecureStore.setItemAsync).toHaveBeenCalled();

      const savedTrip = await TripService.getTrip('trip-123');
      expect(savedTrip).toBeTruthy();
      expect(savedTrip!.status).toBe('pending');

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await ApiService.updateTripStatus('trip-123', 'auth-token-123', 'in_transit');
      await TripService.updateTrip('trip-123', { status: 'in_transit' });

      mockSecureStore.getItemAsync.mockImplementation((key: string) => {
        if (key === 'trip_trip-123') {
          return Promise.resolve(JSON.stringify({
            ...trip,
            status: 'in_transit',
            lastUpdate: new Date().toISOString(),
          }));
        }
        return Promise.resolve(null);
      });

      const updatedTrip = await TripService.getTrip('trip-123');
      expect(updatedTrip!.status).toBe('in_transit');

      await ApiService.endTrip('trip-123', 'auth-token-123');
      await TripService.updateTrip('trip-123', { status: 'delivered' });

      const ongoingTrips = await TripService.getOngoingTrips();
      expect(ongoingTrips).toHaveLength(0);

      const archivedTrips = await TripService.getArchivedTrips();
      expect(archivedTrips).toHaveLength(1);
      expect(archivedTrips[0].status).toBe('delivered');
    });
  });

  describe('Location Tracking Flow', () => {
    it('should handle location tracking lifecycle', async () => {
      const mockLocation = require('expo-location');
      const mockTaskManager = require('expo-task-manager');
      
      mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockLocation.requestBackgroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockLocation.hasServicesEnabledAsync.mockResolvedValue(true);
      mockLocation.startLocationUpdatesAsync.mockResolvedValue(undefined);
      mockLocation.stopLocationUpdatesAsync.mockResolvedValue(undefined);
      mockTaskManager.defineTask.mockReturnValue(undefined);

      const hasPermissions = await LocationService.requestPermissions();
      expect(hasPermissions).toBe(true);

      const mockTrip: Trip = {
        tripId: 'trip-123',
        parcelId: 'PKG-123',
        status: 'in_transit',
        linkPublic: 'public-link',
        linkSecure: 'secure-link',
        authToken: 'auth-token',
        lastUpdate: new Date(),
        createdAt: new Date(),
      };

      const mockSecureStore = require('expo-secure-store');
      mockSecureStore.getItemAsync.mockImplementation((key: string) => {
        if (key === 'trips_list') {
          return Promise.resolve(JSON.stringify(['trip-123']));
        }
        if (key === 'trip_trip-123') {
          return Promise.resolve(JSON.stringify({
            ...mockTrip,
            createdAt: mockTrip.createdAt.toISOString(),
            lastUpdate: mockTrip.lastUpdate.toISOString(),
          }));
        }
        return Promise.resolve(null);
      });

      await LocationService.startLocationTracking();
      expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalled();

      const locationUpdate: LocationUpdate = {
        lat: 40.7128,
        lng: -74.0060,
        accuracy: 10,
        speed: 25,
        heading: 90,
        ts: new Date(),
      };

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await LocationService.sendLocationForAllActiveTrips(locationUpdate);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/trips/trip-123/locate'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer auth-token',
          }),
        })
      );

      await LocationService.stopLocationTracking();
      expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalled();
    });
  });

  describe('Offline Queue Flow', () => {
    it('should handle offline location updates and retry mechanism', async () => {
      const mockSecureStore = require('expo-secure-store');
      let queueData: any[] = [];

      mockSecureStore.setItemAsync.mockImplementation((key: string, value: string) => {
        if (key === 'offline_queue') {
          queueData = JSON.parse(value);
        }
        return Promise.resolve();
      });

      mockSecureStore.getItemAsync.mockImplementation((key: string) => {
        if (key === 'offline_queue') {
          return Promise.resolve(JSON.stringify(queueData));
        }
        if (key === 'trip_trip-123') {
          return Promise.resolve(JSON.stringify({
            tripId: 'trip-123',
            authToken: 'auth-token',
            status: 'in_transit',
            parcelId: 'PKG-123',
            linkPublic: 'public-link',
            linkSecure: 'secure-link',
            lastUpdate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          }));
        }
        return Promise.resolve(null);
      });

      const offlineUpdate = {
        tripId: 'trip-123',
        lat: 40.7128,
        lng: -74.0060,
        accuracy: 10,
        ts: new Date(),
        retryCount: 0,
      };

      await OfflineQueueService.queueLocationUpdate(offlineUpdate);
      expect(queueData).toHaveLength(1);

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await OfflineQueueService.processOfflineQueue();
      expect(queueData).toHaveLength(0);

      (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      await OfflineQueueService.queueLocationUpdate(offlineUpdate);
      await OfflineQueueService.processOfflineQueue();

      expect(queueData).toHaveLength(1);
      expect(queueData[0].retryCount).toBe(1);
    });
  });

  describe('App State Recovery Flow', () => {
    it('should recover app state and resume tracking on restart', async () => {
      const mockLocation = require('expo-location');
      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockLocation.getBackgroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockLocation.hasServicesEnabledAsync.mockResolvedValue(true);
      mockLocation.startLocationUpdatesAsync.mockResolvedValue(undefined);

      const mockSecureStore = require('expo-secure-store');
      mockSecureStore.getItemAsync.mockImplementation((key: string) => {
        if (key === 'trips_list') {
          return Promise.resolve(JSON.stringify(['trip-123', 'trip-456']));
        }
        if (key === 'trip_trip-123') {
          return Promise.resolve(JSON.stringify({
            tripId: 'trip-123',
            status: 'in_transit',
            parcelId: 'PKG-123',
            authToken: 'auth-123',
            linkPublic: 'public-123',
            linkSecure: 'secure-123',
            lastUpdate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          }));
        }
        if (key === 'trip_trip-456') {
          return Promise.resolve(JSON.stringify({
            tripId: 'trip-456',
            status: 'pending',
            parcelId: 'PKG-456',
            authToken: 'auth-456',
            linkPublic: 'public-456',
            linkSecure: 'secure-456',
            lastUpdate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          }));
        }
        if (key === 'offline_queue') {
          return Promise.resolve('[]');
        }
        return Promise.resolve(null);
      });

      await AppStateService.initialize();

      expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalled();

      await AppStateService.handleAppStateChange('active');
      await AppStateService.handleAppStateChange('background');
      await AppStateService.cleanup();
    });
  });
});