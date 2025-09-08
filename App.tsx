import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ErrorBoundary, AsyncErrorBoundary } from './src/components';
import AppNavigator from './src/navigation/AppNavigator';
import AppStateService from './src/services/AppStateService';
import MockParcelTrackingService from './src/services/MockParcelTrackingService';
import LocationService from './src/services/LocationService';
import { Logger } from './src/utils';

export default function App() {
  useEffect(() => {
    const initializeApp = async () => {
      try {
        Logger.info('App: Initializing application');
        
        await AppStateService.initialize();
        MockParcelTrackingService.initialize();
        
        // Resume location tracking for any ongoing trips
        await LocationService.resumeTrackingIfNeeded();
        
        Logger.info('App: Application initialized successfully');
      } catch (error) {
        Logger.error('App: Failed to initialize application', error as Error);
        // Don't throw here - let the app start even if initialization partially fails
      }
    };

    initializeApp();

    return () => {
      AppStateService.cleanup().catch((error) => {
        Logger.error('App: Failed to cleanup app state', error as Error);
      });
    };
  }, []);

  const handleGlobalError = (error: Error) => {
    Logger.error('App: Global error caught by error boundary', error);
    // Here you could send to crash reporting service like Sentry
  };

  return (
    <ErrorBoundary onError={handleGlobalError}>
      <AsyncErrorBoundary onError={handleGlobalError}>
        <AppNavigator />
        <StatusBar style="auto" />
      </AsyncErrorBoundary>
    </ErrorBoundary>
  );
}
