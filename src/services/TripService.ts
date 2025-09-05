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
}

export default TripService;