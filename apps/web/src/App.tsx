import { useState, useEffect, useCallback } from 'react'
import { RouterProvider } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Toaster } from 'sonner'
import { Activity } from 'lucide-react'
import { router } from '@/presentation/routes/router'

/**
 * Premium splash screen with fluid initialization animation.
 * Displays the platform logo, title, and loading indicator
 * while the application bootstraps.
 */
function SplashScreen({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1800)
    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg-primary"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      role="status"
      aria-label="Loading application"
      aria-live="polite"
    >
      {/* Ambient glow background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/8 blur-[150px] rounded-full" />
      </div>

      <motion.div
        className="relative flex flex-col items-center gap-8"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
      >
        {/* Logo with animated glow ring */}
        <motion.div
          className="relative flex items-center justify-center rounded-3xl"
          animate={{
            boxShadow: [
              '0 0 20px rgba(59, 130, 246, 0.25)',
              '0 0 50px rgba(59, 130, 246, 0.45)',
              '0 0 20px rgba(59, 130, 246, 0.25)',
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-accent shadow-glow-md ring-1 ring-white/10">
            <Activity className="h-12 w-12 text-white" strokeWidth={1.5} />
          </div>
        </motion.div>

        {/* Title section */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <h1 className="text-3xl font-bold tracking-tight text-gradient">RTSP</h1>
          <p className="mt-2 text-sm font-medium tracking-wide text-text-secondary">
            Real-time Safety Monitoring Platform
          </p>
        </motion.div>

        {/* Loading dots */}
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
        >
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-2 w-2 rounded-full bg-accent"
              animate={{
                scale: [1, 1.4, 1],
                opacity: [0.4, 1, 0.4],
              }}
              transition={{
                duration: 0.9,
                repeat: Infinity,
                delay: i * 0.15,
                ease: 'easeInOut',
              }}
            />
          ))}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

export default function App() {
  const [isInitializing, setIsInitializing] = useState(true)

  const handleInitComplete = useCallback(() => {
    setIsInitializing(false)
  }, [])

  return (
    <>
      {/* Premium Toaster with glassmorphism styling */}
      <Toaster
        position="top-right"
        expand={false}
        visibleToasts={5}
        toastOptions={{
          style: {
            background: 'rgba(31, 41, 55, 0.88)',
            border: '1px solid rgba(75, 85, 99, 0.35)',
            color: '#F9FAFB',
            backdropFilter: 'blur(16px)',
            borderRadius: '12px',
            padding: '14px 16px',
            boxShadow:
              '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 0 12px rgba(59, 130, 246, 0.08)',
            fontSize: '14px',
          },
          className: 'glass-strong',
        }}
        closeButton
        richColors
        duration={4000}
      />

      <AnimatePresence mode="wait" initial={false}>
        {isInitializing ? (
          <SplashScreen key="splash" onComplete={handleInitComplete} />
        ) : (
          <motion.div
            key="app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <RouterProvider router={router} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
