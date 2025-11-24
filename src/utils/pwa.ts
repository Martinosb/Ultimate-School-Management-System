/**
 * PWA (Progressive Web App) Utility Functions
 * Handles platform detection, install prompts, and PWA state
 */

export type Platform = 'ios' | 'android' | 'desktop' | 'unknown'

/**
 * Detect the platform/OS
 */
export function getPlatform(): Platform {
  if (typeof window === 'undefined') return 'unknown'

  const userAgent = window.navigator.userAgent.toLowerCase()
  const platform = window.navigator.platform.toLowerCase()

  // iOS detection
  if (/iphone|ipad|ipod/.test(userAgent) || 
      (platform === 'macintel' && navigator.maxTouchPoints > 1)) {
    return 'ios'
  }

  // Android detection
  if (/android/.test(userAgent)) {
    return 'android'
  }

  // Desktop detection
  if (/win|mac|linux/.test(platform)) {
    return 'desktop'
  }

  return 'unknown'
}

/**
 * Check if the app is running as a PWA (installed)
 */
export function isPWA(): boolean {
  if (typeof window === 'undefined') return false

  // Check if running in standalone mode
  if (window.matchMedia('(display-mode: standalone)').matches) {
    return true
  }

  // Check if running in fullscreen mode
  if (window.matchMedia('(display-mode: fullscreen)').matches) {
    return true
  }

  // Check if running in minimal-ui mode
  if (window.matchMedia('(display-mode: minimal-ui)').matches) {
    return true
  }

  // iOS Safari standalone check
  if ((window.navigator as any).standalone === true) {
    return true
  }

  return false
}

/**
 * Check if browser supports PWA installation
 */
export function canInstall(): boolean {
  if (typeof window === 'undefined') return false

  // Check if beforeinstallprompt event is supported (Android Chrome)
  // This will be set by our hook when the event fires
  
  // For iOS, we can always show instructions
  const platform = getPlatform()
  if (platform === 'ios') {
    return true
  }

  // For Android, check if the event is available
  // This will be handled by the usePWAInstall hook
  
  return true // We'll show instructions even if event isn't available
}

/**
 * Check if install prompt should be shown for a user type
 */
export function shouldShowInstallPrompt(userType: 'admin' | 'teacher' | 'parent'): boolean {
  if (typeof window === 'undefined') return false

  // Don't show if already installed
  if (isPWA()) {
    return false
  }

  // Check if user has dismissed the prompt
  const dismissedKey = `pwa_prompt_dismissed_${userType}`
  const dismissed = localStorage.getItem(dismissedKey)
  if (dismissed === 'true') {
    return false
  }

  // Check if user has seen the prompt in this session
  const seenKey = `pwa_prompt_seen_${userType}_${new Date().toDateString()}`
  const seen = sessionStorage.getItem(seenKey)
  if (seen === 'true') {
    return false
  }

  return true
}

/**
 * Mark install prompt as shown for a user type
 */
export function markPromptShown(userType: 'admin' | 'teacher' | 'parent'): void {
  if (typeof window === 'undefined') return

  const seenKey = `pwa_prompt_seen_${userType}_${new Date().toDateString()}`
  sessionStorage.setItem(seenKey, 'true')
}

/**
 * Mark install prompt as dismissed (don't show again)
 */
export function markPromptDismissed(userType: 'admin' | 'teacher' | 'parent'): void {
  if (typeof window === 'undefined') return

  const dismissedKey = `pwa_prompt_dismissed_${userType}`
  localStorage.setItem(dismissedKey, 'true')
}

/**
 * Reset dismiss flag (for testing purposes)
 */
export function resetPromptDismissed(userType: 'admin' | 'teacher' | 'parent'): void {
  if (typeof window === 'undefined') return

  const dismissedKey = `pwa_prompt_dismissed_${userType}`
  localStorage.removeItem(dismissedKey)
}

/**
 * Get iOS version for compatibility checks
 */
export function getIOSVersion(): number | null {
  if (typeof window === 'undefined') return null

  const userAgent = window.navigator.userAgent
  const match = userAgent.match(/OS (\d+)_(\d+)_?(\d+)?/)
  
  if (match) {
    const major = parseInt(match[1], 10)
    const minor = parseInt(match[2] || '0', 10)
    return major + minor / 10
  }

  return null
}

/**
 * Check if iOS version supports PWA installation
 */
export function isIOSPWASupported(): boolean {
  const iosVersion = getIOSVersion()
  // iOS 16.4+ has better PWA support
  return iosVersion !== null && iosVersion >= 16.4
}

