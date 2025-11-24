/**
 * Credential Manager - SECURE EMAIL STORAGE ONLY
 * 
 * IMPORTANT: Only stores parent EMAIL addresses (never passwords)
 * Used for auto-filling the email field for convenience
 * User still needs to authenticate with their actual credentials
 */

const STORAGE_KEY = 'parent_email_storage'
const CONSENT_KEY = 'parent_email_consent'
const EXPIRY_DAYS = 30 // Optional: credentials expire after 30 days

/**
 * Store parent email with user consent
 * SECURITY: Only stores email, never passwords
 */
export function storeParentEmail(email: string, consent: boolean): void {
  if (typeof window === 'undefined') return

  if (!consent) {
    // If no consent, don't store anything
    clearParentEmail()
    return
  }

  if (!email || !isValidEmail(email)) {
    console.warn('Invalid email address, not storing')
    return
  }

  try {
    // Basic obfuscation (Base64 encoding)
    const encoded = btoa(email)
    
    // Store email with timestamp for expiry
    const data = {
      email: encoded,
      timestamp: Date.now(),
      expiresAt: Date.now() + (EXPIRY_DAYS * 24 * 60 * 60 * 1000)
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    localStorage.setItem(CONSENT_KEY, 'true')
  } catch (error) {
    console.error('Error storing parent email:', error)
  }
}

/**
 * Retrieve stored parent email
 * Returns null if not found or expired
 */
export function getStoredParentEmail(): string | null {
  if (typeof window === 'undefined') return null

  try {
    const dataStr = localStorage.getItem(STORAGE_KEY)
    if (!dataStr) return null

    const data = JSON.parse(dataStr)
    
    // Check if expired
    if (Date.now() > data.expiresAt) {
      clearParentEmail()
      return null
    }

    // Decode email
    const email = atob(data.email)
    
    // Validate email format
    if (!isValidEmail(email)) {
      clearParentEmail()
      return null
    }

    return email
  } catch (error) {
    console.error('Error retrieving stored parent email:', error)
    clearParentEmail()
    return null
  }
}

/**
 * Check if user has consented to store email
 */
export function hasEmailConsent(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(CONSENT_KEY) === 'true'
}

/**
 * Check if auto-fill is enabled and email is available
 */
export function canAutoFillEmail(): boolean {
  return hasEmailConsent() && getStoredParentEmail() !== null
}

/**
 * Clear stored parent email
 * Should be called on logout
 */
export function clearParentEmail(): void {
  if (typeof window === 'undefined') return

  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem(CONSENT_KEY)
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Get email storage info (for debugging)
 */
export function getEmailStorageInfo(): {
  hasEmail: boolean
  hasConsent: boolean
  expiresAt: number | null
} {
  if (typeof window === 'undefined') {
    return { hasEmail: false, hasConsent: false, expiresAt: null }
  }

  const email = getStoredParentEmail()
  const consent = hasEmailConsent()
  
  let expiresAt: number | null = null
  try {
    const dataStr = localStorage.getItem(STORAGE_KEY)
    if (dataStr) {
      const data = JSON.parse(dataStr)
      expiresAt = data.expiresAt
    }
  } catch (error) {
    // Ignore errors
  }

  return {
    hasEmail: email !== null,
    hasConsent: consent,
    expiresAt
  }
}

