import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import TripsListScreen from '../TripsListScreen';

jest.mock('../../services/TripService');
jest.mock('../../services/ApiService');

describe('TripsListScreen', () => {
  it('should render ongoing trips list', () => {
    const { getByText } = render(<TripsListScreen />);
    expect(getByText('Ongoing Trips')).toBeTruthy();
  });

  it('should show add trip button', () => {
    const { getByText } = render(<TripsListScreen />);
    expect(getByText('Add Trip')).toBeTruthy();
  });
});