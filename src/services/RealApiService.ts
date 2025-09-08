import { API_BASE_URL } from '../config';
import { CreateTripRequest, CreateTripResponse, LocationUpdate, TripStatus } from '../types';
import { IApiService } from './interfaces/IApiService';

export class RealApiService implements IApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  async createTrip(request: CreateTripRequest): Promise<CreateTripResponse> {
    try {
      return await this.request<CreateTripResponse>('/api/trips/start', {
        method: 'POST',
        body: JSON.stringify(request),
      });
    } catch (error) {
      console.error('Failed to create trip:', error);
      throw new Error('Failed to create trip');
    }
  }

  async updateTripStatus(
    tripId: string,
    authToken: string,
    status: TripStatus
  ): Promise<void> {
    try {
      await this.request(`/api/trips/${tripId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
    } catch (error) {
      console.error('Failed to update trip status:', error);
      throw new Error('Failed to update trip status');
    }
  }

  async sendMessage(
    tripId: string,
    authToken: string,
    message: string
  ): Promise<void> {
    try {
      await this.request(`/api/trips/${tripId}/message`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ message }),
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      throw new Error('Failed to send message');
    }
  }

  async sendLocation(
    tripId: string,
    authToken: string,
    location: LocationUpdate
  ): Promise<void> {
    try {
      await this.request(`/api/trips/${tripId}/location`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          lat: location.lat,
          lng: location.lng,
          accuracy: location.accuracy,
          speed: location.speed,
          heading: location.heading,
          timestamp: location.ts.toISOString(),
        }),
      });
    } catch (error) {
      console.error('Failed to send location:', error);
      throw new Error('Failed to send location');
    }
  }

  async endTrip(tripId: string, authToken: string): Promise<void> {
    try {
      await this.request(`/api/trips/${tripId}/end`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
    } catch (error) {
      console.error('Failed to end trip:', error);
      throw new Error('Failed to end trip');
    }
  }

  async getTripDetails(tripId: string, authToken: string): Promise<any> {
    try {
      return await this.request(`/api/trips/${tripId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
    } catch (error) {
      console.error('Failed to get trip details:', error);
      throw new Error('Failed to get trip details');
    }
  }

  async getTrips(state: 'ongoing' | 'archived'): Promise<any[]> {
    try {
      return await this.request(`/api/trips?state=${state}`, {
        method: 'GET',
      });
    } catch (error) {
      console.error('Failed to get trips:', error);
      throw new Error('Failed to get trips');
    }
  }
}