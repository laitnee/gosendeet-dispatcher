# Maps Setup Guide

This guide will help you set up Google Maps integration for the GoSendeet Mobile app.

## Prerequisites

1. Google Cloud Platform account
2. Google Maps API key with the following APIs enabled:
   - Maps SDK for Android
   - Maps SDK for iOS
   - Maps JavaScript API (for web)

## Step 1: Get Google Maps API Key

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - **Maps SDK for Android** (for Android devices)
   - **Maps SDK for iOS** (for iOS devices)
   - **Maps JavaScript API** (for Expo web)
4. Create an API key:
   - Go to "Credentials" in the left sidebar
   - Click "Create Credentials" → "API Key"
   - Copy the generated API key

## Step 2: Configure Environment Variables

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Add your Google Maps API key to the `.env` file:
   ```env
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_actual_api_key_here
   ```

## Step 3: Security (Recommended)

For production, restrict your API key:

1. In Google Cloud Console, go to "Credentials"
2. Click on your API key
3. Under "Application restrictions":
   - For Android: Choose "Android apps" and add your package name
   - For iOS: Choose "iOS apps" and add your bundle identifier
4. Under "API restrictions": Select "Restrict key" and choose only the APIs you need

## Step 4: Test the Setup

1. Restart your development server:
   ```bash
   npm start
   ```

2. Navigate to the "Live Map" tab in the app
3. You should see a Google Maps view with any active deliveries marked

## Features

### Map Overview Screen
- **Live Delivery Tracking**: See all active deliveries on a single map
- **Status-based Markers**: Color-coded pins based on delivery status
  - 🟡 Yellow: Pending
  - 🔵 Blue: In Transit  
  - 🟢 Green: Delivered
  - 🔴 Red: Cancelled
- **Statistics Display**: Quick stats for active, en route, and pending deliveries
- **Auto-fit Map**: Automatically adjusts view to show all delivery locations
- **Interactive Markers**: Tap markers for delivery details and quick navigation

### Trip Detail Screen Maps
- **Individual Tracking**: Focused map view for single delivery
- **Full-Screen Mode**: Expandable map with enhanced controls
- **Real-time Updates**: Live location updates with accuracy indicators
- **Status Indicators**: Visual status badges with speed and heading data

## Troubleshooting

### Maps not loading
1. Check that your API key is correctly set in `.env`
2. Verify the API key has the required APIs enabled
3. Check the console for any error messages
4. Ensure you're using the correct environment variable name: `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`

### Markers not showing
1. Verify that trips have location data (`lastLocation` field)
2. Check that mock service is properly initialized
3. Use the refresh button to reload trip data

### Permission Issues
- The app automatically requests location permissions when needed
- Make sure location services are enabled on your device

## API Usage

The app uses Google Maps APIs for:
- **Base Maps**: Displaying the map tiles
- **Markers**: Showing delivery locations
- **User Location**: Showing current user position
- **Map Controls**: Zoom, compass, and location buttons

## Cost Considerations

Google Maps usage is charged based on API calls. Monitor your usage in the Google Cloud Console to avoid unexpected charges. Consider setting up billing alerts.

## Development vs Production

- **Development**: Use unrestricted API key for testing
- **Production**: Always use restricted API keys with proper bundle ID/package name restrictions

## Next Steps

Once maps are working:
1. Test with real device locations
2. Implement route drawing (optional)
3. Add geofencing for delivery zones (optional)
4. Set up push notifications for location updates (optional)