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
} from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';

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
    <ScrollView style={styles.container}>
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
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}>
                <Text style={styles.statusText}>{trip.status}</Text>
              </View>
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
                <Text style={styles.label}>Last Location:</Text>
                <Text style={styles.value}>
                  {trip.lastLocation.lat.toFixed(6)}, {trip.lastLocation.lng.toFixed(6)}
                </Text>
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
                  style={styles.linkButton}
                  onPress={() => handleCopyLink(trip.linkPublic, 'Public')}
                >
                  <Text style={styles.linkButtonText}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.linkButton}
                  onPress={() => handleShareLink(trip.linkPublic, 'Public')}
                >
                  <Text style={styles.linkButtonText}>Share</Text>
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
                  style={styles.linkButton}
                  onPress={() => handleCopyLink(trip.linkSecure, 'Secure')}
                >
                  <Text style={styles.linkButtonText}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.linkButton}
                  onPress={() => handleShareLink(trip.linkSecure, 'Secure')}
                >
                  <Text style={styles.linkButtonText}>Share</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.linkUrl} numberOfLines={1}>
              {trip.linkSecure}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions</Text>
          <View style={styles.card}>
            {trip.status === 'pending' && (
              <TouchableOpacity style={styles.actionButton} onPress={handleStartTrip}>
                <Text style={styles.actionButtonText}>Start Trip</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setStatusModalVisible(true)}
            >
              <Text style={styles.actionButtonText}>Update Status</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setMessageModalVisible(true)}
            >
              <Text style={styles.actionButtonText}>Send Message</Text>
            </TouchableOpacity>

            {(trip.status === 'in_transit' || trip.status === 'pending') && (
              <TouchableOpacity
                style={[styles.actionButton, styles.endButton]}
                onPress={handleEndTrip}
              >
                <Text style={styles.actionButtonText}>End Trip</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
    fontWeight: 'bold',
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
});