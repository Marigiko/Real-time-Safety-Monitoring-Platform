import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  label?: string
  variant?: 'spinner' | 'skeleton'
}

const sizeMap = {
  sm: { spinner: 'h-4 w-4', container: 'py-4', label: 'text-xs' },
  md: { spinner: 'h-8 w-8', container: 'py-12', label: 'text-sm' },
  lg: { spinner: 'h-12 w-12', container: 'py-16', label: 'text-base' },
}

const skeletonSizes = {
  sm: { lines: 2, height: 'h-3' },
  md: { lines: 3, height: 'h-4' },
  lg: { lines: 4, height: 'h-5' },
}

export default function LoadingSpinner({
  size = 'md',
  label = 'Loading...',
  variant = 'spinner',
}: LoadingSpinnerProps) {
  const sizes = sizeMap[size]

  if (variant === 'skeleton') {
    const skeleton = skeletonSizes[size]
    return (
      <motion.div
        role="status"
        aria-live="polite"
        aria-label={label}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full space-y-3 p-4"
      >
        {Array.from({ length: skeleton.lines }).map((_, i) => (
          <motion.div
            key={i}
            className={`skeleton ${skeleton.height} rounded-lg`}
            style={{
              width: `${70 + Math.random() * 30}%`,
            }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.3,
              delay: i * 0.1,
              ease: 'easeOut',
            }}
          />
        ))}
        <span className="sr-only">{label}</span>
      </motion.div>
    )
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={label}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`flex flex-col items-center justify-center ${sizes.container}`}
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        <Loader2 className={`${sizes.spinner} text-accent`} />
      </motion.div>

      <motion.p
        className={`${sizes.label} mt-3 text-text-secondary font-medium`}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        {label}
      </motion.p>

      <motion.div
        className="mt-4 flex gap-1.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-accent"
            animate={{
              scale: [1, 1.4, 1],
              opacity: [0.4, 1, 0.4],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </motion.div>

      <span className="sr-only">{label}</span>
    </motion.div>
  )
}
