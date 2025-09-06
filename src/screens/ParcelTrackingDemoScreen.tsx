import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import MockParcelTrackingService, { ParcelTrackingData } from '../services/MockParcelTrackingService';

const ParcelTrackingDemoScreen: React.FC = () => {
  const [parcels, setParcels] = useState<ParcelTrackingData[]>([]);
  const [selectedParcel, setSelectedParcel] = useState<ParcelTrackingData | null>(null);
  const [masterUrl, setMasterUrl] = useState<string>('');
  const [inputUrl, setInputUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  
  // Form fields for creating new parcel
  const [recipientName, setRecipientName] = useState<string>('');
  const [recipientAddress, setRecipientAddress] = useState<string>('');

  useEffect(() => {
    initializeDemo();
  }, []);

  const initializeDemo = () => {
    MockParcelTrackingService.initialize();
    loadParcels();
  };

  const loadParcels = () => {
    const mockParcels = MockParcelTrackingService.getAllMockParcels();
    setParcels(mockParcels);
  };

  const generateMasterUrl = (parcelId: string) => {
    try {
      const url = MockParcelTrackingService.generateMasterTrackingUrl(parcelId);
      setMasterUrl(url);
      Alert.alert(
        'Master URL Generated',
        'A secure tracking URL has been generated. You can copy it to clipboard.',
        [
          { text: 'OK' },
          { text: 'Copy URL', onPress: () => copyToClipboard(url) }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to generate master URL');
    }
  };

  const trackParcelFromUrl = async () => {
    if (!inputUrl.trim()) {
      Alert.alert('Error', 'Please enter a tracking URL');
      return;
    }

    setLoading(true);
    try {
      const parcelData = await MockParcelTrackingService.fetchParcelTracking(inputUrl.trim());
      if (parcelData) {
        setSelectedParcel(parcelData);
        Alert.alert('Success', 'Parcel tracking data loaded successfully!');
      } else {
        Alert.alert('Error', 'Unable to fetch tracking data. URL may be invalid or expired.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch parcel tracking data');
    } finally {
      setLoading(false);
    }
  };

  const createDemoParcel = () => {
    if (!recipientName.trim() || !recipientAddress.trim()) {
      Alert.alert('Error', 'Please fill in recipient name and address');
      return;
    }

    try {
      const { parcel, masterUrl: newMasterUrl } = MockParcelTrackingService.createDemoParcel(
        recipientName.trim(),
        recipientAddress.trim()
      );
      
      loadParcels(); // Refresh the parcels list
      setMasterUrl(newMasterUrl);
      setRecipientName('');
      setRecipientAddress('');
      
      Alert.alert(
        'Demo Parcel Created',
        `New parcel created with ID: ${parcel.parcelId}`,
        [
          { text: 'OK' },
          { text: 'Copy Tracking URL', onPress: () => copyToClipboard(newMasterUrl) }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create demo parcel');
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert('Copied', 'URL copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy to clipboard');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    // Simulate refreshing tracking data
    if (selectedParcel && masterUrl) {
      const refreshedData = await MockParcelTrackingService.fetchParcelTracking(masterUrl);
      if (refreshedData) {
        setSelectedParcel(refreshedData);
      }
    }
    loadParcels();
    setRefreshing(false);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return '#4CAF50';
      case 'out_for_delivery': return '#FF9800';
      case 'in_transit': return '#2196F3';
      case 'pending': return '#9E9E9E';
      case 'exception': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer} edges={['top']}>
      <ScrollView 
        style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.title}>Parcel Tracking Demo</Text>
      
      {/* Create New Demo Parcel Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Create Demo Parcel</Text>
        <TextInput
          style={styles.input}
          placeholder="Recipient Name"
          value={recipientName}
          onChangeText={setRecipientName}
        />
        <TextInput
          style={styles.input}
          placeholder="Recipient Address"
          value={recipientAddress}
          onChangeText={setRecipientAddress}
          multiline
        />
        <TouchableOpacity style={styles.button} onPress={createDemoParcel}>
          <Text style={styles.buttonText}>Create Demo Parcel</Text>
        </TouchableOpacity>
      </View>

      {/* Existing Parcels Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Available Demo Parcels</Text>
        {parcels.map((parcel) => (
          <TouchableOpacity
            key={parcel.parcelId}
            style={styles.parcelItem}
            onPress={() => generateMasterUrl(parcel.parcelId)}
          >
            <View style={styles.parcelHeader}>
              <Text style={styles.parcelId}>{parcel.parcelId}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(parcel.status) }]}>
                <Text style={styles.statusText}>{parcel.status.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.parcelInfo}>To: {parcel.recipient.name}</Text>
            <Text style={styles.parcelInfo}>Tracking: {parcel.trackingNumber}</Text>
            <Text style={styles.parcelInfo}>Carrier: {parcel.carrier}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Master URL Display Section */}
      {masterUrl && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Generated Master Tracking URL</Text>
          <View style={styles.urlContainer}>
            <Text style={styles.urlText} numberOfLines={3}>{masterUrl}</Text>
            <TouchableOpacity 
              style={styles.copyButton} 
              onPress={() => copyToClipboard(masterUrl)}
            >
              <Text style={styles.copyButtonText}>Copy</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.urlInfo}>
            This URL contains a secure fingerprint and expires in 24 hours
          </Text>
        </View>
      )}

      {/* Track from URL Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Track from Master URL</Text>
        <TextInput
          style={styles.input}
          placeholder="Paste master tracking URL here..."
          value={inputUrl}
          onChangeText={setInputUrl}
          multiline
        />
        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]} 
          onPress={trackParcelFromUrl}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Track Parcel</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Tracking Results Section */}
      {selectedParcel && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tracking Details</Text>
          <View style={styles.trackingCard}>
            <View style={styles.trackingHeader}>
              <Text style={styles.trackingId}>{selectedParcel.parcelId}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedParcel.status) }]}>
                <Text style={styles.statusText}>{selectedParcel.status.toUpperCase()}</Text>
              </View>
            </View>
            
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>Tracking #: </Text>
              {selectedParcel.trackingNumber}
            </Text>
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>Carrier: </Text>
              {selectedParcel.carrier}
            </Text>
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>To: </Text>
              {selectedParcel.recipient.name}
            </Text>
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>Address: </Text>
              {selectedParcel.recipient.address}
            </Text>
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>Est. Delivery: </Text>
              {formatDate(selectedParcel.estimatedDelivery)}
            </Text>
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>Current Location: </Text>
              {selectedParcel.currentLocation.address}
            </Text>
            <Text style={styles.trackingInfo}>
              <Text style={styles.label}>Last Update: </Text>
              {formatDate(selectedParcel.currentLocation.timestamp)}
            </Text>

            <Text style={styles.eventsTitle}>Tracking History</Text>
            {selectedParcel.events.map((event, index) => (
              <View key={index} style={styles.eventItem}>
                <Text style={styles.eventDate}>{formatDate(event.timestamp)}</Text>
                <Text style={styles.eventLocation}>{event.location}</Text>
                <Text style={styles.eventDescription}>{event.description}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  button: {
    backgroundColor: '#000',
    padding: 14,
    borderRadius: 4,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
  parcelItem: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 4,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#fafafa',
  },
  parcelHeader: {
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
  parcelInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '500',
  },
  urlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  urlText: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    backgroundColor: '#f0f0f0',
    padding: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  copyButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 4,
  },
  copyButtonText: {
    color: '#333',
    fontSize: 12,
    fontWeight: '500',
  },
  urlInfo: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },
  trackingCard: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 4,
    padding: 12,
    backgroundColor: '#fafafa',
  },
  trackingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  trackingId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  trackingInfo: {
    fontSize: 14,
    marginBottom: 6,
    color: '#333',
  },
  label: {
    fontWeight: 'bold',
    color: '#555',
  },
  eventsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    color: '#333',
  },
  eventItem: {
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
    paddingLeft: 12,
    marginBottom: 12,
  },
  eventDate: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  eventLocation: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  eventDescription: {
    fontSize: 14,
    color: '#666',
  },
});

export default ParcelTrackingDemoScreen;