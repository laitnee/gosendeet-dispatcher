import { LOG_CONFIG } from '../config';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context?: Record<string, unknown>;
  error?: Error;
}

class LoggerService {
  private logHistory: LogEntry[] = [];
  private readonly maxHistorySize = 1000;
  
  private readonly levelPriority: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
  };

  private shouldLog(level: LogLevel): boolean {
    const currentLevelPriority = this.levelPriority[LOG_CONFIG.LEVEL as LogLevel] ?? 1;
    const messageLevelPriority = this.levelPriority[level];
    return messageLevelPriority >= currentLevelPriority;
  }

  private formatMessage(entry: LogEntry): string {
    const timestamp = entry.timestamp.toISOString();
    const level = entry.level.toUpperCase().padEnd(5);
    const context = entry.context ? ` [${JSON.stringify(entry.context)}]` : '';
    const error = entry.error ? ` Error: ${entry.error.message}${entry.error.stack ? `\n${entry.error.stack}` : ''}` : '';
    
    return `${timestamp} ${level} ${entry.message}${context}${error}`;
  }

  private addToHistory(entry: LogEntry): void {
    this.logHistory.push(entry);
    
    // Keep history size manageable
    if (this.logHistory.length > this.maxHistorySize) {
      this.logHistory = this.logHistory.slice(-this.maxHistorySize);
    }
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>, error?: Error): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      context,
      error,
    };

    // Always add to history (for debugging purposes)
    this.addToHistory(entry);

    // Only log if the level meets the threshold
    if (!this.shouldLog(level)) {
      return;
    }

    const formattedMessage = this.formatMessage(entry);

    // Console logging
    if (LOG_CONFIG.CONSOLE_LOGGING) {
      switch (level) {
        case 'debug':
          console.debug(formattedMessage);
          break;
        case 'info':
          console.info(formattedMessage);
          break;
        case 'warn':
          console.warn(formattedMessage);
          break;
        case 'error':
          console.error(formattedMessage);
          break;
      }
    }

    // Remote logging (in production)
    if (LOG_CONFIG.REMOTE_LOGGING && level === 'error') {
      this.sendToRemoteLogger(entry);
    }
  }

  private async sendToRemoteLogger(entry: LogEntry): Promise<void> {
    // In a real app, you would send this to a remote logging service
    // like Sentry, LogRocket, or your own logging endpoint
    try {
      // Example implementation:
      // await fetch('/api/logs', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(entry),
      // });
    } catch (error) {
      // Silently fail - we don't want logging to break the app
      console.error('Failed to send log to remote service:', error);
    }
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context);
  }

  error(message: string, error?: Error, context?: Record<string, unknown>): void {
    this.log('error', message, context, error);
  }

  // Specialized logging methods
  apiCall(method: string, url: string, status?: number, duration?: number): void {
    this.info(`API Call: ${method} ${url}`, {
      method,
      url,
      status,
      duration,
    });
  }

  userAction(action: string, screen: string, context?: Record<string, unknown>): void {
    this.info(`User Action: ${action}`, {
      action,
      screen,
      ...context,
    });
  }

  performance(metric: string, value: number, unit = 'ms'): void {
    this.info(`Performance: ${metric}`, {
      metric,
      value,
      unit,
    });
  }

  // Get log history (useful for debugging)
  getLogHistory(level?: LogLevel, limit = 100): LogEntry[] {
    let logs = this.logHistory;
    
    if (level) {
      logs = logs.filter(entry => entry.level === level);
    }
    
    return logs.slice(-limit);
  }

  // Clear log history
  clearHistory(): void {
    this.logHistory = [];
  }

  // Export logs (useful for debugging)
  exportLogs(): string {
    return this.logHistory.map(entry => this.formatMessage(entry)).join('\n');
  }
}

// Create singleton instance
export const Logger = new LoggerService();

// Export for testing purposes
export { LoggerService };