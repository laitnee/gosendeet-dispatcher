import * as SecureStore from 'expo-secure-store';
import { Trip, TripStatus } from '../types';

class TripService {
  private static TRIPS_LIST_KEY = 'trips_list';
  
  private static getTripKey(tripId: string): string {
    return `trip_${tripId}`;
  }

  static async saveTrip(trip: Trip): Promise<void> {
    try {
      const tripData = {
        ...trip,
        lastUpdate: trip.lastUpdate.toISOString(),
        createdAt: trip.createdAt.toISOString(),
        lastLocation: trip.lastLocation ? {
          ...trip.lastLocation,
          ts: trip.lastLocation.ts.toISOString()
        } : undefined,
      };

      await SecureStore.setItemAsync(this.getTripKey(trip.tripId), JSON.stringify(tripData));
      await this.addTripToList(trip.tripId);
    } catch (error) {
      console.error('Error saving trip:', error);
      throw error;
    }
  }

  static async getTrip(tripId: string): Promise<Trip | null> {
    try {
      const tripData = await SecureStore.getItemAsync(this.getTripKey(tripId));
      if (!tripData) return null;

      const parsed = JSON.parse(tripData);
      return {
        ...parsed,
        lastUpdate: new Date(parsed.lastUpdate),
        createdAt: new Date(parsed.createdAt),
        lastLocation: parsed.lastLocation ? {
          ...parsed.lastLocation,
          ts: new Date(parsed.lastLocation.ts)
        } : undefined,
      };
    } catch (error) {
      console.error('Error getting trip:', error);
      return null;
    }
  }

  static async getAllTrips(): Promise<Trip[]> {
    try {
      const tripIds = await this.getTripsList();
      const trips = await Promise.all(
        tripIds.map(tripId => this.getTrip(tripId))
      );
      
      return trips.filter((trip): trip is Trip => trip !== null);
    } catch (error) {
      console.error('Error getting all trips:', error);
      return [];
    }
  }

  static async removeTrip(tripId: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(this.getTripKey(tripId));
      await this.removeTripFromList(tripId);
    } catch (error) {
      console.error('Error removing trip:', error);
      throw error;
    }
  }

  static async getOngoingTrips(): Promise<Trip[]> {
    const allTrips = await this.getAllTrips();
    return allTrips.filter(trip => 
      trip.status === 'pending' || trip.status === 'in_transit'
    );
  }

  static async getArchivedTrips(): Promise<Trip[]> {
    const allTrips = await this.getAllTrips();
    return allTrips.filter(trip => 
      trip.status === 'delivered' || trip.status === 'cancelled'
    );
  }

  static async updateTrip(tripId: string, updates: Partial<Trip>): Promise<void> {
    const trip = await this.getTrip(tripId);
    if (!trip) throw new Error(`Trip ${tripId} not found`);

    const updatedTrip = {
      ...trip,
      ...updates,
      lastUpdate: new Date(),
    };

    await this.saveTrip(updatedTrip);
  }

  private static async getTripsList(): Promise<string[]> {
    try {
      const listData = await SecureStore.getItemAsync(this.TRIPS_LIST_KEY);
      return listData ? JSON.parse(listData) : [];
    } catch (error) {
      console.error('Error getting trips list:', error);
      return [];
    }
  }

  private static async addTripToList(tripId: string): Promise<void> {
    const tripIds = await this.getTripsList();
    if (!tripIds.includes(tripId)) {
      tripIds.push(tripId);
      await SecureStore.setItemAsync(this.TRIPS_LIST_KEY, JSON.stringify(tripIds));
    }
  }

  private static async removeTripFromList(tripId: string): Promise<void> {
    const tripIds = await this.getTripsList();
    const filteredIds = tripIds.filter(id => id !== tripId);
    await SecureStore.setItemAsync(this.TRIPS_LIST_KEY, JSON.stringify(filteredIds));
  }

  static async createDemoTrips(): Promise<void> {
    const demoTrips: Trip[] = [
      {
        tripId: 'demo_001',
        parcelId: 'PCL-2024-001',
        status: 'pending',
        destination: '123 Main Street, San Francisco, CA 94102',
        authToken: 'demo_token_001',
        linkPublic: 'https://track.gosendeet.com/public/demo_001',
        linkSecure: 'https://track.gosendeet.com/secure/demo_001',
        createdAt: new Date(),
        lastUpdate: new Date(),
        lastLocation: {
          lat: 37.7749,
          lng: -122.4194,
          accuracy: 10,
          speed: 0,
          ts: new Date()
        }
      },
      {
        tripId: 'demo_002',
        parcelId: 'PCL-2024-002',
        status: 'in_transit',
        destination: '456 Oak Avenue, Oakland, CA 94607',
        authToken: 'demo_token_002',
        linkPublic: 'https://track.gosendeet.com/public/demo_002',
        linkSecure: 'https://track.gosendeet.com/secure/demo_002',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        lastUpdate: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
        lastLocation: {
          lat: 37.8044,
          lng: -122.2711,
          accuracy: 8,
          speed: 45,
          ts: new Date(Date.now() - 15 * 60 * 1000)
        }
      },
      {
        tripId: 'demo_003',
        parcelId: 'PCL-2024-003',
        status: 'pending',
        destination: '789 Pine Street, Berkeley, CA 94704',
        authToken: 'demo_token_003',
        linkPublic: 'https://track.gosendeet.com/public/demo_003',
        linkSecure: 'https://track.gosendeet.com/secure/demo_003',
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        lastUpdate: new Date(Date.now() - 1 * 60 * 60 * 1000),
        lastLocation: {
          lat: 37.8715,
          lng: -122.2730,
          accuracy: 12,
          speed: 0,
          ts: new Date(Date.now() - 1 * 60 * 60 * 1000)
        }
      },
      {
        tripId: 'demo_004',
        parcelId: 'PCL-2024-004',
        status: 'in_transit',
        destination: '321 Elm Drive, San Jose, CA 95112',
        authToken: 'demo_token_004',
        linkPublic: 'https://track.gosendeet.com/public/demo_004',
        linkSecure: 'https://track.gosendeet.com/secure/demo_004',
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
        lastUpdate: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
        lastLocation: {
          lat: 37.3382,
          lng: -121.8863,
          accuracy: 6,
          speed: 35,
          ts: new Date(Date.now() - 5 * 60 * 1000)
        }
      },
      {
        tripId: 'demo_005',
        parcelId: 'PCL-2024-005',
        status: 'pending',
        destination: '654 Market Street, San Francisco, CA 94104',
        authToken: 'demo_token_005',
        linkPublic: 'https://track.gosendeet.com/public/demo_005',
        linkSecure: 'https://track.gosendeet.com/secure/demo_005',
        createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        lastUpdate: new Date(Date.now() - 30 * 60 * 1000),
        lastLocation: {
          lat: 37.7849,
          lng: -122.4094,
          accuracy: 15,
          speed: 0,
          ts: new Date(Date.now() - 30 * 60 * 1000)
        }
      }
    ];

    // Save all demo trips
    for (const trip of demoTrips) {
      await this.saveTrip(trip);
    }
  }

  static async clearAllTrips(): Promise<void> {
    const tripIds = await this.getTripsList();
    for (const tripId of tripIds) {
      await SecureStore.deleteItemAsync(this.getTripKey(tripId));
    }
    await SecureStore.deleteItemAsync(this.TRIPS_LIST_KEY);
  }
}

export default TripService;