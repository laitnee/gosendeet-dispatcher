import TripService from '../TripService';
import * as SecureStore from 'expo-secure-store';
import { Trip, TripStatus } from '../../types';

jest.mock('expo-secure-store');

describe('TripService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveTrip', () => {
    it('should save trip to secure store', async () => {
      const mockTrip: Trip = {
        tripId: 'trip-123',
        parcelId: 'parcel-456',
        destination: 'Test Destination',
        status: 'pending' as TripStatus,
        linkPublic: 'https://public.link',
        linkSecure: 'https://secure.link',
        authToken: 'test-token',
        lastUpdate: new Date('2023-01-01'),
        createdAt: new Date('2023-01-01'),
      };

      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      await TripService.saveTrip(mockTrip);

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        `trip_${mockTrip.tripId}`,
        JSON.stringify({
          ...mockTrip,
          lastUpdate: mockTrip.lastUpdate.toISOString(),
          createdAt: mockTrip.createdAt.toISOString(),
        })
      );
    });
  });

  describe('getTrip', () => {
    it('should retrieve and parse trip from secure store', async () => {
      const mockTripData = {
        tripId: 'trip-123',
        parcelId: 'parcel-456',
        status: 'pending',
        linkPublic: 'https://public.link',
        linkSecure: 'https://secure.link',
        authToken: 'test-token',
        lastUpdate: '2023-01-01T00:00:00.000Z',
        createdAt: '2023-01-01T00:00:00.000Z',
      };

      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(JSON.stringify(mockTripData));

      const result = await TripService.getTrip('trip-123');

      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('trip_trip-123');
      expect(result).toEqual({
        ...mockTripData,
        lastUpdate: new Date('2023-01-01T00:00:00.000Z'),
        createdAt: new Date('2023-01-01T00:00:00.000Z'),
      });
    });

    it('should return null for non-existent trip', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      const result = await TripService.getTrip('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAllTrips', () => {
    it('should retrieve all trips from secure store', async () => {
      const mockTrip1 = {
        tripId: 'trip-1',
        parcelId: 'parcel-1',
        status: 'pending',
        linkPublic: 'https://public1.link',
        linkSecure: 'https://secure1.link',
        authToken: 'token-1',
        lastUpdate: '2023-01-01T00:00:00.000Z',
        createdAt: '2023-01-01T00:00:00.000Z',
      };

      const mockTrip2 = {
        tripId: 'trip-2',
        parcelId: 'parcel-2',
        status: 'in_transit',
        linkPublic: 'https://public2.link',
        linkSecure: 'https://secure2.link',
        authToken: 'token-2',
        lastUpdate: '2023-01-02T00:00:00.000Z',
        createdAt: '2023-01-02T00:00:00.000Z',
      };

      (SecureStore.getItemAsync as jest.Mock)
        .mockResolvedValueOnce(JSON.stringify(['trip-1', 'trip-2']))
        .mockResolvedValueOnce(JSON.stringify(mockTrip1))
        .mockResolvedValueOnce(JSON.stringify(mockTrip2));

      const result = await TripService.getAllTrips();

      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('trips_list');
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('trip_trip-1');
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('trip_trip-2');
      expect(result).toHaveLength(2);
      expect(result[0].tripId).toBe('trip-1');
      expect(result[1].tripId).toBe('trip-2');
    });

    it('should return empty array when no trips exist', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      const result = await TripService.getAllTrips();

      expect(result).toEqual([]);
    });
  });

  describe('removeTrip', () => {
    it('should remove trip from secure store and update trips list', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(JSON.stringify(['trip-1', 'trip-2']));
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);
      (SecureStore.deleteItemAsync as jest.Mock).mockResolvedValue(undefined);

      await TripService.removeTrip('trip-1');

      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('trip_trip-1');
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('trips_list', JSON.stringify(['trip-2']));
    });
  });

  describe('getOngoingTrips', () => {
    it('should return only ongoing trips', async () => {
      const mockTrips = [
        { tripId: 'trip-1', status: 'pending' as TripStatus, parcelId: 'p1', linkPublic: 'l1', linkSecure: 's1', authToken: 't1', lastUpdate: new Date(), createdAt: new Date() },
        { tripId: 'trip-2', status: 'in_transit' as TripStatus, parcelId: 'p2', linkPublic: 'l2', linkSecure: 's2', authToken: 't2', lastUpdate: new Date(), createdAt: new Date() },
        { tripId: 'trip-3', status: 'delivered' as TripStatus, parcelId: 'p3', linkPublic: 'l3', linkSecure: 's3', authToken: 't3', lastUpdate: new Date(), createdAt: new Date() },
      ];

      jest.spyOn(TripService, 'getAllTrips').mockResolvedValue(mockTrips);

      const result = await TripService.getOngoingTrips();

      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('pending');
      expect(result[1].status).toBe('in_transit');
    });
  });

  describe('getArchivedTrips', () => {
    it('should return only completed trips', async () => {
      const mockTrips = [
        { tripId: 'trip-1', status: 'pending' as TripStatus, parcelId: 'p1', linkPublic: 'l1', linkSecure: 's1', authToken: 't1', lastUpdate: new Date(), createdAt: new Date() },
        { tripId: 'trip-2', status: 'delivered' as TripStatus, parcelId: 'p2', linkPublic: 'l2', linkSecure: 's2', authToken: 't2', lastUpdate: new Date(), createdAt: new Date() },
        { tripId: 'trip-3', status: 'cancelled' as TripStatus, parcelId: 'p3', linkPublic: 'l3', linkSecure: 's3', authToken: 't3', lastUpdate: new Date(), createdAt: new Date() },
      ];

      jest.spyOn(TripService, 'getAllTrips').mockResolvedValue(mockTrips);

      const result = await TripService.getArchivedTrips();

      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('delivered');
      expect(result[1].status).toBe('cancelled');
    });
  });
});