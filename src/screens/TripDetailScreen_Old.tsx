import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Share,
  Dimensions,
} from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
// import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { Trip, RootStackParamList, TripStatus } from '../types';
import TripService from '../services/TripService';
import ApiService from '../services/ApiService';

type TripDetailRouteProp = RouteProp<RootStackParamList, 'TripDetail'>;

export default function TripDetailScreen() {
  const route = useRoute<TripDetailRouteProp>();
  const { tripId } = route.params;

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<TripStatus>('pending');
  const [showFullScreenMap, setShowFullScreenMap] = useState(false);

  const statusOptions: TripStatus[] = ['pending', 'in_transit', 'delivered', 'cancelled'];

  useEffect(() => {
    loadTripDetails();
  }, [tripId]);

  const loadTripDetails = async () => {
    try {
      setLoading(true);
      const tripData = await TripService.getTrip(tripId);
      if (tripData) {
        setTrip(tripData);
        setSelectedStatus(tripData.status);
      } else {
        Alert.alert('Error', 'Trip not found');
      }
    } catch (error) {
      console.error('Error loading trip:', error);
      Alert.alert('Error', 'Failed to load trip details');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrip = async () => {
    if (!trip) return;

    try {
      await ApiService.updateTripStatus(trip.tripId, trip.authToken, 'in_transit');
      await TripService.updateTrip(trip.tripId, { status: 'in_transit' });
      loadTripDetails();
      Alert.alert('Success', 'Trip started');
    } catch (error) {
      console.error('Error starting trip:', error);
      Alert.alert('Error', 'Failed to start trip');
    }
  };

  const handleUpdateStatus = async () => {
    if (!trip) return;

    try {
      await ApiService.updateTripStatus(trip.tripId, trip.authToken, selectedStatus);
      await TripService.updateTrip(trip.tripId, { status: selectedStatus });
      setStatusModalVisible(false);
      loadTripDetails();
      Alert.alert('Success', 'Status updated');
    } catch (error) {
      console.error('Error updating status:', error);
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const handleSendMessage = async () => {
    if (!trip || !newMessage.trim()) {
      Alert.alert('Error', 'Please enter a message');
      return;
    }

    try {
      await ApiService.sendMessage(trip.tripId, trip.authToken, newMessage.trim());
      setMessageModalVisible(false);
      setNewMessage('');
      Alert.alert('Success', 'Message sent');
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    }
  };

  const handleEndTrip = async () => {
    if (!trip) return;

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
              loadTripDetails();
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

  const handleCopyLink = async (link: string, type: string) => {
    try {
      await Clipboard.setStringAsync(link);
      Alert.alert('Success', `${type} link copied to clipboard`);
    } catch (error) {
      console.error('Error copying link:', error);
      Alert.alert('Error', 'Failed to copy link');
    }
  };

  const handleShareLink = async (link: string, type: string) => {
    try {
      await Share.share({
        message: `${type} tracking link for parcel ${trip?.parcelId}: ${link}`,
        url: link,
      });
    } catch (error) {
      console.error('Error sharing link:', error);
      Alert.alert('Error', 'Failed to share link');
    }
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: TripStatus) => {
    switch (status) {
      case 'pending':
        return '#ffc107';
      case 'in_transit':
        return '#007bff';
      case 'delivered':
        return '#28a745';
      case 'cancelled':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text>Trip not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Details</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Parcel ID:</Text>
              <Text style={styles.value}>{trip.parcelId}</Text>
            </View>
            
            <View style={styles.row}>
              <Text style={styles.label}>Status:</Text>
              <TouchableOpacity 
                style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}
                onPress={() => setStatusModalVisible(true)}
              >
                <Text style={styles.statusText}>{trip.status}</Text>
                <Text style={styles.editIndicator}> ✏️</Text>
              </TouchableOpacity>
            </View>
            
            {trip.destination && (
              <View style={styles.row}>
                <Text style={styles.label}>Destination:</Text>
                <Text style={styles.value}>{trip.destination}</Text>
              </View>
            )}
            
            <View style={styles.row}>
              <Text style={styles.label}>Created:</Text>
              <Text style={styles.value}>{formatDateTime(trip.createdAt)}</Text>
            </View>
            
            <View style={styles.row}>
              <Text style={styles.label}>Last Updated:</Text>
              <Text style={styles.value}>{formatDateTime(trip.lastUpdate)}</Text>
            </View>

            {trip.lastLocation && (
              <View style={styles.locationSection}>
                <View style={styles.locationHeader}>
                  <Text style={styles.label}>Last Location:</Text>
                  <TouchableOpacity 
                    style={styles.refreshLocationButton}
                    onPress={loadTripDetails}
                  >
                    <Text style={styles.refreshButtonText}>Refresh</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity 
                  onPress={() => handleCopyLink(`${trip.lastLocation!.lat},${trip.lastLocation!.lng}`, 'Location')}
                >
                  <Text style={[styles.value, styles.locationCoords]}>
                    {trip.lastLocation.lat.toFixed(6)}, {trip.lastLocation.lng.toFixed(6)}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.locationDetails}>
                  Accuracy: {trip.lastLocation.accuracy}m
                  {trip.lastLocation.speed && ` • Speed: ${trip.lastLocation.speed}km/h`}
                  {trip.lastLocation.heading && ` • Heading: ${trip.lastLocation.heading}°`}
                </Text>
                <Text style={styles.locationTime}>
                  {formatDateTime(trip.lastLocation.ts)}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Links</Text>
          <View style={styles.card}>
            <View style={styles.linkRow}>
              <Text style={styles.linkLabel}>Public Link:</Text>
              <View style={styles.linkActions}>
                <TouchableOpacity
                  style={[styles.linkButton, styles.copyButton]}
                  onPress={() => handleCopyLink(trip.linkPublic, 'Public')}
                >
                  <Text style={styles.linkButtonText}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.linkButton, styles.shareButton]}
                  onPress={() => handleShareLink(trip.linkPublic, 'Public')}
                >
                  <Text style={styles.linkButtonText}>📤 Share</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.linkUrl} numberOfLines={1}>
              {trip.linkPublic}
            </Text>

            <View style={[styles.linkRow, { marginTop: 16 }]}>
              <Text style={styles.linkLabel}>Secure Link:</Text>
              <View style={styles.linkActions}>
                <TouchableOpacity
                  style={[styles.linkButton, styles.copyButton]}
                  onPress={() => handleCopyLink(trip.linkSecure, 'Secure')}
                >
                  <Text style={styles.linkButtonText}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.linkButton, styles.shareButton]}
                  onPress={() => handleShareLink(trip.linkSecure, 'Secure')}
                >
                  <Text style={styles.linkButtonText}>🔒 Share</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.linkUrl} numberOfLines={1}>
              {trip.linkSecure}
            </Text>
          </View>
        </View>

        {/* Location Section */}
        {trip.lastLocation && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Location</Text>
            <View style={styles.card}>
              <View style={styles.locationDisplayCard}>
                <View style={styles.locationHeader}>
                  <Text style={styles.locationTitle}>Live Location</Text>
                  <View style={[styles.statusIndicator, { backgroundColor: 
                    trip.status === 'delivered' ? '#28a745' :
                    trip.status === 'in_transit' ? '#007bff' :
                    trip.status === 'pending' ? '#ffc107' : '#dc3545'
                  }]} />
                </View>
                
                <TouchableOpacity 
                  onPress={() => handleCopyLink(`${trip.lastLocation!.lat},${trip.lastLocation!.lng}`, 'Location')}
                  style={styles.coordinatesContainer}
                >
                  <Text style={styles.coordinatesLabel}>Coordinates:</Text>
                  <Text style={styles.coordinatesValue}>
                    {trip.lastLocation.lat.toFixed(6)}, {trip.lastLocation.lng.toFixed(6)}
                  </Text>
                  <Text style={styles.copyHint}>Tap to copy</Text>
                </TouchableOpacity>
                
                <View style={styles.locationDetails}>
                  <View style={styles.locationDetailRow}>
                    <Text style={styles.locationDetailLabel}>Accuracy:</Text>
                    <Text style={styles.locationDetailValue}>{trip.lastLocation.accuracy}m</Text>
                  </View>
                  {trip.lastLocation.speed && (
                    <View style={styles.locationDetailRow}>
                      <Text style={styles.locationDetailLabel}>Speed:</Text>
                      <Text style={styles.locationDetailValue}>{trip.lastLocation.speed}km/h</Text>
                    </View>
                  )}
                  {trip.lastLocation.heading && (
                    <View style={styles.locationDetailRow}>
                      <Text style={styles.locationDetailLabel}>Heading:</Text>
                      <Text style={styles.locationDetailValue}>{trip.lastLocation.heading}°</Text>
                    </View>
                  )}
                  <View style={styles.locationDetailRow}>
                    <Text style={styles.locationDetailLabel}>Last Update:</Text>
                    <Text style={styles.locationDetailValue}>
                      {formatDateTime(trip.lastLocation.ts)}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.locationActions}>
                  <TouchableOpacity 
                    style={styles.locationActionButton}
                    onPress={loadTripDetails}
                  >
                    <Text style={styles.locationActionText}>Refresh Location</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}

        </View>
      </ScrollView>

      {/* Floating Refresh Button */}
      <TouchableOpacity 
        style={styles.floatingRefreshButton}
        onPress={loadTripDetails}
      >
        <Text style={styles.floatingButtonText}>↻</Text>
      </TouchableOpacity>

      {/* Sticky Action Bar */}
      <View style={styles.actionBar}>
        <TouchableOpacity 
          style={[styles.quickActionButton, styles.messageActionButton]}
          onPress={() => setMessageModalVisible(true)}
        >
          <Text style={styles.quickActionText}>💬 Message</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.quickActionButton, styles.statusActionButton]}
          onPress={() => setStatusModalVisible(true)}
        >
          <Text style={styles.quickActionText}>📊 Status</Text>
        </TouchableOpacity>
        
        {trip.status === 'pending' && (
          <TouchableOpacity 
            style={[styles.quickActionButton, styles.startActionButton]}
            onPress={handleStartTrip}
          >
            <Text style={styles.quickActionText}>▶️ Start</Text>
          </TouchableOpacity>
        )}
        
        {(trip.status === 'in_transit' || trip.status === 'pending') && (
          <TouchableOpacity 
            style={[styles.quickActionButton, styles.endActionButton]}
            onPress={handleEndTrip}
          >
            <Text style={styles.quickActionText}>⏹️ End</Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal visible={messageModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Send Message</Text>
            
            <TextInput
              style={[styles.input, styles.messageInput]}
              placeholder="Enter your message..."
              value={newMessage}
              onChangeText={setNewMessage}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setMessageModalVisible(false);
                  setNewMessage('');
                }}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.sendButton]}
                onPress={handleSendMessage}
              >
                <Text style={styles.buttonText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={statusModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Status</Text>
            
            {statusOptions.map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusOption,
                  selectedStatus === status && styles.selectedStatusOption,
                ]}
                onPress={() => setSelectedStatus(status)}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    selectedStatus === status && styles.selectedStatusOptionText,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            ))}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setStatusModalVisible(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.updateButton]}
                onPress={handleUpdateStatus}
              >
                <Text style={styles.buttonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Location Details Modal */}
      <Modal 
        visible={showFullScreenMap} 
        animationType="slide"
        transparent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.locationModalContent}>
            <View style={styles.locationModalHeader}>
              <Text style={styles.locationModalTitle}>Location Details</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowFullScreenMap(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {trip?.lastLocation && (
              <View style={styles.locationModalBody}>
                <View style={styles.coordinatesBig}>
                  <Text style={styles.coordinatesTitle}>GPS Coordinates</Text>
                  <TouchableOpacity onPress={() => handleCopyLink(`${trip.lastLocation!.lat},${trip.lastLocation!.lng}`, 'Location')}>
                    <Text style={styles.coordinatesTextBig}>
                      {trip.lastLocation.lat.toFixed(6)}, {trip.lastLocation.lng.toFixed(6)}
                    </Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.locationStats}>
                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>📊 Accuracy</Text>
                    <Text style={styles.statValue}>{trip.lastLocation.accuracy} meters</Text>
                  </View>
                  
                  {trip.lastLocation.speed && (
                    <View style={styles.statRow}>
                      <Text style={styles.statLabel}>⚡ Speed</Text>
                      <Text style={styles.statValue}>{trip.lastLocation.speed} km/h</Text>
                    </View>
                  )}
                  
                  {trip.lastLocation.heading && (
                    <View style={styles.statRow}>
                      <Text style={styles.statLabel}>🧭 Direction</Text>
                      <Text style={styles.statValue}>{trip.lastLocation.heading}°</Text>
                    </View>
                  )}
                  
                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>🕒 Last Updated</Text>
                    <Text style={styles.statValue}>
                      {formatDateTime(trip.lastLocation.ts)}
                    </Text>
                  </View>
                </View>
                
                <TouchableOpacity 
                  style={styles.refreshLocationButtonBig}
                  onPress={() => {
                    loadTripDetails();
                    setShowFullScreenMap(false);
                  }}
                >
                  <Text style={styles.refreshLocationTextBig}>Refresh Location</Text>
                </TouchableOpacity>
              </View>
            )}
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Space for action bar
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  value: {
    fontSize: 16,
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
  locationSection: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  locationDetails: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  locationTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  linkActions: {
    flexDirection: 'row',
    gap: 8,
  },
  linkButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  linkButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  linkUrl: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    fontFamily: 'monospace',
  },
  actionButton: {
    backgroundColor: '#007bff',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  endButton: {
    backgroundColor: '#dc3545',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
    fontWeight: '600',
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
  messageInput: {
    height: 100,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#6c757d',
  },
  sendButton: {
    backgroundColor: '#28a745',
  },
  updateButton: {
    backgroundColor: '#007bff',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  statusOption: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#f8f9fa',
  },
  selectedStatusOption: {
    backgroundColor: '#007bff',
  },
  statusOptionText: {
    fontSize: 16,
    textTransform: 'capitalize',
    textAlign: 'center',
    color: '#333',
  },
  selectedStatusOptionText: {
    color: '#fff',
    fontWeight: '600',
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 24, // Safe area padding
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  quickActionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 70,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  messageActionButton: {
    backgroundColor: '#17a2b8',
  },
  statusActionButton: {
    backgroundColor: '#ffc107',
  },
  startActionButton: {
    backgroundColor: '#28a745',
  },
  endActionButton: {
    backgroundColor: '#dc3545',
  },
  quickActionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  editIndicator: {
    fontSize: 10,
  },
  copyButton: {
    backgroundColor: '#6f42c1',
  },
  shareButton: {
    backgroundColor: '#fd7e14',
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refreshLocationButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  locationCoords: {
    textDecorationLine: 'underline',
    color: '#007bff',
  },
  floatingRefreshButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  floatingButtonText: {
    fontSize: 20,
  },
  locationDisplayCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  coordinatesContainer: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007bff',
  },
  coordinatesLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  coordinatesValue: {
    fontSize: 16,
    fontFamily: 'monospace',
    color: '#333',
    fontWeight: '600',
  },
  copyHint: {
    fontSize: 10,
    color: '#007bff',
    marginTop: 4,
  },
  locationDetails: {
    marginBottom: 16,
  },
  locationDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  locationDetailLabel: {
    fontSize: 14,
    color: '#666',
  },
  locationDetailValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  locationActions: {
    alignItems: 'center',
  },
  locationActionButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  locationActionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  locationModalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    margin: 20,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  locationModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  locationModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#666',
  },
  locationModalBody: {
    padding: 20,
  },
  coordinatesBig: {
    alignItems: 'center',
    marginBottom: 24,
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
  },
  coordinatesTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  coordinatesTextBig: {
    fontSize: 20,
    fontFamily: 'monospace',
    color: '#007bff',
    fontWeight: '600',
  },
  locationStats: {
    marginBottom: 24,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  refreshLocationButtonBig: {
    backgroundColor: '#007bff',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  refreshLocationTextBig: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  fullScreenMapButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  fullScreenMapText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  mapContainer: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapOverlayText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  locationInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  locationInfoText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'monospace',
  },
  locationInfoTime: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  fullScreenMapContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  fullScreenMapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60, // Safe area
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  fullScreenMapTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 60, // Same width as back button for centering
  },
  fullScreenMap: {
    flex: 1,
  },
  fullScreenMapInfo: {
    position: 'absolute',
    bottom: 40,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  fullScreenMapStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  mapStat: {
    alignItems: 'center',
  },
  mapStatLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  mapStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
});