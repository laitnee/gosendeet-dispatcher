import { CreateTripRequest, CreateTripResponse, LocationUpdate, TripStatus } from '../../types';

export interface IApiService {
  createTrip(request: CreateTripRequest): Promise<CreateTripResponse>;
  updateTripStatus(tripId: string, authToken: string, status: TripStatus): Promise<void>;
  sendMessage(tripId: string, authToken: string, message: string): Promise<void>;
  sendLocation(tripId: string, authToken: string, location: LocationUpdate): Promise<void>;
  endTrip(tripId: string, authToken: string): Promise<void>;
  getTripDetails(tripId: string, authToken: string): Promise<any>;
  getTrips(state: 'ongoing' | 'archived'): Promise<any[]>;
}