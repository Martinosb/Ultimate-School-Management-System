'use client'

import { useState, useEffect } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * Hook for handling PWA installation
 * Detects install prompt and manages installation state
 */
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [canInstall, setCanInstall] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [installResult, setInstallResult] = useState<'accepted' | 'dismissed' | null>(null)

  useEffect(() => {
    // Check if already installed
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    ) {
      setIsInstalled(true)
      return
    }

    // Listen for beforeinstallprompt event (Android Chrome)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      const promptEvent = e as BeforeInstallPromptEvent
      setDeferredPrompt(promptEvent)
      setCanInstall(true)
    }

    // Listen for appinstalled event
    const handleAppInstalled = () => {
      setIsInstalled(true)
      setCanInstall(false)
      setDeferredPrompt(null)
      setInstallResult('accepted')
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  /**
   * Trigger the install prompt
   */
  const triggerInstall = async (): Promise<boolean> => {
    if (!deferredPrompt) {
      // If no deferred prompt (iOS or already dismissed), return false
      return false
    }

    try {
      // Show the install prompt
      await deferredPrompt.prompt()

      // Wait for user's choice
      const { outcome } = await deferredPrompt.userChoice

      if (outcome === 'accepted') {
        setInstallResult('accepted')
        setDeferredPrompt(null)
        setCanInstall(false)
        return true
      } else {
        setInstallResult('dismissed')
        return false
      }
    } catch (error) {
      console.error('Error triggering install:', error)
      return false
    }
  }

  return {
    canInstall,
    isInstalled,
    triggerInstall,
    installResult,
    deferredPrompt: deferredPrompt !== null
  }
}

