export interface Trip {
  tripId: string;
  parcelId: string;
  destination?: string;
  status: TripStatus;
  linkPublic: string;
  linkSecure: string;
  authToken: string;
  lastUpdate: Date;
  lastLocation?: LocationUpdate;
  createdAt: Date;
}

export type TripStatus = 'pending' | 'in_transit' | 'delivered' | 'cancelled';

export interface LocationUpdate {
  lat: number;
  lng: number;
  accuracy: number;
  speed?: number;
  heading?: number;
  ts: Date;
}

export interface CreateTripRequest {
  parcelId: string;
  destination?: string;
}

export interface CreateTripResponse {
  tripId: string;
  linkPublic: string;
  linkSecure: string;
  authToken: string;
}

export interface OfflineLocationUpdate extends LocationUpdate {
  tripId: string;
  retryCount: number;
  lastAttempt?: Date;
}

export type RootStackParamList = {
  MainTabs: undefined;
  TripDetail: { tripId: string };
};

export type MainTabParamList = {
  Trips: undefined;
  Map: undefined;
  Archive: undefined;
  Demo: undefined;
};