import { CreateTripRequest, CreateTripResponse, LocationUpdate, TripStatus } from '../types';
import ApiServiceFactory from './ApiServiceFactory';

// Legacy wrapper for backward compatibility
class ApiService {
  static async createTrip(request: CreateTripRequest): Promise<CreateTripResponse> {
    const service = ApiServiceFactory.getInstance();
    return service.createTrip(request);
  }

  static async updateTripStatus(
    tripId: string,
    authToken: string,
    status: TripStatus
  ): Promise<void> {
    const service = ApiServiceFactory.getInstance();
    return service.updateTripStatus(tripId, authToken, status);
  }

  static async sendMessage(
    tripId: string,
    authToken: string,
    text: string
  ): Promise<void> {
    const service = ApiServiceFactory.getInstance();
    return service.sendMessage(tripId, authToken, text);
  }

  static async sendLocation(
    tripId: string,
    authToken: string,
    location: LocationUpdate
  ): Promise<void> {
    const service = ApiServiceFactory.getInstance();
    return service.sendLocation(tripId, authToken, location);
  }

  static async endTrip(tripId: string, authToken: string): Promise<void> {
    const service = ApiServiceFactory.getInstance();
    return service.endTrip(tripId, authToken);
  }

  static async getTripDetails(tripId: string, authToken: string): Promise<any> {
    const service = ApiServiceFactory.getInstance();
    return service.getTripDetails(tripId, authToken);
  }

  static async getTrips(state: 'ongoing' | 'archived'): Promise<any[]> {
    const service = ApiServiceFactory.getInstance();
    return service.getTrips(state);
  }
}

export default ApiService;