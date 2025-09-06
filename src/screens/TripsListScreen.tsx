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
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { Trip, RootStackParamList, CreateTripRequest } from '../types';
import TripService from '../services/TripService';
import ApiService from '../services/ApiService';
import LocationService from '../services/LocationService';

type NavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

export default function TripsListScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [newTripParcelId, setNewTripParcelId] = useState('');
  const [newTripDestination, setNewTripDestination] = useState('');
  const navigation = useNavigation<NavigationProp>();

  const loadTrips = useCallback(async () => {
    try {
      setLoading(true);
      const ongoingTrips = await TripService.getOngoingTrips();
      setTrips(ongoingTrips);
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

  const handleCreateTrip = async () => {
    if (!newTripParcelId.trim()) {
      Alert.alert('Error', 'Please enter a parcel ID');
      return;
    }

    try {
      const request: CreateTripRequest = {
        parcelId: newTripParcelId.trim(),
        destination: newTripDestination.trim() || undefined,
      };

      const response = await ApiService.createTrip(request);
      
      const newTrip: Trip = {
        tripId: response.tripId,
        parcelId: request.parcelId,
        destination: request.destination,
        status: 'pending',
        linkPublic: response.linkPublic,
        linkSecure: response.linkSecure,
        authToken: response.authToken,
        lastUpdate: new Date(),
        createdAt: new Date(),
      };

      await TripService.saveTrip(newTrip);
      
      setModalVisible(false);
      setNewTripParcelId('');
      setNewTripDestination('');
      loadTrips();
      
      Alert.alert('Success', 'Trip created successfully');
    } catch (error) {
      console.error('Error creating trip:', error);
      Alert.alert('Error', 'Failed to create trip');
    }
  };

  const handleStartTrip = async (trip: Trip) => {
    try {
      await ApiService.updateTripStatus(trip.tripId, trip.authToken, 'in_transit');
      await TripService.updateTrip(trip.tripId, { status: 'in_transit' });
      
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
              await TripService.updateTrip(trip.tripId, { status: 'delivered' });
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
    <View style={styles.tripItem}>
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

      <View style={styles.actionButtons}>
        {trip.status === 'pending' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.startButton]}
            onPress={() => handleStartTrip(trip)}
          >
            <Text style={[styles.buttonText, styles.startButtonText]}>Start</Text>
          </TouchableOpacity>
        )}
        
        {trip.status === 'in_transit' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.endButton]}
            onPress={() => handleEndTrip(trip)}
          >
            <Text style={[styles.buttonText, styles.endButtonText]}>End</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.actionButton, styles.detailsButton]}
          onPress={() => handleViewDetails(trip)}
        >
          <Text style={[styles.buttonText, styles.detailsButtonText]}>Details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ongoing Trips</Text>
      </View>

      <FlatList
        data={trips}
        keyExtractor={(item) => item.tripId}
        renderItem={renderTripItem}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadTrips} />}
        contentContainerStyle={trips.length === 0 ? styles.emptyContainer : { paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No ongoing trips</Text>
            <Text style={styles.emptySubtext}>Tap "Add Trip" to create a new trip</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Trip</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Parcel ID *"
              value={newTripParcelId}
              onChangeText={setNewTripParcelId}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Destination (optional)"
              value={newTripDestination}
              onChangeText={setNewTripDestination}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  setNewTripParcelId('');
                  setNewTripDestination('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.createButton]}
                onPress={handleCreateTrip}
              >
                <Text style={styles.buttonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>


    </View>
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
    fontSize: 24,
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
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  parcelId: {
    fontSize: 18,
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
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
  },
  startButton: {
    backgroundColor: 'transparent',
    borderColor: '#28a745',
  },
  endButton: {
    backgroundColor: 'transparent',
    borderColor: '#dc3545',
  },
  detailsButton: {
    backgroundColor: 'transparent',
    borderColor: '#666',
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  startButtonText: {
    color: '#28a745',
  },
  endButtonText: {
    color: '#dc3545',
  },
  detailsButtonText: {
    color: '#666',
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
});