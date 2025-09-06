import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, Trip } from '../types';
import MockParcelTrackingService from '../services/MockParcelTrackingService';
import TripService from '../services/TripService';

type NavigationProp = StackNavigationProp<RootStackParamList>;

export default function GlobalActionButton() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [trackingModalVisible, setTrackingModalVisible] = useState(false);
  const [tripSearchModalVisible, setTripSearchModalVisible] = useState(false);
  const [trackingUrl, setTrackingUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [allTrips, setAllTrips] = useState<Trip[]>([]);
  const [filteredTrips, setFilteredTrips] = useState<Trip[]>([]);
  const navigation = useNavigation<NavigationProp>();

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async () => {
    try {
      const ongoingTrips = await TripService.getOngoingTrips();
      const archivedTrips = await TripService.getArchivedTrips();
      const combined = [...ongoingTrips, ...archivedTrips];
      setAllTrips(combined);
      setFilteredTrips(combined);
    } catch (error) {
      console.error('Error loading trips:', error);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setFilteredTrips(allTrips);
    } else {
      const filtered = allTrips.filter(trip => 
        trip.parcelId.toLowerCase().includes(query.toLowerCase()) ||
        (trip.destination && trip.destination.toLowerCase().includes(query.toLowerCase())) ||
        trip.tripId.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredTrips(filtered);
    }
  };

  const handleTripSelect = (trip: Trip) => {
    navigation.navigate('TripDetail', { tripId: trip.tripId });
    setTripSearchModalVisible(false);
    setSearchQuery('');
    setIsExpanded(false);
  };

  const handleTrackingSubmit = () => {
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
        setTrackingModalVisible(false);
        setTrackingUrl('');
        setIsExpanded(false);
      } else {
        Alert.alert('Error', 'Invalid tracking URL format');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to parse tracking URL');
    }
  };

  const handleNewTrip = () => {
    try {
      const { parcel } = MockParcelTrackingService.createDemoParcel('New Customer', 'Sample Address');
      navigation.navigate('TripDetail', { tripId: parcel.parcelId });
      setIsExpanded(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to create new trip');
    }
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <>
      <View style={styles.container}>
        {isExpanded && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => {
                setTripSearchModalVisible(true);
                setIsExpanded(false);
                loadTrips();
              }}
            >
              <View style={styles.actionIcon}>
                <View style={styles.searchIcon} />
                <View style={styles.searchIconHandle} />
              </View>
              <Text style={styles.actionLabel}>Find Trip</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => {
                setTrackingModalVisible(true);
                setIsExpanded(false);
              }}
            >
              <View style={styles.actionIcon}>
                <View style={styles.trackIcon} />
              </View>
              <Text style={styles.actionLabel}>Track URL</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleNewTrip}
            >
              <View style={styles.actionIcon}>
                <View style={styles.addIcon} />
                <View style={[styles.addIcon, styles.addIconVertical]} />
              </View>
              <Text style={styles.actionLabel}>New Trip</Text>
            </TouchableOpacity>
          </View>
        )}
        
        <TouchableOpacity 
          style={[styles.fab, isExpanded && styles.fabExpanded]}
          onPress={toggleExpanded}
        >
          <View style={[styles.fabIcon, isExpanded && styles.fabIconRotated]}>
            <View style={styles.fabIconLine} />
            <View style={[styles.fabIconLine, styles.fabIconLineVertical]} />
          </View>
        </TouchableOpacity>
      </View>

      <Modal
        visible={trackingModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTrackingModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Enter Tracking URL</Text>
            
            <TextInput
              style={styles.input}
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
                  setTrackingModalVisible(false);
                  setTrackingUrl('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleTrackingSubmit}
              >
                <Text style={styles.submitButtonText}>Track</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={tripSearchModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTripSearchModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Find Trip</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Search by Parcel ID, Trip ID, or destination..."
              value={searchQuery}
              onChangeText={handleSearch}
              autoCapitalize="none"
            />
            
            <FlatList
              data={filteredTrips}
              keyExtractor={(item) => item.tripId}
              style={styles.tripList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.tripSearchItem}
                  onPress={() => handleTripSelect(item)}
                >
                  <View style={styles.tripSearchHeader}>
                    <Text style={styles.tripSearchParcelId}>{item.parcelId}</Text>
                    <View style={[styles.tripSearchStatus, { backgroundColor: getStatusColor(item.status) }]}>
                      <Text style={styles.tripSearchStatusText}>{item.status}</Text>
                    </View>
                  </View>
                  {item.destination && (
                    <Text style={styles.tripSearchDestination}>{item.destination}</Text>
                  )}
                  <Text style={styles.tripSearchTime}>
                    Updated: {item.lastUpdate.toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptySearch}>
                  {searchQuery ? 'No trips found' : 'No trips available'}
                </Text>
              }
            />
            
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => {
                setTripSearchModalVisible(false);
                setSearchQuery('');
              }}
            >
              <Text style={styles.cancelButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );

  function getStatusColor(status: string) {
    switch (status) {
      case 'pending': return '#ffc107';
      case 'in_transit': return '#007bff';
      case 'delivered': return '#28a745';
      case 'cancelled': return '#dc3545';
      default: return '#6c757d';
    }
  }
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    alignItems: 'flex-end',
  },
  actionsContainer: {
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIcon: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#666',
  },
  searchIconHandle: {
    position: 'absolute',
    width: 6,
    height: 2,
    backgroundColor: '#666',
    borderRadius: 1,
    top: 8,
    right: -2,
    transform: [{ rotate: '45deg' }],
  },
  trackIcon: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#007bff',
  },
  addIcon: {
    position: 'absolute',
    width: 12,
    height: 2,
    backgroundColor: '#28a745',
    borderRadius: 1,
  },
  addIconVertical: {
    transform: [{ rotate: '90deg' }],
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabExpanded: {
    backgroundColor: '#333',
  },
  fabIcon: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabIconRotated: {
    transform: [{ rotate: '45deg' }],
  },
  fabIconLine: {
    position: 'absolute',
    width: 16,
    height: 2,
    backgroundColor: '#fff',
    borderRadius: 1,
  },
  fabIconLineVertical: {
    transform: [{ rotate: '90deg' }],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  cancelButtonText: {
    color: '#6c757d',
    fontWeight: '500',
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#000',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 16,
  },
  tripList: {
    maxHeight: 300,
    marginVertical: 16,
  },
  tripSearchItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  tripSearchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  tripSearchParcelId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  tripSearchStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tripSearchStatusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tripSearchDestination: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  tripSearchTime: {
    fontSize: 12,
    color: '#999',
  },
  emptySearch: {
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
    padding: 20,
    fontStyle: 'italic',
  },
});