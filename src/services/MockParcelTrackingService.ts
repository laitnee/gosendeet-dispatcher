interface ParcelTrackingData {
  parcelId: string;
  trackingNumber: string;
  status: 'pending' | 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'exception';
  currentLocation: {
    lat: number;
    lng: number;
    address: string;
    timestamp: Date;
  };
  estimatedDelivery: Date;
  events: TrackingEvent[];
  fingerprint: string;
  carrier: string;
  recipient: {
    name: string;
    address: string;
  };
}

interface TrackingEvent {
  timestamp: Date;
  location: string;
  status: string;
  description: string;
}

interface MasterTrackingUrl {
  url: string;
  fingerprint: string;
  parcelId: string;
  expiresAt: Date;
}

class MockParcelTrackingService {
  private static mockParcels: Map<string, ParcelTrackingData> = new Map();
  private static masterUrls: Map<string, MasterTrackingUrl> = new Map();
  private static initialized = false;

  static initialize() {
    if (this.initialized) {
      console.log('MockParcelTrackingService already initialized');
      return;
    }
    console.log('Initializing MockParcelTrackingService...');
    this.seedMockData();
    this.initialized = true;
    console.log(`MockParcelTrackingService initialized with ${this.mockParcels.size} parcels`);
  }

  private static generateFingerprint(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private static seedMockData() {
    const mockParcels = [
      {
        parcelId: 'PKG001',
        trackingNumber: 'TRK123456789',
        status: 'in_transit' as const,
        currentLocation: {
          lat: 40.7128,
          lng: -74.0060,
          address: 'New York Distribution Center, NY',
          timestamp: new Date('2025-01-05T10:30:00Z')
        },
        estimatedDelivery: new Date('2025-01-06T16:00:00Z'),
        carrier: 'GoSendeet Express',
        recipient: {
          name: 'John Doe',
          address: '123 Main St, New York, NY 10001'
        },
        events: [
          {
            timestamp: new Date('2025-01-04T08:00:00Z'),
            location: 'Origin Facility, CA',
            status: 'picked_up',
            description: 'Package picked up by courier'
          },
          {
            timestamp: new Date('2025-01-04T18:30:00Z'),
            location: 'Los Angeles Hub, CA',
            status: 'in_transit',
            description: 'Package departed facility'
          },
          {
            timestamp: new Date('2025-01-05T10:30:00Z'),
            location: 'New York Distribution Center, NY',
            status: 'in_transit',
            description: 'Package arrived at distribution center'
          }
        ]
      },
      {
        parcelId: 'PKG002',
        trackingNumber: 'TRK987654321',
        status: 'out_for_delivery' as const,
        currentLocation: {
          lat: 34.0522,
          lng: -118.2437,
          address: 'Local Delivery Hub, Los Angeles, CA',
          timestamp: new Date('2025-01-05T07:00:00Z')
        },
        estimatedDelivery: new Date('2025-01-05T18:00:00Z'),
        carrier: 'GoSendeet Local',
        recipient: {
          name: 'Jane Smith',
          address: '456 Oak Ave, Los Angeles, CA 90210'
        },
        events: [
          {
            timestamp: new Date('2025-01-03T14:00:00Z'),
            location: 'Warehouse, TX',
            status: 'picked_up',
            description: 'Package processed at origin'
          },
          {
            timestamp: new Date('2025-01-04T22:15:00Z'),
            location: 'Los Angeles Hub, CA',
            status: 'in_transit',
            description: 'Package arrived at regional hub'
          },
          {
            timestamp: new Date('2025-01-05T07:00:00Z'),
            location: 'Local Delivery Hub, Los Angeles, CA',
            status: 'out_for_delivery',
            description: 'Package out for delivery'
          }
        ]
      },
      {
        parcelId: 'PKG003',
        trackingNumber: 'TRK555777999',
        status: 'delivered' as const,
        currentLocation: {
          lat: 41.8781,
          lng: -87.6298,
          address: '789 Pine St, Chicago, IL 60601',
          timestamp: new Date('2025-01-04T15:45:00Z')
        },
        estimatedDelivery: new Date('2025-01-04T17:00:00Z'),
        carrier: 'GoSendeet Standard',
        recipient: {
          name: 'Bob Johnson',
          address: '789 Pine St, Chicago, IL 60601'
        },
        events: [
          {
            timestamp: new Date('2025-01-02T09:00:00Z'),
            location: 'Dallas Hub, TX',
            status: 'picked_up',
            description: 'Package collected from sender'
          },
          {
            timestamp: new Date('2025-01-03T16:30:00Z'),
            location: 'Chicago Distribution Center, IL',
            status: 'in_transit',
            description: 'Package arrived for final mile delivery'
          },
          {
            timestamp: new Date('2025-01-04T15:45:00Z'),
            location: '789 Pine St, Chicago, IL 60601',
            status: 'delivered',
            description: 'Package delivered to recipient'
          }
        ]
      }
    ];

    mockParcels.forEach(parcel => {
      const fingerprint = this.generateFingerprint();
      const parcelData: ParcelTrackingData = {
        ...parcel,
        fingerprint
      };
      this.mockParcels.set(parcel.parcelId, parcelData);
    });
  }

  static generateMasterTrackingUrl(parcelId: string): string {
    const parcel = this.mockParcels.get(parcelId);
    if (!parcel) {
      throw new Error(`Parcel ${parcelId} not found`);
    }

    const fingerprint = this.generateFingerprint();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
    
    const masterUrl: MasterTrackingUrl = {
      url: `https://track.gosendeet.com/master/${parcelId}?fp=${fingerprint}&exp=${expiresAt.getTime()}`,
      fingerprint,
      parcelId,
      expiresAt
    };

    this.masterUrls.set(fingerprint, masterUrl);
    
    return masterUrl.url;
  }

  static async fetchParcelTracking(masterUrl: string): Promise<ParcelTrackingData | null> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

    console.log(`MockParcelTrackingService: Attempting to track URL: ${masterUrl}`);
    console.log(`MockParcelTrackingService: Have ${this.masterUrls.size} registered URLs`);

    try {
      const url = new URL(masterUrl);
      const fingerprint = url.searchParams.get('fp');
      const exp = url.searchParams.get('exp');
      
      console.log(`MockParcelTrackingService: Extracted fingerprint: ${fingerprint}, exp: ${exp}`);
      
      if (!fingerprint || !exp) {
        throw new Error('Invalid tracking URL format');
      }

      const expirationTime = parseInt(exp);
      if (Date.now() > expirationTime) {
        throw new Error('Tracking URL has expired');
      }

      const masterUrlData = this.masterUrls.get(fingerprint);
      if (!masterUrlData) {
        console.log(`MockParcelTrackingService: Fingerprint ${fingerprint} not found in masterUrls`);
        console.log(`MockParcelTrackingService: Available fingerprints: ${Array.from(this.masterUrls.keys()).join(', ')}`);
        throw new Error('Invalid or expired tracking fingerprint');
      }

      const parcel = this.mockParcels.get(masterUrlData.parcelId);
      if (!parcel) {
        throw new Error('Parcel data not found');
      }

      console.log(`MockParcelTrackingService: Successfully found parcel: ${parcel.parcelId}`);

      // Simulate potential tracking updates
      this.simulateRealtimeUpdates(parcel);

      return parcel;
    } catch (error) {
      console.error('Error fetching parcel tracking:', error);
      return null;
    }
  }

  private static simulateRealtimeUpdates(parcel: ParcelTrackingData) {
    const now = new Date();
    const lastEvent = parcel.events[parcel.events.length - 1];
    
    // Only add new events if the last event is more than 1 hour old
    if (now.getTime() - lastEvent.timestamp.getTime() > 3600000) {
      const random = Math.random();
      
      if (parcel.status === 'in_transit' && random > 0.7) {
        // 30% chance to add a new transit update
        const locations = [
          'Regional Processing Facility',
          'Distribution Hub',
          'Local Sorting Facility'
        ];
        const randomLocation = locations[Math.floor(Math.random() * locations.length)];
        
        parcel.events.push({
          timestamp: now,
          location: randomLocation,
          status: 'in_transit',
          description: `Package processed at ${randomLocation}`
        });
        
        // Update current location slightly
        parcel.currentLocation.lat += (Math.random() - 0.5) * 0.1;
        parcel.currentLocation.lng += (Math.random() - 0.5) * 0.1;
        parcel.currentLocation.address = randomLocation;
        parcel.currentLocation.timestamp = now;
      } else if (parcel.status === 'out_for_delivery' && random > 0.8) {
        // 20% chance to mark as delivered
        parcel.status = 'delivered';
        parcel.events.push({
          timestamp: now,
          location: parcel.recipient.address,
          status: 'delivered',
          description: 'Package delivered successfully'
        });
        parcel.currentLocation.timestamp = now;
      }
    }
  }

  static getAllMockParcels(): ParcelTrackingData[] {
    return Array.from(this.mockParcels.values());
  }

  static getParcelById(parcelId: string): ParcelTrackingData | null {
    return this.mockParcels.get(parcelId) || null;
  }

  // Demo method to create a new parcel with tracking URL
  static createDemoParcel(recipientName: string, recipientAddress: string): { parcel: ParcelTrackingData; masterUrl: string } {
    const parcelId = `PKG${Date.now()}`;
    const trackingNumber = `TRK${Math.random().toString().substring(2, 11)}`;
    const fingerprint = this.generateFingerprint();
    
    const newParcel: ParcelTrackingData = {
      parcelId,
      trackingNumber,
      status: 'pending',
      currentLocation: {
        lat: 37.7749,
        lng: -122.4194,
        address: 'San Francisco Processing Center, CA',
        timestamp: new Date()
      },
      estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
      carrier: 'GoSendeet Express',
      recipient: {
        name: recipientName,
        address: recipientAddress
      },
      fingerprint,
      events: [
        {
          timestamp: new Date(),
          location: 'San Francisco Processing Center, CA',
          status: 'pending',
          description: 'Package received and processing'
        }
      ]
    };

    this.mockParcels.set(parcelId, newParcel);
    const masterUrl = this.generateMasterTrackingUrl(parcelId);
    
    return { parcel: newParcel, masterUrl };
  }
}

export default MockParcelTrackingService;
export type { ParcelTrackingData, TrackingEvent, MasterTrackingUrl };