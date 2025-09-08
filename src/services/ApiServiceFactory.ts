import { APP_CONFIG } from '../config';
import { IApiService } from './interfaces/IApiService';
import { MockApiService } from './MockApiService';
import { RealApiService } from './RealApiService';

class ApiServiceFactory {
  private static instance: IApiService | null = null;

  static getInstance(): IApiService {
    if (!this.instance) {
      this.instance = this.createService();
    }
    return this.instance;
  }

  private static createService(): IApiService {
    if (APP_CONFIG.USE_MOCK_SERVICE) {
      console.log('🔧 Using Mock API Service');
      return new MockApiService();
    } else {
      console.log('🌐 Using Real API Service');
      return new RealApiService();
    }
  }

  // For testing or manual switching
  static forceInstance(service: IApiService): void {
    this.instance = service;
  }

  // Reset instance (useful for testing)
  static reset(): void {
    this.instance = null;
  }

  // Get current service type
  static getCurrentServiceType(): 'mock' | 'real' {
    return APP_CONFIG.USE_MOCK_SERVICE ? 'mock' : 'real';
  }
}

export default ApiServiceFactory;