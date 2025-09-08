import { Trip, TripStatus, CreateTripRequest, CreateTripResponse } from '../../types';

export interface ITripRepository {
  // Basic CRUD operations
  create(request: CreateTripRequest): Promise<CreateTripResponse>;
  getById(tripId: string): Promise<Trip | null>;
  update(trip: Trip): Promise<void>;
  delete(tripId: string): Promise<void>;
  
  // Query operations
  getAll(): Promise<Trip[]>;
  getByStatus(status: TripStatus): Promise<Trip[]>;
  getOngoingTrips(): Promise<Trip[]>;
  getCompletedTrips(): Promise<Trip[]>;
  getArchivedTrips(): Promise<Trip[]>;
  
  // Bulk operations
  updateMultiple(trips: Trip[]): Promise<void>;
  deleteMultiple(tripIds: string[]): Promise<void>;
  
  // Search operations
  search(query: string): Promise<Trip[]>;
  findByParcelId(parcelId: string): Promise<Trip | null>;
  
  // Status operations
  updateStatus(tripId: string, status: TripStatus): Promise<void>;
  markAsDelivered(tripId: string): Promise<void>;
  markAsCancelled(tripId: string): Promise<void>;
  
  // Cleanup operations
  cleanup(): Promise<void>;
  archiveOldTrips(olderThanDays: number): Promise<number>;
}