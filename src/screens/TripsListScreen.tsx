import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  RefreshControl,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { Trip, RootStackParamList } from '../types';
import TripService from '../services/TripService';
import ApiService from '../services/ApiService';
import LocationService from '../services/LocationService';
import * as Location from 'expo-location';

type NavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

export default function TripsListScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [filteredTrips, setFilteredTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [currentLocation, setCurrentLocation] = useState<{latitude: number; longitude: number} | null>(null);
  const navigation = useNavigation<NavigationProp>();

  const loadTrips = useCallback(async () => {
    try {
      setLoading(true);
      const ongoingTrips = await TripService.getOngoingTrips();
      
      // Sort trips: in_transit first, then pending
      const sortedTrips = ongoingTrips.sort((a, b) => {
        const statusPriority: Record<string, number> = { 
          'in_transit': 1, 
          'pending': 2, 
          'delivered': 3, 
          'cancelled': 4 
        };
        return (statusPriority[a.status] || 5) - (statusPriority[b.status] || 5);
      });
      
      setTrips(sortedTrips);
      setFilteredTrips(sortedTrips);
      
      // Get current location for maps functionality
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
      }
    } catch (error) {
      console.error('Error loading trips:', error);
      Alert.alert('Error', 'Failed to load trips');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips])
  );

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setFilteredTrips(trips);
    } else {
      const filtered = trips.filter(trip => 
        trip.parcelId.toLowerCase().includes(query.toLowerCase()) ||
        (trip.destination && trip.destination.toLowerCase().includes(query.toLowerCase())) ||
        trip.tripId.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredTrips(filtered);
    }
  };

  const handleTrackingSubmit = async () => {
    if (!trackingUrl.trim()) {
      Alert.alert('Error', 'Please enter a tracking URL');
      return;
    }

    try {
      const urlParts = trackingUrl.split('?');
      const pathParts = urlParts[0].split('/');
      const parcelId = pathParts[pathParts.length - 1];
      
      if (parcelId) {
        navigation.navigate('TripDetail', { tripId: parcelId });
        setModalVisible(false);
        setTrackingUrl('');
      } else {
        Alert.alert('Error', 'Invalid tracking URL format');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to parse tracking URL');
    }
  };

  const handleStartTrip = async (trip: Trip) => {
    try {
      await ApiService.updateTripStatus(trip.tripId, trip.authToken, 'in_transit');
      await TripService.updateTripStatus(trip.tripId, 'in_transit');
      
      // Automatically start location tracking when trip begins
      await LocationService.resumeTrackingIfNeeded();
      
      loadTrips();
      Alert.alert('Success', 'Trip started and location tracking enabled');
    } catch (error) {
      console.error('Error starting trip:', error);
      Alert.alert('Error', 'Failed to start trip');
    }
  };

  const handleEndTrip = async (trip: Trip) => {
    Alert.alert(
      'End Trip',
      'Are you sure you want to end this trip?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Trip',
          style: 'destructive',
          onPress: async () => {
            try {
              await ApiService.endTrip(trip.tripId, trip.authToken);
              await TripService.updateTripStatus(trip.tripId, 'delivered');
              
              // Automatically manage location tracking when trip ends
              await LocationService.resumeTrackingIfNeeded();
              
              loadTrips();
              Alert.alert('Success', 'Trip ended');
            } catch (error) {
              console.error('Error ending trip:', error);
              Alert.alert('Error', 'Failed to end trip');
            }
          },
        },
      ]
    );
  };

  const handleViewDetails = (trip: Trip) => {
    navigation.navigate('TripDetail', { tripId: trip.tripId });
  };


  const createDemoTrips = async () => {
    try {
      await TripService.createDemoTrips();
      loadTrips();
      Alert.alert('Success', 'Demo trips created successfully!');
    } catch (error) {
      console.error('Error creating demo trips:', error);
      Alert.alert('Error', 'Failed to create demo trips');
    }
  };

  const clearAllTrips = async () => {
    Alert.alert(
      'Clear All Trips',
      'Are you sure you want to clear all trips? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await TripService.clearAllTrips();
              loadTrips();
              Alert.alert('Success', 'All trips cleared successfully!');
            } catch (error) {
              console.error('Error clearing trips:', error);
              Alert.alert('Error', 'Failed to clear trips');
            }
          },
        },
      ]
    );
  };

  const openAllTripsInMaps = async () => {
    // Only route trips that are actually started (in_transit)
    const startedTrips = trips.filter(trip => trip.status === 'in_transit');
    
    if (startedTrips.length === 0) {
      Alert.alert('No Started Trips', 'No trips are currently in transit. Start a trip first to use routing.');
      return;
    }

    try {
      // Get destinations from started trips
      const destinations = startedTrips
        .filter(trip => trip.destination && trip.destination.trim().length > 0)
        .map(trip => trip.destination!.trim());

      if (destinations.length === 0) {
        Alert.alert('No Destinations', 'Started trips do not have destination addresses set.');
        return;
      }

      console.log(`Found ${startedTrips.length} started trips with ${destinations.length} destinations:`, destinations);

      let mapsUrl = '';

      // Use Google Maps for both iOS and Android for consistency
      if (destinations.length === 1) {
        // Single destination
        const destination = encodeURIComponent(destinations[0]);
        if (currentLocation) {
          const origin = encodeURIComponent(`${currentLocation.latitude},${currentLocation.longitude}`);
          mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
        } else {
          mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
        }
      } else {
        // Multiple destinations - use waypoints for optimization
        const firstDestination = encodeURIComponent(destinations[0]);
        const waypoints = destinations.slice(1).map(dest => encodeURIComponent(dest)).join('|');
        
        if (currentLocation) {
          const origin = encodeURIComponent(`${currentLocation.latitude},${currentLocation.longitude}`);
          mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${firstDestination}&waypoints=${waypoints}&travelmode=driving&optimize=true`;
        } else {
          mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${firstDestination}&waypoints=${waypoints}&travelmode=driving&optimize=true`;
        }
      }

      console.log('Opening maps URL:', mapsUrl);

      const supported = await Linking.canOpenURL(mapsUrl);
      if (supported) {
        await Linking.openURL(mapsUrl);
      } else {
        Alert.alert('Error', 'Unable to open Google Maps. Please install Google Maps app.');
      }
    } catch (error) {
      console.error('Error opening maps:', error);
      Alert.alert('Error', 'Failed to open maps application.');
    }
  };

  const openTripInMaps = async (trip: Trip) => {
    if (!trip.destination) {
      Alert.alert('No Destination', 'This trip does not have a destination set.');
      return;
    }

    try {
      const destination = encodeURIComponent(trip.destination.trim());
      let mapsUrl = '';
      
      // Use Google Maps for both iOS and Android for consistency
      if (currentLocation) {
        const origin = encodeURIComponent(`${currentLocation.latitude},${currentLocation.longitude}`);
        mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
      } else {
        mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
      }

      console.log('Opening individual trip in maps:', mapsUrl);

      const supported = await Linking.canOpenURL(mapsUrl);
      if (supported) {
        await Linking.openURL(mapsUrl);
      } else {
        Alert.alert('Error', 'Unable to open Google Maps. Please install Google Maps app.');
      }
    } catch (error) {
      console.error('Error opening maps:', error);
      Alert.alert('Error', 'Failed to open maps application.');
    }
  };

  const formatLastUpdate = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return `${Math.floor(diffMinutes / 1440)}d ago`;
  };

  const renderTripItem = ({ item: trip }: { item: Trip }) => (
    <TouchableOpacity 
      style={styles.tripItem} 
      onPress={() => handleViewDetails(trip)}
      activeOpacity={0.7}
    >
      <View style={styles.tripHeader}>
        <Text style={styles.parcelId}>{trip.parcelId}</Text>
        <View style={[
          styles.statusBadge, 
          trip.status === 'pending' ? styles.statuspending :
          trip.status === 'in_transit' ? styles.statusin_transit :
          trip.status === 'delivered' ? styles.statusdelivered :
          trip.status === 'cancelled' ? styles.statuscancelled :
          styles.statuspending
        ]}>
          <Text style={styles.statusText}>{trip.status}</Text>
        </View>
      </View>
      
      {trip.destination && (
        <Text style={styles.destination}>{trip.destination}</Text>
      )}
      
      <Text style={styles.lastUpdate}>
        Last updated: {formatLastUpdate(trip.lastUpdate)}
      </Text>

      <View style={styles.actionButtonsContainer}>
        <View style={styles.actionButtons}>
          {trip.status === 'pending' && (
            <TouchableOpacity
              style={[styles.actionButton, styles.startButton]}
              onPress={(e) => {
                e.stopPropagation();
                handleStartTrip(trip);
              }}
            >
              <Text style={[styles.buttonText, styles.startButtonText]}>Start</Text>
            </TouchableOpacity>
          )}
          
          {trip.status === 'in_transit' && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.endButton]}
                onPress={(e) => {
                  e.stopPropagation();
                  handleEndTrip(trip);
                }}
              >
                <Text style={[styles.buttonText, styles.endButtonText]}>End</Text>
              </TouchableOpacity>
              
              {trip.destination && (
                <TouchableOpacity
                  style={[styles.actionButton, styles.directionsButton]}
                  onPress={(e) => {
                    e.stopPropagation();
                    openTripInMaps(trip);
                  }}
                >
                  <Text style={[styles.buttonText, styles.directionsButtonText]}>📍 Directions</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Ongoing Trips</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search trips by Parcel ID, Trip ID, or destination..."
          value={searchQuery}
          onChangeText={handleSearch}
          clearButtonMode="while-editing"
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <FlatList
        data={filteredTrips}
        keyExtractor={(item) => item.tripId}
        renderItem={renderTripItem}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadTrips} />}
        contentContainerStyle={filteredTrips.length === 0 ? styles.emptyContainer : { paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'No trips found' : 'No ongoing trips'}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? 'Try adjusting your search terms' : 'Tap the + button to add a trip'}
            </Text>
          </View>
        }
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Tracking URL</Text>
            
            <TextInput
              style={[styles.input, styles.urlInput]}
              placeholder="https://track.gosendeet.com/master/..."
              value={trackingUrl}
              onChangeText={setTrackingUrl}
              multiline
              autoCapitalize="none"
              keyboardType="url"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  setTrackingUrl('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.createButton]}
                onPress={handleTrackingSubmit}
              >
                <Text style={styles.buttonText}>Track</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Floating Action Buttons */}
      <View style={styles.floatingButtons}>
        {/* Demo Trips Button */}
        <TouchableOpacity
          style={styles.demoButton}
          onPress={createDemoTrips}
        >
          <Text style={styles.demoButtonIcon}>🚛</Text>
          <Text style={styles.demoButtonText}>Create Demo Trips</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearAllTrips}
        >
          <Text style={styles.clearButtonText}>Clear All</Text>
        </TouchableOpacity>

        {/* Add New Trip Button */}
        <TouchableOpacity
          style={styles.addTripButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addTripButtonIcon}>+</Text>
          <Text style={styles.addTripButtonText}>Add New Trip</Text>
        </TouchableOpacity>

        {/* Open in Maps Button */}
        <TouchableOpacity
          style={styles.routeButton}
          onPress={openAllTripsInMaps}
        >
          <Text style={styles.routeButtonIcon}>📍</Text>
          <Text style={styles.routeButtonText}>All Directions</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  tripItem: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  parcelId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statuspending: {
    backgroundColor: '#fff3cd',
  },
  statusin_transit: {
    backgroundColor: '#cce5ff',
  },
  statusdelivered: {
    backgroundColor: '#d4edda',
  },
  statuscancelled: {
    backgroundColor: '#f8d7da',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  destination: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  lastUpdate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 12,
  },
  actionButtonsContainer: {
    gap: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  startButton: {
    backgroundColor: '#28a745',
  },
  endButton: {
    backgroundColor: '#dc3545',
  },
  detailsButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#17a2b8',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  startButtonText: {
    color: '#fff',
  },
  endButtonText: {
    color: '#fff',
  },
  detailsButtonText: {
    color: '#17a2b8',
  },
  directionsButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  directionsButtonText: {
    color: '#666',
  },
  fullWidthButton: {
    flex: 1,
    marginTop: 4,
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 4,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButton: {
    backgroundColor: 'transparent',
    borderColor: '#ddd',
  },
  createButton: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  urlInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  floatingButtons: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    gap: 12,
  },
  addTripButton: {
    backgroundColor: '#007bff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  addTripButtonIcon: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 6,
  },
  addTripButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  demoButton: {
    backgroundColor: '#17a2b8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  demoButtonIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  demoButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  routeButton: {
    backgroundColor: '#20c997',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  routeButtonIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  routeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    backgroundColor: '#dc3545',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});