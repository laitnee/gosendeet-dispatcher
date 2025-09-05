import AppStateService from '../AppStateService';
import LocationService from '../LocationService';
import OfflineQueueService from '../OfflineQueueService';
import TripService from '../TripService';

jest.mock('../LocationService');
jest.mock('../OfflineQueueService');
jest.mock('../TripService');

describe('AppStateService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize app state and resume location tracking if needed', async () => {
      const mockActiveTrips = [
        { tripId: 'trip-1', status: 'in_transit' as const, parcelId: 'p1', linkPublic: 'l1', linkSecure: 's1', authToken: 't1', lastUpdate: new Date(), createdAt: new Date() },
        { tripId: 'trip-2', status: 'pending' as const, parcelId: 'p2', linkPublic: 'l2', linkSecure: 's2', authToken: 't2', lastUpdate: new Date(), createdAt: new Date() },
      ];

      (TripService.getOngoingTrips as jest.Mock).mockResolvedValue(mockActiveTrips);
      (LocationService.hasPermissions as jest.Mock).mockResolvedValue(true);
      (LocationService.startLocationTracking as jest.Mock).mockResolvedValue(undefined);
      (OfflineQueueService.processOfflineQueue as jest.Mock).mockResolvedValue(undefined);

      await AppStateService.initialize();

      expect(LocationService.startLocationTracking).toHaveBeenCalled();
      expect(OfflineQueueService.processOfflineQueue).toHaveBeenCalled();
    });

    it('should not start location tracking if no active trips', async () => {
      (TripService.getOngoingTrips as jest.Mock).mockResolvedValue([]);
      (LocationService.hasPermissions as jest.Mock).mockResolvedValue(true);

      await AppStateService.initialize();

      expect(LocationService.startLocationTracking).not.toHaveBeenCalled();
    });

    it('should request permissions if not granted', async () => {
      const mockActiveTrips = [
        { tripId: 'trip-1', status: 'in_transit' as const, parcelId: 'p1', linkPublic: 'l1', linkSecure: 's1', authToken: 't1', lastUpdate: new Date(), createdAt: new Date() },
      ];

      (TripService.getOngoingTrips as jest.Mock).mockResolvedValue(mockActiveTrips);
      (LocationService.hasPermissions as jest.Mock).mockResolvedValue(false);
      (LocationService.requestPermissions as jest.Mock).mockResolvedValue(true);
      (LocationService.startLocationTracking as jest.Mock).mockResolvedValue(undefined);

      await AppStateService.initialize();

      expect(LocationService.requestPermissions).toHaveBeenCalled();
      expect(LocationService.startLocationTracking).toHaveBeenCalled();
    });
  });

  describe('handleAppStateChange', () => {
    it('should process offline queue when app becomes active', async () => {
      (OfflineQueueService.processOfflineQueue as jest.Mock).mockResolvedValue(undefined);

      await AppStateService.handleAppStateChange('active');

      expect(OfflineQueueService.processOfflineQueue).toHaveBeenCalled();
    });

    it('should resume location tracking when app becomes active', async () => {
      (LocationService.resumeTrackingIfNeeded as jest.Mock).mockResolvedValue(undefined);

      await AppStateService.handleAppStateChange('active');

      expect(LocationService.resumeTrackingIfNeeded).toHaveBeenCalled();
    });

    it('should not process queue when app goes to background', async () => {
      await AppStateService.handleAppStateChange('background');

      expect(OfflineQueueService.processOfflineQueue).not.toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('should stop location tracking and clean up resources', async () => {
      (LocationService.stopLocationTracking as jest.Mock).mockResolvedValue(undefined);

      await AppStateService.cleanup();

      expect(LocationService.stopLocationTracking).toHaveBeenCalled();
    });
  });
});