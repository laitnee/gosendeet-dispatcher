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

import { Trip, RootStackParamList, TripStatus } from '../types';
import TripService from '../services/TripService';
import ApiService from '../services/ApiService';
import LocationService from '../services/LocationService';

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

  const getValidStatusOptions = (currentStatus: TripStatus): TripStatus[] => {
    const validTransitions: Record<TripStatus, TripStatus[]> = {
      pending: ['pending', 'in_transit', 'cancelled'],
      in_transit: ['in_transit', 'delivered', 'cancelled'],
      delivered: ['delivered'], // Terminal state
      cancelled: ['cancelled'], // Terminal state
    };
    return validTransitions[currentStatus] || [];
  };

  const statusOptions = trip ? getValidStatusOptions(trip.status) : [];
  
  const presetMessages = [
    'Package picked up and on the way',
    'Delayed due to traffic, arriving soon',
    'Package out for delivery',
    'Delivery attempted, will retry',
    'Package delivered successfully'
  ];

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

  const handleEndTrip = async () => {
    if (!trip) return;
    Alert.alert(
      '⚠️ End Trip', 
      'This action will permanently end the trip and mark it as delivered. This cannot be undone.\n\nAre you sure you want to continue?', 
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, End Trip',
          style: 'destructive',
          onPress: async () => {
            try {
              await ApiService.endTrip(trip.tripId, trip.authToken);
              await TripService.updateTrip(trip.tripId, { status: 'delivered' });
              loadTripDetails();
              Alert.alert('✅ Trip Completed', 'The trip has been successfully ended and marked as delivered.');
            } catch (error) {
              console.error('Error ending trip:', error);
              Alert.alert('❌ Error', 'Failed to end trip. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleUpdateStatus = async () => {
    if (!trip) return;
    
    const statusMessages = {
      pending: '📦 Status updated to Pending - Ready to start',
      in_transit: '🚛 Status updated to In Transit - Package is on the way',
      delivered: '✅ Status updated to Delivered - Package successfully delivered',
      cancelled: '❌ Status updated to Cancelled - Trip has been cancelled'
    };

    try {
      await ApiService.updateTripStatus(trip.tripId, trip.authToken, selectedStatus);
      await TripService.updateTripStatus(trip.tripId, selectedStatus);
      
      // Automatically manage location tracking based on status change
      if (selectedStatus === 'in_transit') {
        await LocationService.resumeTrackingIfNeeded();
      } else if (selectedStatus === 'delivered' || selectedStatus === 'cancelled') {
        await LocationService.resumeTrackingIfNeeded(); // Will stop if no more in_transit trips
      }
      
      setStatusModalVisible(false);
      loadTripDetails();
      
      Alert.alert(
        '🎉 Status Updated!', 
        statusMessages[selectedStatus],
        [{ text: 'Great!', style: 'default' }]
      );
    } catch (error) {
      console.error('Error updating status:', error);
      Alert.alert('❌ Update Failed', 'Failed to update trip status. Please try again.');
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

  const handleCopyLink = async (link: string, type: string) => {
    try {
      await Clipboard.setStringAsync(link);
      Alert.alert('Copied', `${type} link copied to clipboard`);
    } catch (error) {
      Alert.alert('Error', 'Failed to copy link');
    }
  };

  const handleShareLink = async (link: string, type: string) => {
    try {
      await Share.share({
        message: `${type} tracking link: ${link}`,
        title: `Trip ${trip?.parcelId} - ${type} Link`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#ffc107';
      case 'in_transit': return '#007bff';
      case 'delivered': return '#28a745';
      case 'cancelled': return '#dc3545';
      default: return '#6c757d';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading trip details...</Text>
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Trip not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Enhanced Header with Status Display */}
        <View style={styles.enhancedHeader}>
          <View style={styles.headerTop}>
            <View style={styles.parcelInfo}>
              <Text style={styles.parcelId}>{trip.parcelId}</Text>
              {trip.destination && (
                <Text style={styles.headerDestination}>📍 {trip.destination}</Text>
              )}
            </View>
            <TouchableOpacity 
              style={styles.shareButton}
              onPress={() => handleShareLink(trip.linkPublic, 'Public')}
            >
              <View style={styles.shareIcon}>
                <View style={styles.shareArrow} />
                <View style={styles.shareCircle} />
                <View style={styles.shareCircle2} />
                <View style={styles.shareCircle3} />
              </View>
              <Text style={styles.shareButtonText}>Share</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={[styles.enhancedStatusCard, { backgroundColor: getStatusColor(trip.status) }]}
            onPress={() => setStatusModalVisible(true)}
          >
            <View style={styles.statusCardContent}>
              <View style={styles.statusLeftSection}>
                <View style={styles.statusIconLarge}>
                  {trip.status === 'pending' && <Text style={styles.statusEmoji}>⏳</Text>}
                  {trip.status === 'in_transit' && <Text style={styles.statusEmoji}>🚛</Text>}
                  {trip.status === 'delivered' && <Text style={styles.statusEmoji}>✅</Text>}
                  {trip.status === 'cancelled' && <Text style={styles.statusEmoji}>❌</Text>}
                </View>
                <View style={styles.statusTextSection}>
                  <Text style={styles.statusTitleLarge}>
                    {trip.status === 'pending' && 'Ready to Start'}
                    {trip.status === 'in_transit' && 'En Route'}
                    {trip.status === 'delivered' && 'Delivered'}
                    {trip.status === 'cancelled' && 'Cancelled'}
                  </Text>
                  <Text style={styles.statusSubtitle}>
                    {trip.status === 'pending' && 'Trip is ready to begin'}
                    {trip.status === 'in_transit' && 'Package is on the way'}
                    {trip.status === 'delivered' && 'Successfully completed'}
                    {trip.status === 'cancelled' && 'Trip was cancelled'}
                  </Text>
                </View>
              </View>
              <View style={styles.statusRightSection}>
                <View style={styles.updateStatusButton}>
                  <Text style={styles.updateStatusText}>Update</Text>
                  <View style={styles.updateArrow} />
                </View>
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.statusTimeline}>
            <View style={styles.timelineInfo}>
              <Text style={styles.timelineLabel}>Last Updated</Text>
              <Text style={styles.timelineTime}>{formatDateTime(trip.lastUpdate)}</Text>
            </View>
            {trip.status === 'in_transit' && trip.lastLocation && (
              <TouchableOpacity 
                style={styles.liveLocationBadge}
                onPress={() => handleCopyLink(`${trip.lastLocation!.lat},${trip.lastLocation!.lng}`, 'Live Location')}
              >
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Live</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Trip Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Trip ID</Text>
            <Text style={styles.infoValue}>{trip.tripId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Created</Text>
            <Text style={styles.infoValue}>{formatDateTime(trip.createdAt)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Public Link</Text>
            <TouchableOpacity onPress={() => handleCopyLink(trip.linkPublic, 'Public')}>
              <Text style={styles.linkValue}>📋 Copy Public Link</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Secure Link</Text>
            <TouchableOpacity onPress={() => handleCopyLink(trip.linkSecure, 'Secure')}>
              <Text style={styles.linkValue}>🔒 Copy Secure Link</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Location */}
        {trip.lastLocation && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Current Location</Text>
              <TouchableOpacity 
                style={styles.refreshButton}
                onPress={loadTripDetails}
              >
                <Text style={styles.refreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity 
              style={styles.locationCard}
              onPress={() => handleCopyLink(`${trip.lastLocation!.lat},${trip.lastLocation!.lng}`, 'Location')}
            >
              <Text style={styles.coordinates}>
                {trip.lastLocation.lat.toFixed(6)}, {trip.lastLocation.lng.toFixed(6)}
              </Text>
              <Text style={styles.copyHint}>Tap to copy coordinates</Text>
              <Text style={styles.locationMeta}>
                Accuracy: {trip.lastLocation.accuracy}m
                {trip.lastLocation.speed && ` • Speed: ${trip.lastLocation.speed}km/h`}
              </Text>
              <Text style={styles.locationTime}>
                {formatDateTime(trip.lastLocation.ts)}
              </Text>
            </TouchableOpacity>
          </View>
        )}


        {/* Status Updates Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Status Updates</Text>
            <TouchableOpacity 
              style={styles.addUpdateButton}
              onPress={() => setMessageModalVisible(true)}
            >
              <Text style={styles.addUpdateButtonText}>+ Add Update</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.updatesContainer}>
            <View style={styles.statusUpdateItem}>
              <View style={styles.updateIconContainer}>
                <View style={[styles.statusUpdateIcon, { backgroundColor: '#28a745' }]} />
              </View>
              <View style={styles.updateContent}>
                <Text style={styles.updateTitle}>Trip Started</Text>
                <Text style={styles.updateText}>Location tracking enabled and trip initiated</Text>
                <Text style={styles.updateTime}>
                  {formatDateTime(trip.createdAt)}
                </Text>
              </View>
            </View>
            
            {trip.status === 'in_transit' && (
              <View style={[styles.statusUpdateItem, styles.activeUpdate]}>
                <View style={styles.updateIconContainer}>
                  <View style={[styles.statusUpdateIcon, { backgroundColor: '#007bff' }]} />
                  <View style={styles.updatePulse} />
                </View>
                <View style={styles.updateContent}>
                  <Text style={styles.updateTitle}>Package En Route</Text>
                  <Text style={styles.updateText}>Package is actively being delivered to destination</Text>
                  <Text style={styles.updateTime}>
                    {formatDateTime(trip.lastUpdate)}
                  </Text>
                </View>
              </View>
            )}

            {trip.status === 'delivered' && (
              <View style={styles.statusUpdateItem}>
                <View style={styles.updateIconContainer}>
                  <View style={[styles.statusUpdateIcon, { backgroundColor: '#28a745' }]} />
                  <View style={styles.completedCheckmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                </View>
                <View style={styles.updateContent}>
                  <Text style={styles.updateTitle}>Delivery Completed</Text>
                  <Text style={styles.updateText}>Package successfully delivered to destination</Text>
                  <Text style={styles.updateTime}>
                    {formatDateTime(trip.lastUpdate)}
                  </Text>
                </View>
              </View>
            )}

            {trip.status === 'cancelled' && (
              <View style={styles.statusUpdateItem}>
                <View style={styles.updateIconContainer}>
                  <View style={[styles.statusUpdateIcon, { backgroundColor: '#dc3545' }]} />
                  <View style={styles.cancelledX}>
                    <Text style={styles.cancelledText}>×</Text>
                  </View>
                </View>
                <View style={styles.updateContent}>
                  <Text style={styles.updateTitle}>Trip Cancelled</Text>
                  <Text style={styles.updateText}>Trip was cancelled and will not be delivered</Text>
                  <Text style={styles.updateTime}>
                    {formatDateTime(trip.lastUpdate)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Add extra padding for fixed action bar */}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Message Modal */}
      <Modal visible={messageModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Send Update Message</Text>
            
            {/* Custom Message Input */}
            <Text style={styles.customLabel}>Message:</Text>
            <TextInput
              style={styles.messageInput}
              placeholder="Enter your message..."
              value={newMessage}
              onChangeText={setNewMessage}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            
            {/* Preset Messages */}
            <Text style={styles.presetLabel}>Quick Messages:</Text>
            <View style={styles.presetContainer}>
              {presetMessages.map((message, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.presetMessage,
                    newMessage === message && styles.presetMessageSelected
                  ]}
                  onPress={() => setNewMessage(message)}
                >
                  <Text style={[
                    styles.presetMessageText,
                    newMessage === message && styles.presetMessageTextSelected
                  ]}>
                    {message}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setMessageModalVisible(false);
                  setNewMessage('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sendButton}
                onPress={handleSendMessage}
              >
                <Text style={styles.sendButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Status Modal */}
      <Modal visible={statusModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Status</Text>
            {statusOptions.map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusOption,
                  selectedStatus === status && styles.statusOptionSelected
                ]}
                onPress={() => setSelectedStatus(status)}
              >
                <Text style={[
                  styles.statusOptionText,
                  selectedStatus === status && styles.statusOptionTextSelected
                ]}>
                  {status}
                </Text>
              </TouchableOpacity>
            ))}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setStatusModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sendButton}
                onPress={handleUpdateStatus}
              >
                <Text style={styles.sendButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Fixed Bottom Action Bar */}
      <View style={styles.fixedActionBar}>
        {trip.status === 'pending' && (
          <>
            <TouchableOpacity 
              style={[styles.fixedActionButton, styles.updateStatusButtonFixed]}
              onPress={() => setMessageModalVisible(true)}
            >
              <Text style={[styles.fixedActionButtonText, styles.updateStatusButtonText]}>Send Update</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.fixedActionButton, styles.startButton]}
              onPress={handleStartTrip}
            >
              <Text style={styles.fixedActionButtonText}>Start Trip</Text>
            </TouchableOpacity>
          </>
        )}
        
        {trip.status === 'in_transit' && (
          <>
            <TouchableOpacity 
              style={[styles.fixedActionButton, styles.updateStatusButtonFixed]}
              onPress={() => setMessageModalVisible(true)}
            >
              <Text style={[styles.fixedActionButtonText, styles.updateStatusButtonText]}>Send Update</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.fixedActionButton, styles.endButton]}
              onPress={handleEndTrip}
            >
              <Text style={[styles.fixedActionButtonText, styles.endButtonText]}>End Trip</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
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
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#dc3545',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 8,
  },
  parcelId: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 4,
    backgroundColor: 'transparent',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  tapToUpdate: {
    fontSize: 9,
    color: '#666',
    marginTop: 2,
    textAlign: 'center',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  refreshButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    backgroundColor: 'transparent',
  },
  refreshButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  locationCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
  },
  coordinates: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    fontFamily: 'monospace',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  copyHint: {
    fontSize: 13,
    color: '#007bff',
    marginBottom: 12,
    fontWeight: '500',
  },
  locationMeta: {
    fontSize: 15,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
  locationTime: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500',
  },
  actionButton: {
    backgroundColor: '#000',
    paddingVertical: 12,
    borderRadius: 4,
    alignItems: 'center',
    marginBottom: 8,
  },
  startButton: {
    backgroundColor: '#28a745',
  },
  endButton: {
    backgroundColor: '#dc3545',
    borderWidth: 2,
    borderColor: '#b52d3a',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  endButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 17,
  },
  linkRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  linkButton: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  linkButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#333',
  },
  messageInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    padding: 12,
    minHeight: 100,
    fontSize: 16,
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  sendButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#000',
    borderRadius: 4,
    alignItems: 'center',
  },
  sendButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  statusOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statusOptionSelected: {
    backgroundColor: '#f8f9fa',
  },
  statusOptionText: {
    fontSize: 16,
    color: '#333',
    textTransform: 'capitalize',
  },
  statusOptionTextSelected: {
    fontWeight: '600',
  },
  addMessageButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  addMessageButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  messagesContainer: {
    marginTop: 8,
  },
  messageItem: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#007bff',
  },
  messageText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  messageTime: {
    fontSize: 11,
    color: '#666',
  },
  fixedActionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  fixedActionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fixedActionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  shareIcon: {
    width: 16,
    height: 16,
    marginRight: 6,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareArrow: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#fff',
    top: 2,
    zIndex: 2,
  },
  shareCircle: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff',
    top: 8,
    left: 2,
  },
  shareCircle2: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff',
    top: 8,
    right: 2,
  },
  shareCircle3: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff',
    bottom: 2,
    left: 6.5,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statusContent: {
    flex: 1,
  },
  statusUpdateHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  editIcon: {
    width: 8,
    height: 8,
    borderRadius: 1,
    backgroundColor: '#666',
    marginRight: 4,
  },
  statusArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: '#666',
    borderTopWidth: 4,
    borderTopColor: 'transparent',
    borderBottomWidth: 4,
    borderBottomColor: 'transparent',
    marginLeft: 8,
  },
  // Enhanced In Transit Status UX Styles
  transitStatusCard: {
    backgroundColor: '#e8f4fd',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#007bff',
    shadowColor: '#007bff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  transitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  transitIcon: {
    width: 32,
    height: 20,
    marginRight: 12,
    position: 'relative',
  },
  transitTruck: {
    width: 20,
    height: 12,
    backgroundColor: '#007bff',
    borderRadius: 2,
    position: 'absolute',
    top: 0,
  },
  transitWheel1: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#333',
    position: 'absolute',
    bottom: 0,
    left: 2,
  },
  transitWheel2: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#333',
    position: 'absolute',
    bottom: 0,
    right: 2,
  },
  transitInfo: {
    flex: 1,
  },
  transitTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007bff',
    marginBottom: 2,
  },
  transitSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  transitPulse: {
    width: 20,
    height: 20,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseOuter: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 123, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 123, 255, 0.3)',
  },
  pulseInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007bff',
  },
  transitLocationCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e3f2fd',
  },
  transitLocationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  transitLocationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007bff',
  },
  transitLocationUpdate: {
    fontSize: 11,
    color: '#666',
  },
  transitCoordinates: {
    fontSize: 18,
    fontWeight: '500',
    color: '#333',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  transitSpeedCard: {
    alignSelf: 'flex-start',
    backgroundColor: '#28a745',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  transitSpeed: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  transitTapHint: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  transitActions: {
    flexDirection: 'row',
    gap: 12,
  },
  transitRefreshButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007bff',
    paddingVertical: 12,
    borderRadius: 8,
  },
  refreshIconAnimated: {
    width: 16,
    height: 16,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 8,
    borderTopColor: 'transparent',
    marginRight: 8,
  },
  transitRefreshText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  transitMessageButton: {
    flex: 1,
    backgroundColor: '#28a745',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transitMessageText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  transitMessage: {
    borderLeftColor: '#007bff',
    backgroundColor: '#e8f4fd',
  },
  // Enhanced Status Update Styles
  addUpdateButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  addUpdateButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  updatesContainer: {
    marginTop: 8,
  },
  statusUpdateItem: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  activeUpdate: {
    backgroundColor: '#f0f8ff',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: -12,
    borderLeftWidth: 3,
    borderLeftColor: '#007bff',
  },
  updateIconContainer: {
    marginRight: 12,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusUpdateIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  updatePulse: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 123, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 123, 255, 0.3)',
  },
  completedCheckmark: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#28a745',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  cancelledX: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#dc3545',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelledText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  updateContent: {
    flex: 1,
  },
  updateTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  updateText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  updateTime: {
    fontSize: 12,
    color: '#999',
  },
  // Enhanced Header Styles
  enhancedHeader: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  parcelInfo: {
    flex: 1,
  },
  headerDestination: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  enhancedStatusCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  statusCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusLeftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIconLarge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  statusEmoji: {
    fontSize: 24,
  },
  statusTextSection: {
    flex: 1,
  },
  statusTitleLarge: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 2,
  },
  statusSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statusRightSection: {
    alignItems: 'center',
  },
  updateStatusButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  updateStatusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginRight: 6,
  },
  updateArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#fff',
    transform: [{ rotate: '90deg' }],
  },
  statusTimeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  timelineInfo: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  timelineTime: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  liveLocationBadge: {
    backgroundColor: '#28a745',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
    marginRight: 4,
  },
  liveText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  linkValue: {
    fontSize: 14,
    color: '#007bff',
    fontWeight: '500',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  updateStatusButtonFixed: {
    backgroundColor: '#007bff',
  },
  updateStatusButtonText: {
    color: '#fff',
  },
  presetLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  customLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  presetContainer: {
    marginBottom: 16,
  },
  presetMessage: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 6,
    padding: 12,
    marginBottom: 8,
  },
  presetMessageSelected: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  presetMessageText: {
    fontSize: 14,
    color: '#666',
  },
  presetMessageTextSelected: {
    color: '#fff',
    fontWeight: '500',
  },
});