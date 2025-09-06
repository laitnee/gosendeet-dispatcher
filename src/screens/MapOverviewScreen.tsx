import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as Location from 'expo-location';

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
  const [trips, setTrips] = useState<Trip[]>([]);
  const [currentLocation, setCurrentLocation] = useState<{latitude: number; longitude: number} | null>(null);
  const navigation = useNavigation<NavigationProp>();

  const loadTrips = useCallback(async () => {
    try {
      // Load ongoing trips from TripService
      const ongoingTrips = await TripService.getOngoingTrips();
      setTrips(ongoingTrips);
      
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
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips])
  );

  const handleTripPress = (trip: Trip) => {
    navigation.navigate('TripDetail', { tripId: trip.tripId });
  };

  const openAllTripsInMaps = async () => {
    if (trips.length === 0) {
      Alert.alert('No Trips', 'No ongoing trips to show directions for.');
      return;
    }

    try {
      let startLocation = '';
      if (currentLocation) {
        startLocation = `${currentLocation.latitude},${currentLocation.longitude}`;
      }

      // Create waypoints from all trip destinations
      const destinations = trips
        .filter(trip => trip.destination)
        .map(trip => encodeURIComponent(trip.destination!))
        .join('/');

      let mapsUrl = '';
      
      if (Platform.OS === 'ios') {
        // iOS Apple Maps
        mapsUrl = `http://maps.apple.com/?daddr=${destinations}`;
        if (startLocation) {
          mapsUrl = `http://maps.apple.com/?saddr=${startLocation}&daddr=${destinations}`;
        }
      } else {
        // Android Google Maps
        mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinations}`;
        if (startLocation) {
          mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${startLocation}&destination=${destinations}`;
        }
      }

      const supported = await Linking.canOpenURL(mapsUrl);
      if (supported) {
        await Linking.openURL(mapsUrl);
      } else {
        Alert.alert('Error', 'Unable to open maps application.');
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
      let startLocation = '';
      if (currentLocation) {
        startLocation = `${currentLocation.latitude},${currentLocation.longitude}`;
      }

      const destination = encodeURIComponent(trip.destination);
      let mapsUrl = '';
      
      if (Platform.OS === 'ios') {
        // iOS Apple Maps
        mapsUrl = `http://maps.apple.com/?daddr=${destination}`;
        if (startLocation) {
          mapsUrl = `http://maps.apple.com/?saddr=${startLocation}&daddr=${destination}`;
        }
      } else {
        // Android Google Maps
        mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
        if (startLocation) {
          mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${startLocation}&destination=${destination}`;
        }
      }

      const supported = await Linking.canOpenURL(mapsUrl);
      if (supported) {
        await Linking.openURL(mapsUrl);
      } else {
        Alert.alert('Error', 'Unable to open maps application.');
      }
    } catch (error) {
      console.error('Error opening maps:', error);
      Alert.alert('Error', 'Failed to open maps application.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Delivery Routes</Text>
        <Text style={styles.subtitle}>
          {trips.length} ongoing trip{trips.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionSection}>
        <TouchableOpacity style={styles.openMapsButton} onPress={openAllTripsInMaps}>
          <Text style={styles.openMapsButtonText}>🗺️ Open All Routes in Maps</Text>
        </TouchableOpacity>
        <Text style={styles.actionHint}>
          Opens directions to all ongoing trips in your default maps app
        </Text>
      </View>

      {/* Trip List */}
      <ScrollView style={styles.tripsList} contentContainerStyle={styles.tripsListContent}>
        {trips.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No ongoing trips</Text>
            <Text style={styles.emptySubtext}>
              Ongoing trips will appear here for route planning
            </Text>
          </View>
        ) : (
          trips.map((trip, index) => (
            <View key={trip.tripId} style={styles.tripCard}>
              <TouchableOpacity 
                style={styles.tripInfo}
                onPress={() => handleTripPress(trip)}
              >
                <View style={styles.tripHeader}>
                  <Text style={styles.parcelId}>{trip.parcelId}</Text>
                  <View style={[
                    styles.statusBadge,
                    trip.status === 'pending' ? styles.statusPending :
                    trip.status === 'in_transit' ? styles.statusInTransit :
                    styles.statusPending
                  ]}>
                    <Text style={styles.statusText}>{trip.status}</Text>
                  </View>
                </View>
                
                {trip.destination && (
                  <Text style={styles.destination} numberOfLines={2}>
                    📍 {trip.destination}
                  </Text>
                )}
                
                <Text style={styles.tripIndex}>Stop #{index + 1}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.directionsButton}
                onPress={() => openTripInMaps(trip)}
              >
                <Text style={styles.directionsButtonText}>Directions</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  actionSection: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  openMapsButton: {
    backgroundColor: '#007bff',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  openMapsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionHint: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16,
  },
  tripsList: {
    flex: 1,
  },
  tripsListContent: {
    padding: 16,
  },
  tripCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    flexDirection: 'row',
    alignItems: 'center',
  },
  tripInfo: {
    flex: 1,
    marginRight: 12,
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
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusPending: {
    backgroundColor: '#fff3cd',
  },
  statusInTransit: {
    backgroundColor: '#cce5ff',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'capitalize',
    color: '#333',
  },
  destination: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 18,
  },
  tripIndex: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  directionsButton: {
    backgroundColor: '#28a745',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
    minWidth: 80,
  },
  directionsButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    marginTop: 60,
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
    lineHeight: 20,
  },
});