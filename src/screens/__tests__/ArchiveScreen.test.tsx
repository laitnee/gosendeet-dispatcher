import React from 'react';
import { render } from '@testing-library/react-native';
import ArchiveScreen from '../ArchiveScreen';

jest.mock('../../services/TripService');

describe('ArchiveScreen', () => {
  it('should render archived trips list', () => {
    const { getByText } = render(<ArchiveScreen />);
    expect(getByText('Archived Trips')).toBeTruthy();
  });

  it('should show empty state when no archived trips', () => {
    const { getByText } = render(<ArchiveScreen />);
    expect(getByText('No archived trips')).toBeTruthy();
  });
});