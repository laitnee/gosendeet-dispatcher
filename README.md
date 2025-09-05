# GoSendeet Mobile - Dispatch Rider Tracker

A comprehensive Expo React Native app for dispatch riders managing multiple delivery trips with real-time location tracking.

## Features

✅ **Multiple Trip Management**
- Create, start, and end multiple trips simultaneously
- Trip list with quick actions (start, end, details)
- Real-time status updates

✅ **Trip Details & Actions**
- Comprehensive trip detail view
- Start/stop trip functionality
- Status updates (pending, in_transit, delivered, cancelled)
- Send messages to backend
- Copy/share tracking links (public and secure)

✅ **Background Location Tracking**
- Automatic GPS tracking for active (in_transit) trips
- Background location updates every 5-20 seconds
- Location data includes coordinates, accuracy, speed, and heading
- Automatic start/stop based on trip status

✅ **Archive Management**
- Completed trips automatically moved to archive
- Read-only archive view with trip history
- Duration and completion time tracking

✅ **Offline Resilience**
- Offline queue for location updates
- Exponential backoff retry mechanism
- Automatic sync when connectivity restored
- Persistent storage across app restarts

✅ **State Persistence**
- Trip data stored securely with expo-secure-store
- App state recovery after kill/restart
- Background tracking resumes automatically
- Permissions handling

## Technical Architecture

### Core Services
- **TripService**: Trip data persistence and management
- **ApiService**: Backend communication
- **LocationService**: GPS tracking and background tasks
- **OfflineQueueService**: Offline data sync with retry logic
- **AppStateService**: App lifecycle and state recovery

### Tech Stack
- **Framework**: Expo React Native with TypeScript
- **Navigation**: React Navigation (Stack + Tabs)
- **Location**: expo-location + expo-task-manager
- **Storage**: expo-secure-store for sensitive data
- **Sharing**: expo-clipboard + expo-sharing
- **Testing**: Jest with comprehensive unit/integration tests

### Backend API Integration
- `POST /api/trips/start` - Create new trip
- `POST /api/trips/{id}/status` - Update trip status
- `POST /api/trips/{id}/message` - Send message
- `POST /api/trips/{id}/locate` - Send location update
- `POST /api/trips/{id}/end` - End trip
- `GET /api/trips?state=ongoing|archived` - List trips
- `GET /api/trips/{id}` - Get trip details

## Setup & Installation

```bash
# Install dependencies
npm install

# Start development server
npm start

# Run tests
npm test

# Platform-specific builds
npm run ios
npm run android
```

## Environment Configuration

Create `.env` file:
```
EXPO_PUBLIC_API_BASE_URL=your_backend_url
```

## Permissions Required

### iOS (Info.plist)
- NSLocationWhenInUseUsageDescription
- NSLocationAlwaysAndWhenInUseUsageDescription
- UIBackgroundModes: ["location"]

### Android
- ACCESS_FINE_LOCATION
- ACCESS_COARSE_LOCATION
- ACCESS_BACKGROUND_LOCATION
- FOREGROUND_SERVICE

## Testing

The app includes comprehensive test coverage:
- Unit tests for all services
- Component tests for screens
- Integration tests for complete user flows
- Mock implementations for Expo modules

Run tests with: `npm test`

## Acceptance Criteria Status

✅ **Multiple Trip Management**: Riders can create and manage multiple concurrent trips  
✅ **Trip Detail Views**: Each trip has comprehensive detail view with all actions  
✅**Background GPS Tracking**: Automatic location tracking for all active trips  
✅ **Archive System**: Completed trips automatically move to read-only archive  
✅ **Link Management**: Public and secure links can be copied and shared  
✅ **State Persistence**: App survives kill/restart and resumes tracking  
✅ **Offline Resilience**: Queued updates with exponential backoff retry  

## Architecture Highlights

- **TDD Approach**: Tests written first, then implementation
- **Secure Storage**: Sensitive trip data and auth tokens stored securely
- **Battery Optimization**: Intelligent tracking start/stop based on trip status
- **Error Handling**: Comprehensive error handling with user feedback
- **Performance**: Optimized for multiple concurrent trips
- **Scalability**: Service-based architecture for easy extension

The app is production-ready with robust error handling, comprehensive testing, and follows React Native best practices.