import { Trip, TripStatus, CreateTripRequest, CreateTripResponse } from '../types';
import { TripRepository } from './repositories/TripRepository';
import { Logger } from '../utils';
import { STORAGE_CONFIG } from '../constants';

/**
 * TripService - High-level service for managing trips
 * Uses Repository pattern for data persistence
 */
class TripServiceClass {
  private repository: TripRepository;

  constructor() {
    this.repository = new TripRepository();
  }

  // Trip Management
  async createTrip(request: CreateTripRequest): Promise<CreateTripResponse> {
    try {
      Logger.info('TripService: Creating trip', { parcelId: request.parcelId });
      
      // Validate request
      this.validateCreateTripRequest(request);
      
      // Check for existing trip with same parcel ID
      const existingTrip = await this.repository.findByParcelId(request.parcelId);
      if (existingTrip && (existingTrip.status === 'pending' || existingTrip.status === 'in_transit')) {
        throw new Error(`Active trip already exists for parcel ${request.parcelId}`);
      }

      const response = await this.repository.create(request);
      
      Logger.info('TripService: Trip created successfully', { tripId: response.tripId });
      return response;
    } catch (error) {
      Logger.error('TripService: Failed to create trip', error as Error, { parcelId: request.parcelId });
      throw error;
    }
  }

  async getTrip(tripId: string): Promise<Trip | null> {
    try {
      return await this.repository.getById(tripId);
    } catch (error) {
      Logger.error('TripService: Failed to get trip', error as Error, { tripId });
      throw error;
    }
  }

  async updateTrip(trip: Trip): Promise<void> {
    try {
      Logger.info('TripService: Updating trip', { tripId: trip.tripId, status: trip.status });
      
      // Validate trip
      this.validateTrip(trip);
      
      await this.repository.update(trip);
      
      Logger.info('TripService: Trip updated successfully', { tripId: trip.tripId });
    } catch (error) {
      Logger.error('TripService: Failed to update trip', error as Error, { tripId: trip.tripId });
      throw error;
    }
  }

  async deleteTrip(tripId: string): Promise<void> {
    try {
      Logger.info('TripService: Deleting trip', { tripId });
      
      await this.repository.delete(tripId);
      
      Logger.info('TripService: Trip deleted successfully', { tripId });
    } catch (error) {
      Logger.error('TripService: Failed to delete trip', error as Error, { tripId });
      throw error;
    }
  }

  // Trip Queries
  async getAllTrips(): Promise<Trip[]> {
    try {
      return await this.repository.getAll();
    } catch (error) {
      Logger.error('TripService: Failed to get all trips', error as Error);
      throw error;
    }
  }

  async getOngoingTrips(): Promise<Trip[]> {
    try {
      return await this.repository.getOngoingTrips();
    } catch (error) {
      Logger.error('TripService: Failed to get ongoing trips', error as Error);
      throw error;
    }
  }

  async getCompletedTrips(): Promise<Trip[]> {
    try {
      return await this.repository.getCompletedTrips();
    } catch (error) {
      Logger.error('TripService: Failed to get completed trips', error as Error);
      throw error;
    }
  }

  async getTripsByStatus(status: TripStatus): Promise<Trip[]> {
    try {
      return await this.repository.getByStatus(status);
    } catch (error) {
      Logger.error('TripService: Failed to get trips by status', error as Error, { status });
      throw error;
    }
  }

  async searchTrips(query: string): Promise<Trip[]> {
    try {
      if (!query || query.trim().length < 2) {
        return [];
      }

      return await this.repository.search(query.trim());
    } catch (error) {
      Logger.error('TripService: Failed to search trips', error as Error, { query });
      throw error;
    }
  }

  async findTripByParcelId(parcelId: string): Promise<Trip | null> {
    try {
      return await this.repository.findByParcelId(parcelId);
    } catch (error) {
      Logger.error('TripService: Failed to find trip by parcel ID', error as Error, { parcelId });
      throw error;
    }
  }

  // Trip Status Management
  async updateTripStatus(tripId: string, status: TripStatus): Promise<void> {
    try {
      Logger.info('TripService: Updating trip status', { tripId, status });
      
      // Validate status transition
      const trip = await this.repository.getById(tripId);
      if (!trip) {
        throw new Error(`Trip not found: ${tripId}`);
      }

      this.validateStatusTransition(trip.status, status);
      
      await this.repository.updateStatus(tripId, status);
      
      Logger.info('TripService: Trip status updated successfully', { tripId, status });
    } catch (error) {
      Logger.error('TripService: Failed to update trip status', error as Error, { tripId, status });
      throw error;
    }
  }

  async startTrip(tripId: string): Promise<void> {
    await this.updateTripStatus(tripId, 'in_transit');
  }

  async completeTrip(tripId: string): Promise<void> {
    await this.updateTripStatus(tripId, 'delivered');
  }

  async cancelTrip(tripId: string): Promise<void> {
    await this.updateTripStatus(tripId, 'cancelled');
  }

  // Maintenance Operations
  async cleanupTrips(): Promise<void> {
    try {
      Logger.info('TripService: Starting cleanup');
      
      await this.repository.cleanup();
      
      // Archive old completed trips
      const archivedCount = await this.repository.archiveOldTrips(STORAGE_CONFIG.MAX_TRIP_HISTORY_DAYS);
      
      Logger.info('TripService: Cleanup completed', { archivedTrips: archivedCount });
    } catch (error) {
      Logger.error('TripService: Failed to cleanup trips', error as Error);
      throw error;
    }
  }

  async getArchivedTrips(): Promise<Trip[]> {
    try {
      return await this.repository.getArchivedTrips();
    } catch (error) {
      Logger.error('TripService: Failed to get archived trips', error as Error);
      throw error;
    }
  }

  async createDemoTrips(): Promise<void> {
    try {
      Logger.info('TripService: Creating demo trips');
      
      const demoTrips = [
        { parcelId: 'demo_001', destination: 'Lagos Island', status: 'delivered' as TripStatus },
        { parcelId: 'demo_002', destination: 'Victoria Island', status: 'in_transit' as TripStatus },
        { parcelId: 'demo_003', destination: 'Ikeja', status: 'pending' as TripStatus },
        { parcelId: 'demo_004', destination: 'Surulere', status: 'delivered' as TripStatus },
        { parcelId: 'demo_005', destination: 'Lekki', status: 'in_transit' as TripStatus },
      ];

      for (const demoTrip of demoTrips) {
        try {
          // Check if demo trip already exists
          const existingTrip = await this.repository.findByParcelId(demoTrip.parcelId);
          if (existingTrip) {
            Logger.info('Demo trip already exists, skipping', { parcelId: demoTrip.parcelId });
            continue;
          }

          const createRequest: CreateTripRequest = {
            parcelId: demoTrip.parcelId,
            destination: demoTrip.destination,
          };

          const response = await this.repository.create(createRequest);
          
          // Update status if not pending
          if (demoTrip.status !== 'pending') {
            await this.repository.updateStatus(response.tripId, demoTrip.status);
          }
          
          Logger.info('Demo trip created', { tripId: response.tripId, parcelId: demoTrip.parcelId });
        } catch (error) {
          Logger.error('Failed to create demo trip', error as Error, { parcelId: demoTrip.parcelId });
        }
      }
      
      Logger.info('TripService: Demo trips creation completed');
    } catch (error) {
      Logger.error('TripService: Failed to create demo trips', error as Error);
      throw error;
    }
  }

  async clearAllTrips(): Promise<void> {
    try {
      Logger.info('TripService: Clearing all trips');
      
      const allTrips = await this.repository.getAll();
      const tripIds = allTrips.map(trip => trip.tripId);
      
      await this.repository.deleteMultiple(tripIds);
      
      Logger.info('TripService: All trips cleared successfully', { count: tripIds.length });
    } catch (error) {
      Logger.error('TripService: Failed to clear all trips', error as Error);
      throw error;
    }
  }

  async getStatistics(): Promise<{
    total: number;
    pending: number;
    inTransit: number;
    delivered: number;
    cancelled: number;
  }> {
    try {
      const [allTrips, pendingTrips, inTransitTrips, deliveredTrips, cancelledTrips] = await Promise.all([
        this.repository.getAll(),
        this.repository.getByStatus('pending'),
        this.repository.getByStatus('in_transit'),
        this.repository.getByStatus('delivered'),
        this.repository.getByStatus('cancelled'),
      ]);

      return {
        total: allTrips.length,
        pending: pendingTrips.length,
        inTransit: inTransitTrips.length,
        delivered: deliveredTrips.length,
        cancelled: cancelledTrips.length,
      };
    } catch (error) {
      Logger.error('TripService: Failed to get statistics', error as Error);
      throw error;
    }
  }

  // Validation Methods
  private validateCreateTripRequest(request: CreateTripRequest): void {
    if (!request.parcelId || request.parcelId.trim().length === 0) {
      throw new Error('Parcel ID is required');
    }

    if (request.parcelId.length < 3 || request.parcelId.length > 50) {
      throw new Error('Parcel ID must be between 3 and 50 characters');
    }

    if (!/^[a-zA-Z0-9-_]+$/.test(request.parcelId)) {
      throw new Error('Parcel ID contains invalid characters');
    }

    if (request.destination && request.destination.length > 200) {
      throw new Error('Destination must be less than 200 characters');
    }
  }

  private validateTrip(trip: Trip): void {
    if (!trip.tripId) {
      throw new Error('Trip ID is required');
    }

    if (!trip.parcelId) {
      throw new Error('Parcel ID is required');
    }

    if (!['pending', 'in_transit', 'delivered', 'cancelled'].includes(trip.status)) {
      throw new Error('Invalid trip status');
    }
  }

  private validateStatusTransition(currentStatus: TripStatus, newStatus: TripStatus): void {
    // Allow same-status updates (for refreshing or updating other fields)
    if (currentStatus === newStatus) {
      return;
    }

    const validTransitions: Record<TripStatus, TripStatus[]> = {
      pending: ['in_transit', 'cancelled'],
      in_transit: ['delivered', 'cancelled'],
      delivered: [], // Terminal state
      cancelled: [], // Terminal state
    };

    if (!validTransitions[currentStatus].includes(newStatus)) {
      throw new Error(`Invalid status transition from ${currentStatus} to ${newStatus}`);
    }
  }
}

// Export singleton instance (backward compatibility)
const TripService = new TripServiceClass();
export default TripService;

// Export class for testing
export { TripServiceClass };