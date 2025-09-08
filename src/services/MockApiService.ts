import { CreateTripRequest, CreateTripResponse, LocationUpdate, TripStatus } from '../types';
import MockParcelTrackingService from './MockParcelTrackingService';
import { IApiService } from './interfaces/IApiService';

export class MockApiService implements IApiService {
  async createTrip(request: CreateTripRequest): Promise<CreateTripResponse> {
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
    
    try {
      const { parcel, masterUrl } = MockParcelTrackingService.createDemoParcel(
        `Customer for ${request.parcelId}`,
        request.destination || 'Unknown Destination'
      );

      const response: CreateTripResponse = {
        tripId: `TRIP_${Date.now()}`,
        linkPublic: masterUrl,
        linkSecure: masterUrl,
        authToken: parcel.fingerprint,
      };

      return response;
    } catch (error) {
      console.error('Mock API: Failed to create trip:', error);
      throw new Error('Mock API: Failed to create trip');
    }
  }

  async updateTripStatus(
    tripId: string,
    _authToken: string,
    status: TripStatus
  ): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));
    
    console.log(`Mock API: Updating trip ${tripId} status to ${status}`);
    
    if (Math.random() < 0.1) {
      throw new Error('Mock API: Random network error for testing');
    }
  }

  async sendMessage(
    tripId: string,
    _authToken: string,
    text: string
  ): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));
    
    console.log(`Mock API: Sending message for trip ${tripId}: ${text}`);
    
    if (Math.random() < 0.05) {
      throw new Error('Mock API: Message delivery failed');
    }
  }

  async sendLocation(
    tripId: string,
    _authToken: string,
    location: LocationUpdate
  ): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
    
    console.log(`Mock API: Location update for trip ${tripId}:`, {
      lat: location.lat,
      lng: location.lng,
      accuracy: location.accuracy,
      timestamp: location.ts.toISOString()
    });
    
    if (Math.random() < 0.02) {
      throw new Error('Mock API: Location upload failed');
    }
  }

  async endTrip(tripId: string, _authToken: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 400 + Math.random() * 600));
    
    console.log(`Mock API: Ending trip ${tripId}`);
    
    if (Math.random() < 0.05) {
      throw new Error('Mock API: Failed to end trip - server error');
    }
  }

  async getTripDetails(tripId: string, _authToken: string): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));
    
    const mockTripDetails = {
      tripId,
      status: 'in_transit' as TripStatus,
      createdAt: new Date().toISOString(),
      lastUpdate: new Date().toISOString(),
      messages: [
        {
          id: '1',
          text: 'Trip started successfully',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          type: 'system'
        },
        {
          id: '2', 
          text: 'Package picked up from origin',
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          type: 'update'
        }
      ],
      locationHistory: [
        {
          lat: 40.7128,
          lng: -74.0060,
          accuracy: 5,
          timestamp: new Date(Date.now() - 1800000).toISOString()
        },
        {
          lat: 40.7580,
          lng: -73.9855,
          accuracy: 8,
          timestamp: new Date().toISOString()
        }
      ]
    };

    return mockTripDetails;
  }

  async getTrips(state: 'ongoing' | 'archived'): Promise<any[]> {
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
    
    const mockTrips = [];
    const count = state === 'ongoing' ? 2 : 5;
    
    for (let i = 0; i < count; i++) {
      mockTrips.push({
        tripId: `MOCK_${state.toUpperCase()}_${i + 1}`,
        parcelId: `PKG${1000 + i}`,
        status: state === 'ongoing' ? 
          (i % 2 === 0 ? 'in_transit' : 'pending') : 
          (i % 2 === 0 ? 'delivered' : 'cancelled'),
        destination: `Mock Destination ${i + 1}`,
        createdAt: new Date(Date.now() - (i * 86400000)).toISOString(),
        lastUpdate: new Date(Date.now() - (i * 3600000)).toISOString()
      });
    }

    return mockTrips;
  }

  static async simulateNetworkError(): Promise<never> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    throw new Error('Mock API: Simulated network timeout');
  }

  static getMockTrackingUrl(parcelId: string): string {
    try {
      return MockParcelTrackingService.generateMasterTrackingUrl(parcelId);
    } catch {
      const mockParcel = MockParcelTrackingService.getAllMockParcels()[0];
      return MockParcelTrackingService.generateMasterTrackingUrl(mockParcel.parcelId);
    }
  }
}

export default MockApiService;