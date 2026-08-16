import { motion } from 'framer-motion'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

export default function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <motion.div
      className="mb-6 flex items-start justify-between gap-4"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      role="banner"
      aria-label={`${title} page header`}
    >
      <div className="min-w-0 flex-1">
        <motion.h1
          variants={itemVariants}
          className="text-2xl font-bold tracking-tight text-gradient"
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p
            variants={itemVariants}
            className="mt-1.5 text-sm text-text-secondary leading-relaxed"
          >
            {description}
          </motion.p>
        )}
      </div>
      {actions && (
        <motion.div
          variants={itemVariants}
          className="flex items-center gap-2 shrink-0"
        >
          {actions}
        </motion.div>
      )}
    </motion.div>
  )
}
