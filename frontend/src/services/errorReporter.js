// SWAVE Error Reporting Service
// Reports frontend errors to backend for centralized logging

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

class ErrorReporter {
  constructor() {
    this.errorQueue = [];
    this.isProcessing = false;
    this.maxQueueSize = 50;
    this.debounceTime = 1000; // 1 second debounce
    this.lastReportTime = {};
  }

  /**
   * Report an error to the backend
   * @param {Error|string} error - The error object or message
   * @param {string} component - The component where the error occurred
   * @param {object} extraData - Additional context data
   */
  async reportError(error, component = null, extraData = {}) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorKey = `${component || 'unknown'}-${errorMessage}`;
    
    // Debounce duplicate errors
    const now = Date.now();
    if (this.lastReportTime[errorKey] && now - this.lastReportTime[errorKey] < this.debounceTime) {
      return;
    }
    this.lastReportTime[errorKey] = now;

    const errorReport = {
      error_message: errorMessage,
      component,
      url: window.location.href,
      user_agent: navigator.userAgent,
      extra_data: {
        ...extraData,
        stack: error instanceof Error ? error.stack : null,
        timestamp: new Date().toISOString(),
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      }
    };

    // Add to queue
    this.errorQueue.push(errorReport);
    
    // Trim queue if too large
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue = this.errorQueue.slice(-this.maxQueueSize);
    }

    // Process queue
    this.processQueue();
  }

  async processQueue() {
    if (this.isProcessing || this.errorQueue.length === 0) return;
    
    this.isProcessing = true;
    
    while (this.errorQueue.length > 0) {
      const errorReport = this.errorQueue.shift();
      
      try {
        const token = localStorage.getItem('swave_token');
        const headers = {
          'Content-Type': 'application/json'
        };
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        await fetch(`${API_URL}/errors/frontend`, {
          method: 'POST',
          headers,
          body: JSON.stringify(errorReport)
        });
      } catch (e) {
        // Don't report errors about error reporting
        console.error('Failed to report error:', e);
      }
    }
    
    this.isProcessing = false;
  }

  /**
   * Setup global error handlers
   */
  setupGlobalHandlers() {
    // Catch unhandled errors
    window.onerror = (message, source, lineno, colno, error) => {
      this.reportError(error || message, 'window.onerror', {
        source,
        lineno,
        colno
      });
      return false; // Don't prevent default handling
    };

    // Catch unhandled promise rejections
    window.onunhandledrejection = (event) => {
      this.reportError(
        event.reason || 'Unhandled Promise Rejection',
        'unhandledrejection',
        { promise: String(event.promise) }
      );
    };

    // Catch console errors (optional)
    const originalConsoleError = console.error;
    console.error = (...args) => {
      // Only report if it looks like an error
      const firstArg = args[0];
      if (firstArg instanceof Error || 
          (typeof firstArg === 'string' && firstArg.toLowerCase().includes('error'))) {
        this.reportError(
          firstArg,
          'console.error',
          { allArgs: args.map(a => String(a)).slice(0, 5) }
        );
      }
      originalConsoleError.apply(console, args);
    };
  }
}

// Singleton instance
const errorReporter = new ErrorReporter();

// Setup global handlers on import
if (typeof window !== 'undefined') {
  errorReporter.setupGlobalHandlers();
}

export default errorReporter;
export const reportError = (error, component, extraData) => 
  errorReporter.reportError(error, component, extraData);
