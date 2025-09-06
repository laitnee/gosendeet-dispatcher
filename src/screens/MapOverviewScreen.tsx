import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';

import { Trip, RootStackParamList } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

interface TripWithLocation extends Trip {
  coordinate?: {
    latitude: number;
    longitude: number;
  };
}


export default function MapOverviewScreen() {
  const [trips, setTrips] = useState<TripWithLocation[]>([]);
  const [currentLocation, setCurrentLocation] = useState<{latitude: number; longitude: number} | null>(null);
  const navigation = useNavigation<NavigationProp>();

  // Sample delivery locations for demo
  const sampleTrips: TripWithLocation[] = [
    {
      tripId: '1',
      parcelId: 'PKG-001',
      status: 'pending',
      destination: '123 Main St, Downtown',
      createdAt: new Date(),
      lastUpdate: new Date(),
      authToken: 'token1',
      linkPublic: '',
      linkSecure: '',
      coordinate: { latitude: 37.78825, longitude: -122.4324 }
    },
    {
      tripId: '2', 
      parcelId: 'PKG-002',
      status: 'in_transit',
      destination: '456 Market St, SOMA',
      createdAt: new Date(),
      lastUpdate: new Date(),
      authToken: 'token2',
      linkPublic: '',
      linkSecure: '',
      coordinate: { latitude: 37.7849, longitude: -122.4094 }
    },
    {
      tripId: '3',
      parcelId: 'PKG-003', 
      status: 'pending',
      destination: '789 Mission St, Financial District',
      createdAt: new Date(),
      lastUpdate: new Date(),
      authToken: 'token3',
      linkPublic: '',
      linkSecure: '',
      coordinate: { latitude: 37.7893, longitude: -122.3942 }
    }
  ];

  const loadTripsWithLocations = useCallback(async () => {
    try {
      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
      } else {
        // Default to San Francisco if no permission
        setCurrentLocation({
          latitude: 37.7749,
          longitude: -122.4194,
        });
      }

      // Use sample trips for now, in real app would load from TripService
      setTrips(sampleTrips);
    } catch (error) {
      console.error('Error loading trips with locations:', error);
      // Set default location
      setCurrentLocation({
        latitude: 37.7749,
        longitude: -122.4194,
      });
      setTrips(sampleTrips);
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

  // Create route coordinates for polyline
  const routeCoordinates = currentLocation ? [
    currentLocation,
    ...trips.filter(t => t.coordinate).map(t => t.coordinate!)
  ] : trips.filter(t => t.coordinate).map(t => t.coordinate!);

  return (
    <View style={styles.container}>
      {/* Google Maps */}
      <View style={styles.mapContainer}>
        {currentLocation && (
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
            showsUserLocation={true}
            showsMyLocationButton={false}
            showsCompass={false}
            showsScale={false}
            showsBuildings={true}
            showsTraffic={false}
            mapType="standard"
          >
            {/* Current Location Marker */}
            <Marker
              coordinate={currentLocation}
              title="Your Location"
              description="Driver current position"
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={styles.currentLocationMarker}>
                <View style={styles.currentLocationDot} />
                <View style={styles.currentLocationPulse} />
              </View>
            </Marker>

            {/* Delivery Stop Markers */}
            {trips.map((trip, index) => (
              trip.coordinate && (
                <Marker
                  key={trip.tripId}
                  coordinate={trip.coordinate}
                  title={`Stop ${index + 1}: ${trip.parcelId}`}
                  description={trip.destination}
                  onPress={() => handleTripPress(trip)}
                >
                  <View style={styles.deliveryMarker}>
                    <View style={styles.markerShadow} />
                    <View style={[styles.markerPin, { backgroundColor: trip.status === 'in_transit' ? '#007bff' : '#000' }]}>
                      <Text style={styles.markerNumber}>{index + 1}</Text>
                    </View>
                  </View>
                </Marker>
              )
            ))}

            {/* Route Polyline */}
            {routeCoordinates.length > 1 && (
              <Polyline
                coordinates={routeCoordinates}
                strokeColor="#007bff"
                strokeWidth={4}
                lineCap="round"
                lineJoin="round"
              />
            )}
          </MapView>
        )}
      </View>

      {/* Top Controls */}
      <SafeAreaView style={styles.topControls} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.routeTitle}>Delivery Route</Text>
          <TouchableOpacity style={styles.settingsButton}>
            <Text style={styles.settingsButtonText}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Bottom Sheet with Route Info */}
      <View style={styles.bottomSheet}>
        <View style={styles.sheetHandle} />
        
        <View style={styles.routeOverview}>
          <Text style={styles.routeStats}>{trips.length} stops • ~45 min total</Text>
          <View style={styles.routeButtons}>
            <TouchableOpacity style={styles.startButton}>
              <Text style={styles.startButtonText}>🚚 Start Route</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optimizeButton}>
              <Text style={styles.optimizeButtonText}>📍 Optimize</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.stopsContainer} horizontal showsHorizontalScrollIndicator={false}>
          {trips.slice(0, 5).map((trip, index) => (
            <View key={trip.tripId} style={styles.stopCard}>
              <View style={styles.stopHeader}>
                <View style={styles.stopNumber}>
                  <Text style={styles.stopNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.stopTime}>8 min</Text>
              </View>
              <Text style={styles.stopParcel}>{trip.parcelId}</Text>
              <Text style={styles.stopAddress} numberOfLines={2}>
                {trip.destination || 'Delivery address'}
              </Text>
              <TouchableOpacity style={styles.navigateButton}>
                <Text style={styles.navigateText}>Navigate</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Floating Action Buttons */}
      <View style={styles.floatingActions}>
        <TouchableOpacity style={styles.myLocationButton}>
          <Text style={styles.actionButtonText}>📍</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  deliveryMarker: {
    alignItems: 'center',
  },
  markerShadow: {
    width: 20,
    height: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    marginBottom: 2,
  },
  markerPin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 10,
  },
  markerNumber: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  currentLocationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentLocationDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#007bff',
    borderWidth: 3,
    borderColor: '#fff',
    zIndex: 2,
  },
  currentLocationPulse: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 123, 255, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(0, 123, 255, 0.3)',
  },
  topControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 18,
    color: '#333',
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  settingsButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsButtonText: {
    fontSize: 16,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 20,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  routeOverview: {
    marginBottom: 16,
  },
  routeStats: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  routeButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  startButton: {
    flex: 1,
    backgroundColor: '#000',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  optimizeButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  optimizeButtonText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },
  stopsContainer: {
    maxHeight: 140,
  },
  stopCard: {
    width: 140,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  stopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stopNumber: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007bff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  stopTime: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  stopParcel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  stopAddress: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    lineHeight: 16,
  },
  navigateButton: {
    backgroundColor: '#28a745',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 4,
    alignItems: 'center',
  },
  navigateText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  floatingActions: {
    position: 'absolute',
    right: 16,
    bottom: 200,
    zIndex: 15,
  },
  myLocationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
  },
  actionButtonText: {
    fontSize: 18,
  },
});