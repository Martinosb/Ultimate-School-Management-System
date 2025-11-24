'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Monitor, Home, CheckCircle, X } from 'lucide-react'
import { getPlatform, shouldShowInstallPrompt, markPromptShown, markPromptDismissed } from '@/utils/pwa'
import { usePWAInstall } from '@/hooks/usePWAInstall'
import type { MessageUserType } from '@/types'

interface InstallAppButtonProps {
  userType: MessageUserType
  onEmailConsent?: (consent: boolean, email: string) => void
  parentEmail?: string
}

export default function InstallAppButton({
  userType,
  onEmailConsent,
  parentEmail
}: InstallAppButtonProps) {
  const [emailConsent, setEmailConsent] = useState(false)
  const [showConsentCheckbox, setShowConsentCheckbox] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  
  const platform = getPlatform()
  const { canInstall, triggerInstall, isInstalled } = usePWAInstall()

  // Don't show if already installed or if prompt was dismissed
  if (isInstalled || !shouldShowInstallPrompt(userType)) {
    return null
  }

  const handleInstall = async () => {
    setInstalling(true)
    markPromptShown(userType)

    // For parents, show consent checkbox if not shown yet
    if (userType === 'parent' && !showConsentCheckbox && parentEmail) {
      setShowConsentCheckbox(true)
      setInstalling(false)
      return
    }

    // Handle email consent for parents
    if (userType === 'parent' && showConsentCheckbox) {
      if (onEmailConsent && parentEmail) {
        onEmailConsent(emailConsent, parentEmail)
      }
    }

    // Trigger install if available
    if ((platform === 'android' || platform === 'desktop') && canInstall) {
      const success = await triggerInstall()
      if (success) {
        setInstalled(true)
        markPromptDismissed(userType) // Don't show again after successful install
      }
    } else {
      // For iOS or unsupported browsers, just mark as shown
      setShowInstructions(true)
    }

    setInstalling(false)
  }

  // Don't render if already installed
  if (installed) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-center gap-2"
      >
        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
        <span className="text-sm text-green-700 dark:text-green-300">
          App installed successfully! Check your {platform === 'desktop' ? 'applications menu' : 'home screen'}.
        </span>
      </motion.div>
    )
  }

  return (
    <div className="mt-6 space-y-3">
      {/* Consent Checkbox for Parents */}
      {userType === 'parent' && showConsentCheckbox && parentEmail && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800"
        >
          <div className="flex items-start gap-3">
            <button
              onClick={() => setShowConsentCheckbox(false)}
              className="p-1 hover:bg-blue-100 dark:hover:bg-blue-800 rounded transition mt-0.5"
            >
              <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </button>
            <label className="flex items-start gap-3 cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={emailConsent}
                onChange={(e) => setEmailConsent(e.target.checked)}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-900 dark:text-white block">
                  Remember my email for faster login
                </span>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  Your email will be saved locally on this device. You'll still need to enter your password for security.
                </p>
              </div>
            </label>
          </div>
          <button
            onClick={handleInstall}
            disabled={installing}
            className="mt-3 w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50"
          >
            {installing ? 'Installing...' : 'Continue Installation'}
          </button>
        </motion.div>
      )}

      {/* Install Button */}
      {!showConsentCheckbox && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={handleInstall}
          disabled={installing}
          whileHover={{ scale: installing ? 1 : 1.02 }}
          whileTap={{ scale: installing ? 1 : 0.98 }}
          className="w-full px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
        >
          {installing ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>Installing...</span>
            </>
          ) : (
            <>
              {platform === 'desktop' ? (
                <>
                  <Monitor className="w-5 h-5" />
                  <span>Install as Desktop App</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  <span>Install as App</span>
                </>
              )}
            </>
          )}
        </motion.button>
      )}

      {/* Instructions for iOS */}
      {showInstructions && platform === 'ios' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-2 text-sm text-gray-700 dark:text-gray-300"
        >
          <p className="font-semibold text-gray-900 dark:text-white mb-2">Follow these steps:</p>
          <ol className="space-y-2 list-decimal list-inside">
            <li>Tap the <span className="font-semibold">Share</span> button at the bottom of your screen</li>
            <li>Scroll down and tap <span className="font-semibold">"Add to Home Screen"</span></li>
            <li>Tap <span className="font-semibold">"Add"</span> to confirm</li>
          </ol>
          <button
            onClick={() => setShowInstructions(false)}
            className="mt-3 text-xs text-blue-600 dark:text-blue-400 hover:underline"
          >
            Got it, close instructions
          </button>
        </motion.div>
      )}

      {/* Instructions for Desktop (if install not available) */}
      {showInstructions && platform === 'desktop' && !canInstall && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-2 text-sm text-gray-700 dark:text-gray-300"
        >
          <p className="font-semibold text-gray-900 dark:text-white mb-2">Installation Instructions:</p>
          <ol className="space-y-2 list-decimal list-inside">
            <li>Look for the install icon in your browser's address bar</li>
            <li>Click the install icon (usually a <span className="font-semibold">+</span> or download symbol)</li>
            <li>The app will appear in your applications menu</li>
          </ol>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
            Supported browsers: Chrome, Edge, Opera
          </p>
          <button
            onClick={() => setShowInstructions(false)}
            className="mt-3 text-xs text-blue-600 dark:text-blue-400 hover:underline"
          >
            Close instructions
          </button>
        </motion.div>
      )}
    </div>
  )
}

