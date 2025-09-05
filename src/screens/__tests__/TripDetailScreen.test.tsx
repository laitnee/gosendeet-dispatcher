import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import TripDetailScreen from '../TripDetailScreen';

jest.mock('../../services/TripService');
jest.mock('../../services/ApiService');
jest.mock('expo-clipboard');
jest.mock('expo-sharing');

const mockTrip = {
  tripId: 'trip-123',
  parcelId: 'parcel-456',
  destination: 'Test Destination',
  status: 'in_transit' as const,
  linkPublic: 'https://public.link',
  linkSecure: 'https://secure.link',
  authToken: 'test-token',
  lastUpdate: new Date('2023-01-01'),
  createdAt: new Date('2023-01-01'),
};

describe('TripDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should display trip details', () => {
    const { getByText } = render(<TripDetailScreen />);
    expect(getByText('Trip Details')).toBeTruthy();
  });

  it('should show links section', () => {
    const { getByText } = render(<TripDetailScreen />);
    expect(getByText('Links')).toBeTruthy();
  });

  it('should show actions section', () => {
    const { getByText } = render(<TripDetailScreen />);
    expect(getByText('Actions')).toBeTruthy();
  });
});