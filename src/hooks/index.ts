export { 
  useTrips, 
  useOngoingTrips, 
  useCompletedTrips, 
  useTripsByStatus 
} from './useTrips';

export { 
  useLocation, 
  useLocationWatcher 
} from './useLocation';

export type { 
  UseTripsResult, 
  UseTripsState, 
  UseTripsActions 
} from './useTrips';

export type { 
  UseLocationResult, 
  UseLocationState, 
  UseLocationActions, 
  UseLocationOptions, 
  LocationCoordinate 
} from './useLocation';