import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { Trip, RootStackParamList } from '../types';
import TripService from '../services/TripService';

type NavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

interface TripWithLocation extends Trip {
  coordinate?: {
    latitude: number;
    longitude: number;
  };
}

export default function MapOverviewScreen() {
  const [trips, setTrips] = useState<TripWithLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation<NavigationProp>();

  const loadTripsWithLocations = useCallback(async () => {
    try {
      setLoading(true);
      const ongoingTrips = await TripService.getOngoingTrips();
      
      // Add coordinate data for trips that have location
      const tripsWithLocations: TripWithLocation[] = ongoingTrips.map(trip => ({
        ...trip,
        coordinate: trip.lastLocation ? {
          latitude: trip.lastLocation.lat,
          longitude: trip.lastLocation.lng,
        } : undefined,
      }));

      setTrips(tripsWithLocations);
    } catch (error) {
      console.error('Error loading trips with locations:', error);
      Alert.alert('Error', 'Failed to load trip locations');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTripsWithLocations();
    }, [loadTripsWithLocations])
  );

  const handleTripPress = (trip: TripWithLocation) => {
    navigation.navigate('TripDetail', { tripId: trip.tripId });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return '#ffc107'; // Yellow
      case 'in_transit':
        return '#007bff'; // Blue
      case 'delivered':
        return '#28a745'; // Green
      case 'cancelled':
        return '#dc3545'; // Red
      default:
        return '#6c757d'; // Gray
    }
  };

  const renderStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <View style={styles.pendingIcon} />;
      case 'in_transit':
        return <View style={styles.transitIcon} />;
      case 'delivered':
        return <View style={styles.deliveredIcon} />;
      case 'cancelled':
        return (
          <View style={styles.cancelledContainer}>
            <View style={[styles.cancelledLine, styles.cancelledLine1]} />
            <View style={[styles.cancelledLine, styles.cancelledLine2]} />
          </View>
        );
      default:
        return <View style={styles.defaultIcon} />;
    }
  };

  const formatCoordinates = (lat: number, lng: number) => {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  };

  const renderTripItem = ({ item: trip }: { item: TripWithLocation }) => (
    <TouchableOpacity style={styles.tripCard} onPress={() => handleTripPress(trip)}>
      <View style={styles.tripHeader}>
        <View style={styles.tripTitleRow}>
          {renderStatusIcon(trip.status)}
          <Text style={styles.parcelId}>{trip.parcelId}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}>
          <Text style={styles.statusText}>{trip.status}</Text>
        </View>
      </View>
      
      <View style={styles.tripDetails}>
        {trip.destination && (
          <View style={styles.detailRow}>
            <View style={styles.locationDot} />
            <Text style={styles.destination}>{trip.destination}</Text>
          </View>
        )}
        
        {trip.coordinate && (
          <View style={styles.detailRow}>
            <View style={styles.coordinateIcon} />
            <Text style={styles.coordinates}>
              {formatCoordinates(trip.coordinate.latitude, trip.coordinate.longitude)}
            </Text>
          </View>
        )}
        
        <View style={styles.detailRow}>
          <View style={styles.timeIcon} />
          <Text style={styles.lastUpdate}>
            Updated: {trip.lastUpdate.toLocaleString()}
          </Text>
        </View>
      </View>
      
      <View style={styles.viewButton}>
        <View style={styles.viewArrowIcon} />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Loading delivery locations...</Text>
      </View>
    );
  }

  const tripsWithLocation = trips.filter(t => t.coordinate);
  const tripsInTransit = trips.filter(t => t.status === 'in_transit');
  const tripsPending = trips.filter(t => t.status === 'pending');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Delivery Overview</Text>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{trips.length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{tripsInTransit.length}</Text>
            <Text style={styles.statLabel}>En Route</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{tripsPending.length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{tripsWithLocation.length}</Text>
            <Text style={styles.statLabel}>Tracked</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={loadTripsWithLocations}>
          <View style={styles.refreshIcon} />
          <Text style={styles.refreshButtonText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={trips}
        keyExtractor={(item) => item.tripId}
        renderItem={renderTripItem}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadTripsWithLocations} />
        }
        contentContainerStyle={trips.length === 0 ? styles.emptyContainer : [styles.listContainer, { paddingBottom: trips.length > 0 ? 120 : 16 }]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <View style={styles.emptyLocationIcon} />
            </View>
            <Text style={styles.emptyTitle}>No Active Deliveries</Text>
            <Text style={styles.emptySubtitle}>
              Start tracking deliveries to see them here
            </Text>
          </View>
        }
        ListHeaderComponent={
          trips.length > 0 ? (
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Active Deliveries</Text>
              <Text style={styles.listSubtitle}>
                Tap any delivery to view detailed tracking information
              </Text>
            </View>
          ) : null
        }
      />

      {trips.length > 0 && (
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>Status Legend</Text>
          <View style={styles.legendItems}>
            <View style={styles.legendItem}>
              <View style={styles.pendingIcon} />
              <Text style={styles.legendText}>Pending</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.transitIcon} />
              <Text style={styles.legendText}>En Route</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.deliveredIcon} />
              <Text style={styles.legendText}>Delivered</Text>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '600',
    color: '#007bff',
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
    textAlign: 'center',
  },
  refreshButton: {
    alignSelf: 'center',
    backgroundColor: '#000',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  refreshIcon: {
    width: 12,
    height: 12,
    borderWidth: 1.5,
    borderColor: '#fff',
    borderRadius: 6,
    borderTopColor: 'transparent',
    marginRight: 6,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
  listContainer: {
    padding: 16,
  },
  listHeader: {
    marginBottom: 16,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  listSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  tripCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingIcon: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ffc107',
    marginRight: 8,
  },
  transitIcon: {
    width: 12,
    height: 8,
    backgroundColor: '#007bff',
    borderRadius: 2,
    marginRight: 8,
  },
  deliveredIcon: {
    width: 10,
    height: 10,
    backgroundColor: '#28a745',
    borderRadius: 2,
    marginRight: 8,
  },
  cancelledContainer: {
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  cancelledLine: {
    position: 'absolute',
    width: 10,
    height: 1.5,
    backgroundColor: '#dc3545',
  },
  cancelledLine1: {
    transform: [{ rotate: '45deg' }],
  },
  cancelledLine2: {
    transform: [{ rotate: '-45deg' }],
  },
  defaultIcon: {
    width: 12,
    height: 12,
    backgroundColor: '#6c757d',
    borderRadius: 2,
    marginRight: 8,
  },
  parcelId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tripDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  locationDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#333',
    marginRight: 8,
  },
  coordinateIcon: {
    width: 8,
    height: 8,
    borderWidth: 1,
    borderColor: '#666',
    borderRadius: 4,
    marginRight: 8,
  },
  timeIcon: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#999',
    marginRight: 8,
  },
  destination: {
    fontSize: 14,
    color: '#333',
  },
  coordinates: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'monospace',
  },
  lastUpdate: {
    fontSize: 12,
    color: '#999',
  },
  viewButton: {
    alignItems: 'flex-end',
    paddingVertical: 8,
  },
  viewArrowIcon: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: '#666',
    borderTopWidth: 4,
    borderTopColor: 'transparent',
    borderBottomWidth: 4,
    borderBottomColor: 'transparent',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyLocationIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ccc',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  legend: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  legendTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  legendItems: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    fontSize: 10,
    color: '#666',
  },
});