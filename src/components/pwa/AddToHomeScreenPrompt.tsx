'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Home, Download, Share2, CheckCircle, Monitor, Plus } from 'lucide-react'
import { getPlatform, markPromptShown, markPromptDismissed } from '@/utils/pwa'
import { usePWAInstall } from '@/hooks/usePWAInstall'
import type { MessageUserType } from '@/types'

interface AddToHomeScreenPromptProps {
  userType: MessageUserType
  onInstall?: (emailConsent?: boolean) => void
  onDismiss?: () => void
}

export default function AddToHomeScreenPrompt({
  userType,
  onInstall,
  onDismiss
}: AddToHomeScreenPromptProps) {
  const [showIOSGuide, setShowIOSGuide] = useState(false)
  const [emailConsent, setEmailConsent] = useState(false)
  const [dontShowAgain, setDontShowAgain] = useState(false)
  const platform = getPlatform()
  const { canInstall, triggerInstall, isInstalled } = usePWAInstall()

  // Auto-show iOS guide after a delay if iOS
  useEffect(() => {
    if (platform === 'ios') {
      const timer = setTimeout(() => setShowIOSGuide(true), 500)
      return () => clearTimeout(timer)
    }
  }, [platform])

  // Don't show if already installed
  if (isInstalled) {
    return null
  }

  const handleInstall = async () => {
    // Mark as shown
    markPromptShown(userType)

    // If "don't show again" is checked, mark as dismissed
    if (dontShowAgain) {
      markPromptDismissed(userType)
    }

    if ((platform === 'android' || platform === 'desktop') && canInstall) {
      // Trigger native install prompt for Android or Desktop
      const installed = await triggerInstall()
      if (installed) {
        // For parents, pass consent if checked
        if (userType === 'parent') {
          onInstall?.(emailConsent)
        } else {
          onInstall?.()
        }
      }
    } else {
      // For iOS or if install prompt isn't available, just call callback
      if (userType === 'parent') {
        onInstall?.(emailConsent)
      } else {
        onInstall?.()
      }
    }
  }

  const handleDismiss = () => {
    markPromptShown(userType)
    
    if (dontShowAgain) {
      markPromptDismissed(userType)
    }

    onDismiss?.()
  }

  const isParent = userType === 'parent'

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={handleDismiss}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                {platform === 'desktop' ? (
                  <Monitor className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                ) : (
                  <Home className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {platform === 'desktop' ? 'Install as Desktop App' : 'Add to Home Screen'}
              </h3>
            </div>
            <button
              onClick={handleDismiss}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
            >
              <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>

          {/* Content */}
          <div className="space-y-4 mb-6">
            <p className="text-gray-600 dark:text-gray-300">
              {platform === 'desktop' 
                ? `Install this app on your desktop for quick access to your ${userType} portal! It will appear in your apps menu and work like a native application.`
                : `Get quick access to your ${userType} portal! Add this app to your home screen for faster entry.`
              }
            </p>

            {/* iOS Instructions */}
            {platform === 'ios' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: showIOSGuide ? 'auto' : 0, opacity: showIOSGuide ? 1 : 0 }}
                className="overflow-hidden bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-3"
              >
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Follow these steps:
                </p>
                <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-blue-600 dark:text-blue-400">1.</span>
                    <span>Tap the <Share2 className="w-4 h-4 inline" /> Share button at the bottom of your screen</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-blue-600 dark:text-blue-400">2.</span>
                    <span>Scroll down and tap "Add to Home Screen"</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-blue-600 dark:text-blue-400">3.</span>
                    <span>Tap "Add" to confirm</span>
                  </li>
                </ol>
                <div className="flex items-center gap-2 mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
                  <CheckCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <span className="text-xs text-blue-700 dark:text-blue-300">
                    You'll then be able to open the app directly from your home screen!
                  </span>
                </div>
              </motion.div>
            )}

            {/* Android - Native Install Button */}
            {platform === 'android' && canInstall && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 flex items-center gap-2">
                <Download className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
                <p className="text-sm text-green-700 dark:text-green-300">
                  Tap the button below to add to your home screen
                </p>
              </div>
            )}

            {/* Desktop - Install Instructions */}
            {platform === 'desktop' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 space-y-3"
              >
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Installation Instructions:
                </p>
                <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-blue-600 dark:text-blue-400">1.</span>
                    <span>
                      {canInstall 
                        ? 'Click the "Install App" button below'
                        : 'Look for the install icon in your browser\'s address bar'
                      }
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-blue-600 dark:text-blue-400">2.</span>
                    <span>
                      {canInstall
                        ? 'Confirm installation when prompted'
                        : 'Click the install icon (usually a + or download symbol)'
                      }
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-blue-600 dark:text-blue-400">3.</span>
                    <span>The app will appear in your applications menu</span>
                  </li>
                </ol>
                <div className="flex items-center gap-2 mt-3 p-2 bg-blue-100 dark:bg-blue-900/30 rounded">
                  <CheckCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <span className="text-xs text-blue-700 dark:text-blue-300">
                    {canInstall
                      ? 'Supported browsers: Chrome, Edge, Opera'
                      : 'If you don\'t see an install option, your browser may not support PWA installation'
                    }
                  </span>
                </div>
              </motion.div>
            )}

            {/* Benefits */}
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Benefits:</p>
              <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  {platform === 'desktop' ? 'Quick launch from desktop' : 'One-tap access from home screen'}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  Works like a native app
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  Faster loading and access
                </li>
                {platform === 'desktop' && (
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                    Standalone window (no browser toolbar)
                  </li>
                )}
              </ul>
            </div>

            {/* Parent-specific: Email Consent */}
            {isParent && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800"
              >
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailConsent}
                    onChange={(e) => setEmailConsent(e.target.checked)}
                    className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      Remember my email for faster login
                    </span>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Your email will be saved locally on this device. You'll still need to enter your password for security.
                    </p>
                  </div>
                </label>
              </motion.div>
            )}
          </div>

          {/* Don't show again checkbox */}
          <div className="mb-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Don't show this again
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleDismiss}
              className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition font-medium"
            >
              Maybe Later
            </button>
            <button
              onClick={handleInstall}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium flex items-center justify-center gap-2"
            >
              {(platform === 'android' && canInstall) ? (
                <>
                  <Download className="w-4 h-4" />
                  Add to Home Screen
                </>
              ) : (platform === 'desktop' && canInstall) ? (
                <>
                  <Plus className="w-4 h-4" />
                  Install App
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Got It
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

