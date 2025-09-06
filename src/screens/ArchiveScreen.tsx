import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { Trip, RootStackParamList } from '../types';
import TripService from '../services/TripService';

type NavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

export default function ArchiveScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation<NavigationProp>();

  const loadArchivedTrips = useCallback(async () => {
    try {
      setLoading(true);
      const archivedTrips = await TripService.getArchivedTrips();
      setTrips(archivedTrips.sort((a, b) => b.lastUpdate.getTime() - a.lastUpdate.getTime()));
    } catch (error) {
      console.error('Error loading archived trips:', error);
      Alert.alert('Error', 'Failed to load archived trips');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadArchivedTrips();
    }, [loadArchivedTrips])
  );

  const handleViewDetails = (trip: Trip) => {
    navigation.navigate('TripDetail', { tripId: trip.tripId });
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

  const formatDuration = (startDate: Date, endDate: Date) => {
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < 1) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes}m`;
    } else if (diffHours < 24) {
      return `${Math.floor(diffHours)}h ${Math.floor((diffHours % 1) * 60)}m`;
    } else {
      const diffDays = Math.floor(diffHours / 24);
      const remainingHours = Math.floor(diffHours % 24);
      return `${diffDays}d ${remainingHours}h`;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return '#28a745';
      case 'cancelled':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const renderStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <View style={styles.checkIcon} />;
      case 'cancelled':
        return (
          <View style={styles.crossContainer}>
            <View style={[styles.crossLine, styles.crossLine1]} />
            <View style={[styles.crossLine, styles.crossLine2]} />
          </View>
        );
      default:
        return <View style={styles.unknownIcon} />;
    }
  };

  const renderTripItem = ({ item: trip }: { item: Trip }) => (
    <TouchableOpacity
      style={styles.tripItem}
      onPress={() => handleViewDetails(trip)}
    >
      <View style={styles.tripHeader}>
        <View style={styles.leftHeader}>
          <Text style={styles.parcelId}>{trip.parcelId}</Text>
          {trip.destination && (
            <Text style={styles.destination} numberOfLines={1}>
              → {trip.destination}
            </Text>
          )}
        </View>
        
        <View style={[styles.statusBadge, { borderColor: getStatusColor(trip.status) }]}>
          {renderStatusIcon(trip.status)}
          <Text style={[styles.statusText, { color: getStatusColor(trip.status) }]}>{trip.status}</Text>
        </View>
      </View>
      
      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Completed:</Text>
          <Text style={styles.detailValue}>
            {formatDateTime(trip.lastUpdate)}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Duration:</Text>
          <Text style={styles.detailValue}>
            {formatDuration(trip.createdAt, trip.lastUpdate)}
          </Text>
        </View>
      </View>

      <View style={styles.viewDetailsButton}>
        <View style={styles.arrowIcon} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Archived Trips</Text>
        <Text style={styles.subtitle}>
          {trips.length} completed trip{trips.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <FlatList
        data={trips}
        keyExtractor={(item) => item.tripId}
        renderItem={renderTripItem}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadArchivedTrips} />}
        contentContainerStyle={trips.length === 0 ? styles.emptyContainer : styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <View style={styles.emptyBoxIcon} />
            </View>
            <Text style={styles.emptyText}>No archived trips</Text>
            <Text style={styles.emptySubtext}>
              Completed trips will appear here automatically
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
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
  listContainer: {
    padding: 16,
  },
  tripItem: {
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
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  leftHeader: {
    flex: 1,
    marginRight: 12,
  },
  parcelId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  destination: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  checkIcon: {
    width: 8,
    height: 8,
    backgroundColor: '#28a745',
    borderRadius: 4,
    marginRight: 6,
  },
  crossContainer: {
    width: 8,
    height: 8,
    marginRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crossLine: {
    position: 'absolute',
    width: 8,
    height: 1,
    backgroundColor: '#dc3545',
  },
  crossLine1: {
    transform: [{ rotate: '45deg' }],
  },
  crossLine2: {
    transform: [{ rotate: '-45deg' }],
  },
  unknownIcon: {
    width: 8,
    height: 8,
    backgroundColor: '#6c757d',
    borderRadius: 1,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  tripDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
  },
  viewDetailsButton: {
    alignItems: 'flex-end',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  arrowIcon: {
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
  emptyBoxIcon: {
    width: 32,
    height: 24,
    borderWidth: 2,
    borderColor: '#ccc',
    borderRadius: 2,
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