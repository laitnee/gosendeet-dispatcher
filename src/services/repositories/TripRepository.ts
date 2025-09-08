import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Trip, TripStatus, CreateTripRequest, CreateTripResponse } from '../../types';
import { ITripRepository } from './ITripRepository';
import { Logger } from '../../utils';
import { STORAGE_KEYS, STORAGE_CONFIG } from '../../constants';

// Generate UUID v4 using Expo Crypto
const generateUUID = (): string => {
  return Crypto.randomUUID();
};

export class TripRepository implements ITripRepository {
  private static readonly TRIPS_LIST_KEY = STORAGE_KEYS.TRIPS_LIST;
  
  private getTripKey(tripId: string): string {
    return `trip_${tripId}`;
  }

  private async getTripsList(): Promise<string[]> {
    try {
      const listData = await SecureStore.getItemAsync(TripRepository.TRIPS_LIST_KEY);
      return listData ? JSON.parse(listData) : [];
    } catch (error) {
      Logger.error('Failed to get trips list', error as Error);
      return [];
    }
  }

  private async saveTripsList(tripIds: string[]): Promise<void> {
    try {
      await SecureStore.setItemAsync(TripRepository.TRIPS_LIST_KEY, JSON.stringify(tripIds));
    } catch (error) {
      Logger.error('Failed to save trips list', error as Error);
      throw error;
    }
  }

  private async addTripToList(tripId: string): Promise<void> {
    const tripsList = await this.getTripsList();
    if (!tripsList.includes(tripId)) {
      tripsList.push(tripId);
      await this.saveTripsList(tripsList);
    }
  }

  private async removeTripFromList(tripId: string): Promise<void> {
    const tripsList = await this.getTripsList();
    const updatedList = tripsList.filter(id => id !== tripId);
    await this.saveTripsList(updatedList);
  }

  private serializeTrip(trip: Trip): string {
    const tripData = {
      ...trip,
      lastUpdate: trip.lastUpdate.toISOString(),
      createdAt: trip.createdAt.toISOString(),
      lastLocation: trip.lastLocation ? {
        ...trip.lastLocation,
        ts: trip.lastLocation.ts.toISOString(),
      } : undefined,
    };
    return JSON.stringify(tripData);
  }

  private deserializeTrip(tripData: string): Trip {
    const parsed = JSON.parse(tripData);
    return {
      ...parsed,
      lastUpdate: new Date(parsed.lastUpdate),
      createdAt: new Date(parsed.createdAt),
      lastLocation: parsed.lastLocation ? {
        ...parsed.lastLocation,
        ts: new Date(parsed.lastLocation.ts),
      } : undefined,
    };
  }

  async create(request: CreateTripRequest): Promise<CreateTripResponse> {
    try {
      Logger.info('Creating new trip', { parcelId: request.parcelId });
      
      const tripId = generateUUID();
      const authToken = generateUUID();
      const linkPublic = `https://track.gosendeet.com/public/${tripId}`;
      const linkSecure = `https://track.gosendeet.com/secure/${tripId}?token=${authToken}`;

      const trip: Trip = {
        tripId,
        parcelId: request.parcelId,
        destination: request.destination,
        status: 'pending',
        linkPublic,
        linkSecure,
        authToken,
        lastUpdate: new Date(),
        createdAt: new Date(),
      };

      await SecureStore.setItemAsync(this.getTripKey(tripId), this.serializeTrip(trip));
      await this.addTripToList(tripId);

      Logger.info('Trip created successfully', { tripId, parcelId: request.parcelId });
      
      return {
        tripId,
        linkPublic,
        linkSecure,
        authToken,
      };
    } catch (error) {
      Logger.error('Failed to create trip', error as Error, { parcelId: request.parcelId });
      throw error;
    }
  }

  async getById(tripId: string): Promise<Trip | null> {
    try {
      const tripData = await SecureStore.getItemAsync(this.getTripKey(tripId));
      if (!tripData) {
        Logger.debug('Trip not found', { tripId });
        return null;
      }

      const trip = this.deserializeTrip(tripData);
      Logger.debug('Trip retrieved', { tripId, status: trip.status });
      return trip;
    } catch (error) {
      Logger.error('Failed to get trip', error as Error, { tripId });
      return null;
    }
  }

  async update(trip: Trip): Promise<void> {
    try {
      Logger.info('Updating trip', { tripId: trip.tripId, status: trip.status });
      
      trip.lastUpdate = new Date();
      await SecureStore.setItemAsync(this.getTripKey(trip.tripId), this.serializeTrip(trip));
      
      Logger.info('Trip updated successfully', { tripId: trip.tripId });
    } catch (error) {
      Logger.error('Failed to update trip', error as Error, { tripId: trip.tripId });
      throw error;
    }
  }

  async delete(tripId: string): Promise<void> {
    try {
      Logger.info('Deleting trip', { tripId });
      
      await SecureStore.deleteItemAsync(this.getTripKey(tripId));
      await this.removeTripFromList(tripId);
      
      Logger.info('Trip deleted successfully', { tripId });
    } catch (error) {
      Logger.error('Failed to delete trip', error as Error, { tripId });
      throw error;
    }
  }

  async getAll(): Promise<Trip[]> {
    try {
      const tripIds = await this.getTripsList();
      const trips: Trip[] = [];

      for (const tripId of tripIds) {
        const trip = await this.getById(tripId);
        if (trip) {
          trips.push(trip);
        }
      }

      Logger.debug('Retrieved all trips', { count: trips.length });
      return trips.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      Logger.error('Failed to get all trips', error as Error);
      return [];
    }
  }

  async getByStatus(status: TripStatus): Promise<Trip[]> {
    try {
      const allTrips = await this.getAll();
      const filteredTrips = allTrips.filter(trip => trip.status === status);
      
      Logger.debug('Retrieved trips by status', { status, count: filteredTrips.length });
      return filteredTrips;
    } catch (error) {
      Logger.error('Failed to get trips by status', error as Error, { status });
      return [];
    }
  }

  async getOngoingTrips(): Promise<Trip[]> {
    try {
      const allTrips = await this.getAll();
      const ongoingTrips = allTrips.filter(trip => 
        trip.status === 'pending' || trip.status === 'in_transit'
      );
      
      Logger.debug('Retrieved ongoing trips', { count: ongoingTrips.length });
      return ongoingTrips;
    } catch (error) {
      Logger.error('Failed to get ongoing trips', error as Error);
      return [];
    }
  }

  async getCompletedTrips(): Promise<Trip[]> {
    try {
      const allTrips = await this.getAll();
      const completedTrips = allTrips.filter(trip => 
        trip.status === 'delivered' || trip.status === 'cancelled'
      );
      
      Logger.debug('Retrieved completed trips', { count: completedTrips.length });
      return completedTrips;
    } catch (error) {
      Logger.error('Failed to get completed trips', error as Error);
      return [];
    }
  }

  async updateMultiple(trips: Trip[]): Promise<void> {
    try {
      Logger.info('Updating multiple trips', { count: trips.length });
      
      for (const trip of trips) {
        await this.update(trip);
      }
      
      Logger.info('Multiple trips updated successfully', { count: trips.length });
    } catch (error) {
      Logger.error('Failed to update multiple trips', error as Error);
      throw error;
    }
  }

  async deleteMultiple(tripIds: string[]): Promise<void> {
    try {
      Logger.info('Deleting multiple trips', { count: tripIds.length });
      
      for (const tripId of tripIds) {
        await this.delete(tripId);
      }
      
      Logger.info('Multiple trips deleted successfully', { count: tripIds.length });
    } catch (error) {
      Logger.error('Failed to delete multiple trips', error as Error);
      throw error;
    }
  }

  async search(query: string): Promise<Trip[]> {
    try {
      const allTrips = await this.getAll();
      const searchQuery = query.toLowerCase();
      
      const matchedTrips = allTrips.filter(trip => 
        trip.parcelId.toLowerCase().includes(searchQuery) ||
        trip.destination?.toLowerCase().includes(searchQuery) ||
        trip.status.toLowerCase().includes(searchQuery)
      );
      
      Logger.debug('Search completed', { query, results: matchedTrips.length });
      return matchedTrips;
    } catch (error) {
      Logger.error('Failed to search trips', error as Error, { query });
      return [];
    }
  }

  async findByParcelId(parcelId: string): Promise<Trip | null> {
    try {
      const allTrips = await this.getAll();
      const trip = allTrips.find(trip => trip.parcelId === parcelId);
      
      Logger.debug('Find by parcel ID', { parcelId, found: !!trip });
      return trip || null;
    } catch (error) {
      Logger.error('Failed to find trip by parcel ID', error as Error, { parcelId });
      return null;
    }
  }

  async updateStatus(tripId: string, status: TripStatus): Promise<void> {
    try {
      const trip = await this.getById(tripId);
      if (!trip) {
        throw new Error(`Trip not found: ${tripId}`);
      }

      trip.status = status;
      await this.update(trip);
      
      Logger.info('Trip status updated', { tripId, status });
    } catch (error) {
      Logger.error('Failed to update trip status', error as Error, { tripId, status });
      throw error;
    }
  }

  async markAsDelivered(tripId: string): Promise<void> {
    await this.updateStatus(tripId, 'delivered');
  }

  async markAsCancelled(tripId: string): Promise<void> {
    await this.updateStatus(tripId, 'cancelled');
  }

  async cleanup(): Promise<void> {
    try {
      Logger.info('Starting trip repository cleanup');
      
      const tripIds = await this.getTripsList();
      const validTripIds: string[] = [];

      for (const tripId of tripIds) {
        const trip = await this.getById(tripId);
        if (trip) {
          validTripIds.push(tripId);
        }
      }

      if (validTripIds.length !== tripIds.length) {
        await this.saveTripsList(validTripIds);
        Logger.info('Cleanup completed', { 
          removed: tripIds.length - validTripIds.length,
          remaining: validTripIds.length,
        });
      }
    } catch (error) {
      Logger.error('Failed to cleanup trip repository', error as Error);
      throw error;
    }
  }

  async getArchivedTrips(): Promise<Trip[]> {
    try {
      // For now, return empty array since we don't have a separate archive storage
      // In the future, this could be implemented with a separate storage mechanism
      Logger.debug('Retrieved archived trips', { count: 0 });
      return [];
    } catch (error) {
      Logger.error('Failed to get archived trips', error as Error);
      return [];
    }
  }

  async archiveOldTrips(olderThanDays: number): Promise<number> {
    try {
      Logger.info('Archiving old trips', { olderThanDays });
      
      const allTrips = await this.getAll();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

      const oldTrips = allTrips.filter(trip => 
        trip.createdAt < cutoffDate && 
        (trip.status === 'delivered' || trip.status === 'cancelled')
      );

      for (const trip of oldTrips) {
        await this.delete(trip.tripId);
      }

      Logger.info('Old trips archived', { count: oldTrips.length });
      return oldTrips.length;
    } catch (error) {
      Logger.error('Failed to archive old trips', error as Error);
      throw error;
    }
  }
}