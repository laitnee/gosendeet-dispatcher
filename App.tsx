import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import AppStateService from './src/services/AppStateService';
import MockParcelTrackingService from './src/services/MockParcelTrackingService';

export default function App() {
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await AppStateService.initialize();
        MockParcelTrackingService.initialize();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      }
    };

    initializeApp();

    return () => {
      AppStateService.cleanup().catch(console.error);
    };
  }, []);

  return (
    <>
      <AppNavigator />
      <StatusBar style="auto" />
    </>
  );
}
