import * as SecureStore from 'expo-secure-store';
import ApiService from './ApiService';
import TripService from './TripService';
import { RETRY_CONFIG } from '../config';
import { OfflineLocationUpdate } from '../types';

class OfflineQueueService {
  private static readonly QUEUE_KEY = 'offline_queue';
  private static processingQueue = false;

  static async queueLocationUpdate(update: OfflineLocationUpdate): Promise<void> {
    try {
      const queue = await this.getQueue();
      
      const updateToQueue = {
        ...update,
        ts: update.ts.toISOString(),
        lastAttempt: update.lastAttempt?.toISOString(),
      };
      
      queue.push(updateToQueue);
      
      await SecureStore.setItemAsync(this.QUEUE_KEY, JSON.stringify(queue));
      console.log('Location update queued for offline retry');
      
      this.scheduleProcessing();
    } catch (error) {
      console.error('Error queuing location update:', error);
    }
  }

  static async processOfflineQueue(): Promise<void> {
    if (this.processingQueue) {
      console.log('Queue processing already in progress');
      return;
    }

    try {
      this.processingQueue = true;
      const queue = await this.getQueue();
      
      if (queue.length === 0) {
        return;
      }

      console.log(`Processing ${queue.length} queued location updates`);
      
      const updatedQueue: any[] = [];
      const now = new Date();

      for (const queuedUpdate of queue) {
        try {
          if (queuedUpdate.retryCount >= RETRY_CONFIG.MAX_RETRIES) {
            console.log(`Max retries exceeded for update ${queuedUpdate.tripId}, removing from queue`);
            continue;
          }

          if (this.shouldSkipUpdate(queuedUpdate, now)) {
            updatedQueue.push(queuedUpdate);
            continue;
          }

          const trip = await TripService.getTrip(queuedUpdate.tripId);
          if (!trip) {
            console.log(`Trip ${queuedUpdate.tripId} not found, removing from queue`);
            continue;
          }

          if (trip.status !== 'in_transit') {
            console.log(`Trip ${queuedUpdate.tripId} no longer in transit, removing from queue`);
            continue;
          }

          const locationUpdate = {
            lat: queuedUpdate.lat,
            lng: queuedUpdate.lng,
            accuracy: queuedUpdate.accuracy,
            speed: queuedUpdate.speed,
            heading: queuedUpdate.heading,
            ts: new Date(queuedUpdate.ts),
          };

          await ApiService.sendLocation(trip.tripId, trip.authToken, locationUpdate);
          console.log(`Successfully sent queued location update for trip ${trip.tripId}`);
          
        } catch (error) {
          console.error(`Failed to send queued update for trip ${queuedUpdate.tripId}:`, error);
          
          const updatedUpdate = {
            ...queuedUpdate,
            retryCount: queuedUpdate.retryCount + 1,
            lastAttempt: now.toISOString(),
          };
          
          updatedQueue.push(updatedUpdate);
        }
      }

      await SecureStore.setItemAsync(this.QUEUE_KEY, JSON.stringify(updatedQueue));
      
      if (updatedQueue.length > 0) {
        console.log(`${updatedQueue.length} updates remain in queue for retry`);
        this.scheduleProcessing();
      }
      
    } catch (error) {
      console.error('Error processing offline queue:', error);
    } finally {
      this.processingQueue = false;
    }
  }

  static async getQueueSize(): Promise<number> {
    try {
      const queue = await this.getQueue();
      return queue.length;
    } catch (error) {
      console.error('Error getting queue size:', error);
      return 0;
    }
  }

  static async clearQueue(): Promise<void> {
    try {
      await SecureStore.setItemAsync(this.QUEUE_KEY, '[]');
      console.log('Offline queue cleared');
    } catch (error) {
      console.error('Error clearing queue:', error);
    }
  }

  static startPeriodicProcessing(): ReturnType<typeof setInterval> {
    const interval = setInterval(async () => {
      const queueSize = await this.getQueueSize();
      if (queueSize > 0) {
        console.log(`Processing ${queueSize} items in offline queue`);
        await this.processOfflineQueue();
      }
    }, 30000); // Process every 30 seconds

    return interval;
  }

  private static async getQueue(): Promise<any[]> {
    try {
      const queueData = await SecureStore.getItemAsync(this.QUEUE_KEY);
      return queueData ? JSON.parse(queueData) : [];
    } catch (error) {
      console.error('Error getting queue:', error);
      return [];
    }
  }

  private static shouldSkipUpdate(queuedUpdate: any, now: Date): boolean {
    if (!queuedUpdate.lastAttempt) {
      return false;
    }

    const lastAttempt = new Date(queuedUpdate.lastAttempt);
    const delay = this.calculateRetryDelay(queuedUpdate.retryCount);
    const nextAttemptTime = new Date(lastAttempt.getTime() + delay);

    return now < nextAttemptTime;
  }

  private static calculateRetryDelay(retryCount: number): number {
    const baseDelay = RETRY_CONFIG.BASE_DELAY;
    const maxDelay = RETRY_CONFIG.MAX_DELAY;
    const jitterFactor = RETRY_CONFIG.JITTER_FACTOR;

    let delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
    
    const jitter = delay * jitterFactor * (Math.random() - 0.5);
    delay += jitter;
    
    return Math.max(delay, 0);
  }

  private static scheduleProcessing(): void {
    setTimeout(async () => {
      await this.processOfflineQueue();
    }, 5000);
  }
}

export default OfflineQueueService;