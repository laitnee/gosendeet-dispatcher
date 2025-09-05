import OfflineQueueService from '../OfflineQueueService';
import * as SecureStore from 'expo-secure-store';
import ApiService from '../ApiService';
import TripService from '../TripService';
import { OfflineLocationUpdate } from '../../types';

jest.mock('expo-secure-store');
jest.mock('../ApiService');
jest.mock('../TripService');

describe('OfflineQueueService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('queueLocationUpdate', () => {
    it('should queue location update for offline retry', async () => {
      const mockUpdate: OfflineLocationUpdate = {
        tripId: 'trip-123',
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        ts: new Date(),
        retryCount: 0,
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      await OfflineQueueService.queueLocationUpdate(mockUpdate);

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'offline_queue',
        JSON.stringify([{
          ...mockUpdate,
          ts: mockUpdate.ts.toISOString(),
        }])
      );
    });

    it('should add to existing queue', async () => {
      const existingUpdate = {
        tripId: 'trip-456',
        lat: 111.111,
        lng: 222.222,
        accuracy: 15,
        ts: '2023-01-01T00:00:00.000Z',
        retryCount: 1,
      };

      const newUpdate: OfflineLocationUpdate = {
        tripId: 'trip-123',
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        ts: new Date(),
        retryCount: 0,
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
        JSON.stringify([existingUpdate])
      );
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      await OfflineQueueService.queueLocationUpdate(newUpdate);

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'offline_queue',
        JSON.stringify([
          existingUpdate,
          {
            ...newUpdate,
            ts: newUpdate.ts.toISOString(),
          }
        ])
      );
    });
  });

  describe('processOfflineQueue', () => {
    it('should process queued updates successfully', async () => {
      const queuedUpdate = {
        tripId: 'trip-123',
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        ts: '2023-01-01T00:00:00.000Z',
        retryCount: 0,
      };

      const mockTrip = {
        tripId: 'trip-123',
        authToken: 'test-token',
        parcelId: 'parcel-123',
        status: 'in_transit' as const,
        linkPublic: 'public-link',
        linkSecure: 'secure-link',
        lastUpdate: new Date(),
        createdAt: new Date(),
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
        JSON.stringify([queuedUpdate])
      );
      (TripService.getTrip as jest.Mock).mockResolvedValue(mockTrip);
      (ApiService.sendLocation as jest.Mock).mockResolvedValue(undefined);
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      await OfflineQueueService.processOfflineQueue();

      expect(ApiService.sendLocation).toHaveBeenCalledWith(
        'trip-123',
        'test-token',
        {
          lat: 123.456,
          lng: 789.012,
          accuracy: 10,
          ts: new Date('2023-01-01T00:00:00.000Z'),
        }
      );
      
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('offline_queue', '[]');
    });

    it('should retry failed updates with exponential backoff', async () => {
      const queuedUpdate = {
        tripId: 'trip-123',
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        ts: '2023-01-01T00:00:00.000Z',
        retryCount: 1,
        lastAttempt: '2023-01-01T00:00:00.000Z',
      };

      const mockTrip = {
        tripId: 'trip-123',
        authToken: 'test-token',
        parcelId: 'parcel-123',
        status: 'in_transit' as const,
        linkPublic: 'public-link',
        linkSecure: 'secure-link',
        lastUpdate: new Date(),
        createdAt: new Date(),
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
        JSON.stringify([queuedUpdate])
      );
      (TripService.getTrip as jest.Mock).mockResolvedValue(mockTrip);
      (ApiService.sendLocation as jest.Mock).mockRejectedValue(new Error('Network error'));
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      jest.spyOn(Date, 'now').mockReturnValue(new Date('2023-01-01T00:05:00.000Z').getTime());

      await OfflineQueueService.processOfflineQueue();

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'offline_queue',
        expect.stringContaining('"retryCount":2')
      );
    });

    it('should remove updates that exceed max retries', async () => {
      const queuedUpdate = {
        tripId: 'trip-123',
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        ts: '2023-01-01T00:00:00.000Z',
        retryCount: 5,
        lastAttempt: '2023-01-01T00:00:00.000Z',
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
        JSON.stringify([queuedUpdate])
      );

      await OfflineQueueService.processOfflineQueue();

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('offline_queue', '[]');
    });

    it('should remove updates for non-existent trips', async () => {
      const queuedUpdate = {
        tripId: 'trip-123',
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        ts: '2023-01-01T00:00:00.000Z',
        retryCount: 0,
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
        JSON.stringify([queuedUpdate])
      );
      (TripService.getTrip as jest.Mock).mockResolvedValue(null);

      await OfflineQueueService.processOfflineQueue();

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('offline_queue', '[]');
    });
  });

  describe('getQueueSize', () => {
    it('should return queue size', async () => {
      const queue = [
        {
          tripId: 'trip-1',
          lat: 123.456,
          lng: 789.012,
          accuracy: 10,
          ts: '2023-01-01T00:00:00.000Z',
          retryCount: 0,
        },
        {
          tripId: 'trip-2',
          lat: 111.111,
          lng: 222.222,
          accuracy: 15,
          ts: '2023-01-01T00:01:00.000Z',
          retryCount: 1,
        },
      ];

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(JSON.stringify(queue));

      const size = await OfflineQueueService.getQueueSize();

      expect(size).toBe(2);
    });

    it('should return 0 for empty queue', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      const size = await OfflineQueueService.getQueueSize();

      expect(size).toBe(0);
    });
  });

  describe('clearQueue', () => {
    it('should clear the queue', async () => {
      await OfflineQueueService.clearQueue();

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('offline_queue', '[]');
    });
  });
});