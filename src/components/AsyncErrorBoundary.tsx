import React from 'react';
import { ErrorBoundary, ErrorFallbackProps } from './ErrorBoundary';

interface Props {
  children: React.ReactNode;
  fallback?: React.ComponentType<ErrorFallbackProps>;
  onError?: (error: Error) => void;
}

interface State {
  error?: Error;
}

/**
 * AsyncErrorBoundary handles async errors that don't get caught by regular Error Boundaries
 * It provides a way to manually report errors from async operations
 */
export class AsyncErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {};
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error): void {
    console.error('AsyncErrorBoundary caught an error:', error);
    
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  // Method to manually trigger error boundary with async errors
  captureAsyncError = (error: Error): void => {
    this.setState({ error });
    
    if (this.props.onError) {
      this.props.onError(error);
    }
  };

  resetError = (): void => {
    this.setState({ error: undefined });
  };

  render(): React.ReactNode {
    return (
      <ErrorBoundary
        fallback={this.props.fallback}
        onError={(error) => {
          if (this.props.onError) {
            this.props.onError(error);
          }
        }}
      >
        <AsyncErrorBoundaryContext.Provider value={{ captureAsyncError: this.captureAsyncError }}>
          {this.props.children}
        </AsyncErrorBoundaryContext.Provider>
      </ErrorBoundary>
    );
  }
}

// Context to provide async error capturing function
interface AsyncErrorBoundaryContextType {
  captureAsyncError: (error: Error) => void;
}

const AsyncErrorBoundaryContext = React.createContext<AsyncErrorBoundaryContextType | null>(null);

// Hook to use async error boundary
export const useAsyncErrorBoundary = (): AsyncErrorBoundaryContextType => {
  const context = React.useContext(AsyncErrorBoundaryContext);
  
  if (!context) {
    throw new Error('useAsyncErrorBoundary must be used within an AsyncErrorBoundary');
  }
  
  return context;
};

// Higher-order component to wrap async functions with error boundary
export const withAsyncErrorBoundary = <T extends unknown[]>(
  asyncFn: (...args: T) => Promise<unknown>
) => {
  return (...args: T) => {
    const { captureAsyncError } = useAsyncErrorBoundary();
    
    return asyncFn(...args).catch(error => {
      captureAsyncError(error instanceof Error ? error : new Error(String(error)));
      throw error; // Re-throw so the caller can handle it if needed
    });
  };
};