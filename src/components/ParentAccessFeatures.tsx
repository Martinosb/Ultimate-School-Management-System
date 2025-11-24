'use client'

import { motion } from 'framer-motion'
import { FileText, Download, TrendingUp, Clock, Shield, Smartphone } from 'lucide-react'

interface Feature {
  icon: React.ReactNode
  title: string
  description: string
  color: string
}

interface ParentAccessFeaturesProps {
  features?: Feature[]
  className?: string
  showTitle?: boolean
}

const defaultFeatures: Feature[] = [
  {
    icon: <FileText className="w-6 h-6" />,
    title: "Academic Reports",
    description: "View detailed academic performance reports for all your children",
    color: "from-blue-500 to-blue-600"
  },
  {
    icon: <Download className="w-6 h-6" />,
    title: "Download PDFs",
    description: "Download and save reports as PDF files for your records",
    color: "from-green-500 to-green-600"
  },
  {
    icon: <TrendingUp className="w-6 h-6" />,
    title: "Track Progress",
    description: "Monitor your child's academic progress over time",
    color: "from-purple-500 to-purple-600"
  },
  {
    icon: <Clock className="w-6 h-6" />,
    title: "24/7 Access",
    description: "Access reports anytime, anywhere from any device",
    color: "from-orange-500 to-orange-600"
  },
  {
    icon: <Shield className="w-6 h-6" />,
    title: "Secure & Private",
    description: "Your data is protected with enterprise-level security",
    color: "from-red-500 to-red-600"
  },
  {
    icon: <Smartphone className="w-6 h-6" />,
    title: "Mobile Friendly",
    description: "Optimized for phones, tablets, and desktop computers",
    color: "from-teal-500 to-teal-600"
  }
]

export default function ParentAccessFeatures({ 
  features = defaultFeatures,
  className = "",
  showTitle = true 
}: ParentAccessFeaturesProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className={`w-full ${className}`}
    >
      {showTitle && (
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-3xl font-bold text-gray-800 mb-4"
          >
            What You Can Do
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-lg text-gray-600 max-w-2xl mx-auto"
          >
            Stay connected with your child's academic journey through our comprehensive parent portal
          </motion.p>
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ 
              duration: 0.3, 
              delay: 0.4 + (index * 0.05),
              type: "spring",
              stiffness: 300
            }}
            whileHover={{ 
              scale: 1.03,
              boxShadow: "0 10px 30px rgba(0,0,0,0.15)"
            }}
            className="bg-white/30 backdrop-blur-lg rounded-2xl p-6 border border-white/40 shadow-xl hover:shadow-2xl transition-all duration-200 cursor-pointer group"
          >
            <div className="flex items-start space-x-4">
              <motion.div
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.4 }}
                className={`flex-shrink-0 w-12 h-12 bg-gradient-to-r ${feature.color} rounded-xl flex items-center justify-center text-white shadow-lg group-hover:shadow-xl transition-shadow duration-200`}
              >
                {feature.icon}
              </motion.div>
              
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-800 mb-2 group-hover:text-gray-900 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-600 group-hover:text-gray-700 transition-colors leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Additional Info Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-12 bg-white/30 backdrop-blur-lg rounded-2xl p-8 border border-white/40 text-center"
      >
        <h3 className="text-xl font-semibold text-gray-800 mb-4">
          Need Help Getting Started?
        </h3>
        <div className="grid md:grid-cols-3 gap-6 text-sm text-gray-600">
          <div>
            <div className="font-medium text-gray-800 mb-2">📧 Email Issues?</div>
            <p>Make sure you're using the exact email address you provided to the school.</p>
          </div>
          <div>
            <div className="font-medium text-gray-800 mb-2">🔒 Security</div>
            <p>Your information is protected and only accessible by you and authorized school staff.</p>
          </div>
          <div>
            <div className="font-medium text-gray-800 mb-2">📞 Support</div>
            <p>Contact the school office if you need assistance accessing your reports.</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
