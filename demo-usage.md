# Parcel Tracking Demo Usage

This demo provides a complete mock backend service for parcel tracking with secure master URLs containing fingerprints.

## Features

### 1. Mock Backend Service (`MockParcelTrackingService`)
- **Secure URL Generation**: Creates master tracking URLs with unique fingerprints and expiration times
- **Realistic Mock Data**: Pre-seeded with 3 sample parcels with different statuses
- **Fingerprint Security**: Each URL contains a unique 32-character fingerprint for authentication
- **URL Expiration**: Master URLs expire after 24 hours for security
- **Real-time Simulation**: Simulates parcel status updates and location changes

### 2. Master Tracking URL Format
```
https://track.gosendeet.com/master/{parcelId}?fp={fingerprint}&exp={timestamp}
```

Example:
```
https://track.gosendeet.com/master/PKG001?fp=A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6&exp=1673021400000
```

### 3. Demo Screen Features
- **Browse Existing Parcels**: View all pre-loaded demo parcels
- **Generate Master URLs**: Click any parcel to generate a secure tracking URL
- **Create New Parcels**: Add custom demo parcels with recipient details
- **URL Tracking**: Paste any master URL to fetch tracking data
- **Copy to Clipboard**: Easy copying of generated URLs
- **Real-time Updates**: Pull-to-refresh for simulated status updates

## How to Use

1. **Navigate to Demo Tab**: Open the app and go to the "Tracking Demo" tab
2. **Generate URL**: Tap any existing parcel to generate a master tracking URL
3. **Copy URL**: Use the copy button to save the URL to clipboard
4. **Test Tracking**: Paste the URL back into the tracking input to test fetching
5. **Create Custom**: Add new demo parcels with custom recipient information

## Mock Data Structure

Each parcel includes:
- **Basic Info**: Parcel ID, tracking number, carrier
- **Status Tracking**: Current status with color-coded badges
- **Location Data**: Current GPS coordinates and address
- **Recipient Details**: Name and delivery address
- **Event History**: Complete tracking timeline
- **Security**: Unique fingerprint for URL authentication

## Security Features

- **Fingerprint Validation**: Each URL must contain a valid fingerprint
- **Expiration Checks**: URLs automatically expire after 24 hours
- **URL Parsing**: Robust validation of URL format and parameters
- **Error Handling**: Graceful handling of invalid or expired URLs

## Testing Scenarios

You can test various scenarios:

1. **Valid URL**: Use a freshly generated URL - should work perfectly
2. **Expired URL**: Wait 24 hours or manually modify the exp parameter
3. **Invalid Fingerprint**: Modify the fp parameter to test validation
4. **Malformed URL**: Test with incomplete or malformed URLs
5. **Status Updates**: Refresh tracking data to see simulated updates

This demo showcases a production-ready approach to secure parcel tracking with master URLs and proper authentication mechanisms.