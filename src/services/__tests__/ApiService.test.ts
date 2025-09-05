import ApiService from '../ApiService';
import { CreateTripRequest, CreateTripResponse, LocationUpdate, TripStatus } from '../../types';

global.fetch = jest.fn();

describe('ApiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createTrip', () => {
    it('should create a new trip', async () => {
      const mockRequest: CreateTripRequest = {
        parcelId: 'parcel-123',
        destination: 'Test Destination',
      };

      const mockResponse: CreateTripResponse = {
        tripId: 'trip-123',
        linkPublic: 'https://public.link',
        linkSecure: 'https://secure.link',
        authToken: 'test-token',
      };

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await ApiService.createTrip(mockRequest);

      expect(fetch).toHaveBeenCalledWith('http://localhost:3000/api/trips/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mockRequest),
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error on failed request', async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 400,
      });

      await expect(ApiService.createTrip({ parcelId: 'test' })).rejects.toThrow('Failed to create trip');
    });
  });

  describe('updateTripStatus', () => {
    it('should update trip status', async () => {
      const authToken = 'test-token';
      const tripId = 'trip-123';
      const status: TripStatus = 'in_transit';

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await ApiService.updateTripStatus(tripId, authToken, status);

      expect(fetch).toHaveBeenCalledWith(`http://localhost:3000/api/trips/${tripId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
    });
  });

  describe('sendMessage', () => {
    it('should send message for trip', async () => {
      const authToken = 'test-token';
      const tripId = 'trip-123';
      const message = 'Test message';

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await ApiService.sendMessage(tripId, authToken, message);

      expect(fetch).toHaveBeenCalledWith(`http://localhost:3000/api/trips/${tripId}/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ text: message }),
      });
    });
  });

  describe('sendLocation', () => {
    it('should send location update', async () => {
      const authToken = 'test-token';
      const tripId = 'trip-123';
      const location: LocationUpdate = {
        lat: 123.456,
        lng: 789.012,
        accuracy: 10,
        speed: 5,
        heading: 90,
        ts: new Date('2023-01-01T00:00:00Z'),
      };

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await ApiService.sendLocation(tripId, authToken, location);

      expect(fetch).toHaveBeenCalledWith(`http://localhost:3000/api/trips/${tripId}/locate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          lat: location.lat,
          lng: location.lng,
          accuracy: location.accuracy,
          speed: location.speed,
          heading: location.heading,
          ts: location.ts.toISOString(),
        }),
      });
    });
  });

  describe('endTrip', () => {
    it('should end trip', async () => {
      const authToken = 'test-token';
      const tripId = 'trip-123';

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      await ApiService.endTrip(tripId, authToken);

      expect(fetch).toHaveBeenCalledWith(`http://localhost:3000/api/trips/${tripId}/end`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
    });
  });

  describe('getTripDetails', () => {
    it('should get trip details', async () => {
      const authToken = 'test-token';
      const tripId = 'trip-123';
      const mockTripDetails = {
        tripId: 'trip-123',
        parcelId: 'parcel-123',
        status: 'in_transit',
        destination: 'Test Destination',
        lastLocation: {
          lat: 123.456,
          lng: 789.012,
          accuracy: 10,
          ts: '2023-01-01T00:00:00Z',
        },
      };

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockTripDetails),
      });

      const result = await ApiService.getTripDetails(tripId, authToken);

      expect(fetch).toHaveBeenCalledWith(`http://localhost:3000/api/trips/${tripId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
      expect(result).toEqual(mockTripDetails);
    });
  });

  describe('getTrips', () => {
    it('should get ongoing trips', async () => {
      const mockTrips = [
        { tripId: 'trip-1', status: 'pending' },
        { tripId: 'trip-2', status: 'in_transit' },
      ];

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockTrips),
      });

      const result = await ApiService.getTrips('ongoing');

      expect(fetch).toHaveBeenCalledWith('http://localhost:3000/api/trips?state=ongoing', {
        method: 'GET',
      });
      expect(result).toEqual(mockTrips);
    });

    it('should get archived trips', async () => {
      const mockTrips = [
        { tripId: 'trip-1', status: 'delivered' },
        { tripId: 'trip-2', status: 'cancelled' },
      ];

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockTrips),
      });

      const result = await ApiService.getTrips('archived');

      expect(result).toEqual(mockTrips);
    });
  });
});