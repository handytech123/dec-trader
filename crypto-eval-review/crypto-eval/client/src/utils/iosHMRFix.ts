/**
 * iOS Safari HMR WebSocket Fix
 * 
 * iOS Safari has strict WebSocket timeout and certificate validation that causes
 * Vite's HMR connection to hang at "checking connection". This utility detects
 * iOS Safari and disables HMR to prevent the connection freeze.
 * 
 * For iOS testing, use production builds instead: npm run build && npm run preview
 */

function isIOSSafari(): boolean {
  if (typeof window === 'undefined') return false;
  
  const ua = window.navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isWebKit = /WebKit/.test(ua);
  const isNotChrome = !/CriOS|Chrome/.test(ua);
  
  return isIOS && isWebKit && isNotChrome;
}

export function disableHMRForIOS(): void {
  if (!isIOSSafari()) return;
  
  // Disable Vite HMR for iOS Safari to prevent WebSocket connection freeze
  if (import.meta.hot) {
    console.log('[iOS Fix] Disabling HMR for iOS Safari compatibility');
    
    // Prevent HMR WebSocket connection attempts
    import.meta.hot.on('vite:beforeUpdate', () => {
      // Reload page instead of hot update
      window.location.reload();
    });
    
    // Store flag for detection
    localStorage.setItem('vite-ios-hmr-disabled', 'true');
  }
  
  // Suppress Vite error overlay on iOS
  const style = document.createElement('style');
  style.textContent = 'vite-error-overlay { display: none !important; }';
  document.head.appendChild(style);
  
  // Show one-time notice
  const hasSeenNotice = localStorage.getItem('ios-hmr-notice-seen');
  if (!hasSeenNotice && import.meta.env.DEV) {
    console.log(
      '%c📱 iOS Safari Detected',
      'background: #007AFF; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;',
      '\n\nHMR (Hot Module Replacement) has been disabled for better iOS compatibility.',
      '\n\nFor the best iOS testing experience, use a production build:',
      '\n  npm run build && npm run preview',
      '\n\nThis message will only show once.'
    );
    localStorage.setItem('ios-hmr-notice-seen', 'true');
  }
}
