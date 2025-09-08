export interface Trip {
  tripId: string;
  parcelId: string;
  destination?: string | undefined;
  status: TripStatus;
  linkPublic: string;
  linkSecure: string;
  authToken: string;
  lastUpdate: Date;
  lastLocation?: LocationUpdate | undefined;
  createdAt: Date;
}

export type TripStatus = 'pending' | 'in_transit' | 'delivered' | 'cancelled';

export interface LocationUpdate {
  lat: number;
  lng: number;
  accuracy: number;
  speed?: number | undefined;
  heading?: number | undefined;
  ts: Date;
}

export interface CreateTripRequest {
  parcelId: string;
  destination?: string | undefined;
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
  lastAttempt?: Date | undefined;
}

export type RootStackParamList = {
  MainTabs: undefined;
  TripDetail: { tripId: string };
};

export type MainTabParamList = {
  Trips: undefined;
  Map: undefined;
  Archive: undefined;
};