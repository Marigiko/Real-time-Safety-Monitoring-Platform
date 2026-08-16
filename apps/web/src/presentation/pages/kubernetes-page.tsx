import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Box,
  Cpu,
  HardDrive,
  Activity,
  Server,
  Layers,
  RefreshCw,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  Zap,
  Database,
  Globe,
  Container,
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { toast } from 'sonner'
import clsx from 'clsx'

import { PageErrorBoundary } from '@/presentation/error-boundaries/page-error-boundary'
import PageHeader from '@/presentation/components/ui/page-header'
import MetricCard from '@/presentation/components/ui/metric-card'
import StatusBadge from '@/presentation/components/ui/status-badge'
import { useHealth } from '@/application/hooks/use-health'
import { useOnlineStatus } from '@/application/hooks/use-online-status'

// ─── Mock Data ───────────────────────────────────────────────────────────────

interface Pod {
  id: string
  name: string
  namespace: string
  status: 'Running' | 'Pending' | 'Succeeded' | 'Failed' | 'CrashLoopBackOff'
  restarts: number
  age: string
  cpu: number
  memory: number
  node: string
  ready: boolean
}

interface Node {
  id: string
  name: string
  role: 'control-plane' | 'worker'
  status: 'healthy' | 'warning' | 'critical'
  cpu: number
  memory: number
  pods: number
  maxPods: number
  region: string
  version: string
}

interface Deployment {
  id: string
  name: string
  namespace: string
  replicas: number
  ready: number
  updated: number
  available: number
  strategy: 'RollingUpdate' | 'Recreate'
  progress: number
  status: 'progressing' | 'complete' | 'failed'
}

const podsMock: Pod[] = [
  { id: 'p1', name: 'ingestion-service-7d9f8b6c4-x2k9p', namespace: 'default', status: 'Running', restarts: 0, age: '3d', cpu: 45, memory: 62, node: 'worker-1', ready: true },
  { id: 'p2', name: 'processing-service-5c8d7e9f1-m4n2q', namespace: 'default', status: 'Running', restarts: 0, age: '3d', cpu: 78, memory: 84, node: 'worker-1', ready: true },
  { id: 'p3', name: 'alert-service-6b7c8d9e2-p5r3s', namespace: 'default', status: 'Running', restarts: 1, age: '3d', cpu: 23, memory: 41, node: 'worker-2', ready: true },
  { id: 'p4', name: 'api-gateway-8e9f0a1b3-t6u4v', namespace: 'default', status: 'Running', restarts: 0, age: '3d', cpu: 34, memory: 55, node: 'worker-2', ready: true },
  { id: 'p5', name: 'web-4a5b6c7d8-w7x5y', namespace: 'default', status: 'Running', restarts: 0, age: '3d', cpu: 12, memory: 28, node: 'worker-3', ready: true },
  { id: 'p6', name: 'kafka-0', namespace: 'kafka', status: 'Running', restarts: 0, age: '5d', cpu: 56, memory: 72, node: 'worker-1', ready: true },
  { id: 'p7', name: 'zookeeper-0', namespace: 'kafka', status: 'Running', restarts: 0, age: '5d', cpu: 18, memory: 35, node: 'worker-2', ready: true },
  { id: 'p8', name: 'rabbitmq-0', namespace: 'messaging', status: 'Running', restarts: 0, age: '5d', cpu: 29, memory: 48, node: 'worker-3', ready: true },
  { id: 'p9', name: 'postgres-0', namespace: 'database', status: 'Running', restarts: 0, age: '5d', cpu: 41, memory: 67, node: 'worker-3', ready: true },
  { id: 'p10', name: 'metrics-collector-9g0h1i2j4-k8l6m', namespace: 'monitoring', status: 'Running', restarts: 2, age: '2d', cpu: 15, memory: 22, node: 'worker-2', ready: true },
  { id: 'p11', name: 'log-aggregator-1a2b3c4d5-e6f7g', namespace: 'monitoring', status: 'Pending', restarts: 0, age: '2m', cpu: 0, memory: 0, node: '-', ready: false },
  { id: 'p12', name: 'cache-sidecar-2m3n4o5p6-q8r9s', namespace: 'default', status: 'CrashLoopBackOff', restarts: 8, age: '1d', cpu: 0, memory: 0, node: 'worker-1', ready: false },
]

const nodesMock: Node[] = [
  { id: 'n1', name: 'control-plane-01', role: 'control-plane', status: 'healthy', cpu: 32, memory: 58, pods: 12, maxPods: 110, region: 'us-east-1a', version: 'v1.28.4' },
  { id: 'n2', name: 'worker-01', role: 'worker', status: 'healthy', cpu: 64, memory: 71, pods: 28, maxPods: 110, region: 'us-east-1a', version: 'v1.28.4' },
  { id: 'n3', name: 'worker-02', role: 'worker', status: 'warning', cpu: 82, memory: 89, pods: 35, maxPods: 110, region: 'us-east-1b', version: 'v1.28.4' },
  { id: 'n4', name: 'worker-03', role: 'worker', status: 'healthy', cpu: 45, memory: 52, pods: 19, maxPods: 110, region: 'us-east-1c', version: 'v1.28.4' },
]

const deploymentsMock: Deployment[] = [
  { id: 'd1', name: 'ingestion-service', namespace: 'default', replicas: 3, ready: 3, updated: 3, available: 3, strategy: 'RollingUpdate', progress: 100, status: 'complete' },
  { id: 'd2', name: 'processing-service', namespace: 'default', replicas: 2, ready: 2, updated: 2, available: 2, strategy: 'RollingUpdate', progress: 100, status: 'complete' },
  { id: 'd3', name: 'alert-service', namespace: 'default', replicas: 2, ready: 1, updated: 2, available: 1, strategy: 'RollingUpdate', progress: 50, status: 'progressing' },
  { id: 'd4', name: 'api-gateway', namespace: 'default', replicas: 2, ready: 2, updated: 2, available: 2, strategy: 'RollingUpdate', progress: 100, status: 'complete' },
]

const cpuHistory = [
  { time: '00:00', value: 38 }, { time: '04:00', value: 42 }, { time: '08:00', value: 56 },
  { time: '12:00', value: 64 }, { time: '16:00', value: 58 }, { time: '20:00', value: 48 },
  { time: '24:00', value: 44 },
]

const memoryHistory = [
  { time: '00:00', value: 62 }, { time: '04:00', value: 65 }, { time: '08:00', value: 72 },
  { time: '12:00', value: 78 }, { time: '16:00', value: 74 }, { time: '20:00', value: 69 },
  { time: '24:00', value: 68 },
]

const podDistribution = [
  { namespace: 'default', pods: 6 },
  { namespace: 'kafka', pods: 2 },
  { namespace: 'messaging', pods: 1 },
  { namespace: 'database', pods: 1 },
  { namespace: 'monitoring', pods: 2 },
]

// ─── Animation Variants ──────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  },
}

const cardVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: 0.2 },
  },
}

// ─── Pod Status Config ───────────────────────────────────────────────────────

const podStatusConfig: Record<Pod['status'], { color: string; bg: string; glow: string; icon: typeof CircleCheck }> = {
  Running: { color: 'text-status-success', bg: 'bg-status-success', glow: 'shadow-glow-success', icon: CircleCheck },
  Pending: { color: 'text-status-warning', bg: 'bg-status-warning', glow: 'shadow-glow-warning', icon: Clock },
  Succeeded: { color: 'text-status-success', bg: 'bg-status-success', glow: 'shadow-glow-success', icon: CircleCheck },
  Failed: { color: 'text-status-danger', bg: 'bg-status-danger', glow: 'shadow-glow-danger', icon: CircleX },
  CrashLoopBackOff: { color: 'text-status-danger', bg: 'bg-status-danger', glow: 'shadow-glow-danger', icon: CircleX },
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

function PodStatusDot({ status }: { status: Pod['status'] }) {
  const config = podStatusConfig[status]
  const isHealthy = status === 'Running' || status === 'Succeeded'

  return (
    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
      {!isHealthy && (
        <span className={clsx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-75', config.bg)} />
      )}
      <span className={clsx('relative inline-flex h-2.5 w-2.5 rounded-full', config.bg)} />
    </span>
  )
}

function ProgressBar({ value, status = 'info', className }: { value: number; status?: 'success' | 'warning' | 'danger' | 'info'; className?: string }) {
  const colorMap = {
    success: 'from-status-success to-emerald-400',
    warning: 'from-status-warning to-amber-400',
    danger: 'from-status-danger to-red-400',
    info: 'from-accent to-violet-400',
  }

  return (
    <div className={clsx('h-1.5 w-full rounded-full bg-bg-elevated overflow-hidden', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className={clsx('h-full rounded-full bg-gradient-to-r', colorMap[status])}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(value, 100)}%` }}
        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
      />
    </div>
  )
}



function DeploymentRollout({ deployment }: { deployment: Deployment }) {
  const isComplete = deployment.status === 'complete'
  const isFailed = deployment.status === 'failed'

  return (
    <motion.div
      className={clsx(
        'relative overflow-hidden rounded-xl border p-4 transition-all duration-300',
        isComplete
          ? 'border-status-success/20 bg-status-success/5'
          : isFailed
            ? 'border-status-danger/20 bg-status-danger/5'
            : 'border-accent/20 bg-accent/5'
      )}
      variants={cardVariants}
      whileHover={{ scale: 1.01, y: -2 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {/* Animated shimmer for in-progress deployments */}
      {!isComplete && !isFailed && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      )}

      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={clsx(
              'flex h-10 w-10 items-center justify-center rounded-lg',
              isComplete ? 'bg-status-success/10' : isFailed ? 'bg-status-danger/10' : 'bg-accent/10'
            )}>
              {isComplete ? (
                <CircleCheck className="h-5 w-5 text-status-success" />
              ) : isFailed ? (
                <CircleX className="h-5 w-5 text-status-danger" />
              ) : (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                >
                  <RefreshCw className="h-5 w-5 text-accent" />
                </motion.div>
              )}
            </div>
            <div>
              <h4 className="text-sm font-medium text-text-primary font-mono">{deployment.name}</h4>
              <p className="text-xs text-text-secondary mt-0.5">{deployment.namespace} / {deployment.strategy}</p>
            </div>
          </div>
          <StatusBadge
            status={isComplete ? 'healthy' : isFailed ? 'unhealthy' : 'degraded'}
            pulse={!isComplete}
          />
        </div>

        {/* Replica counters */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: 'Ready', value: deployment.ready, total: deployment.replicas },
            { label: 'Updated', value: deployment.updated, total: deployment.replicas },
            { label: 'Available', value: deployment.available, total: deployment.replicas },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <p className="text-xs text-text-secondary">{item.label}</p>
              <p className={clsx(
                'text-lg font-semibold font-mono mt-0.5',
                item.value === item.total ? 'text-status-success' : 'text-text-primary'
              )}>
                {item.value}<span className="text-text-secondary text-sm">/{item.total}</span>
              </p>
            </div>
          ))}
        </div>

        {/* Rollout progress bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-text-secondary">Rollout Progress</span>
            <span className="text-xs font-mono text-text-primary">{deployment.progress}%</span>
          </div>
          <ProgressBar
            value={deployment.progress}
            status={isComplete ? 'success' : isFailed ? 'danger' : 'info'}
          />
        </div>
      </div>
    </motion.div>
  )
}

function NodeHealthCard({ node }: { node: Node }) {
  const cpuStatus = node.cpu > 80 ? 'danger' : node.cpu > 60 ? 'warning' : 'success'
  const memStatus = node.memory > 85 ? 'danger' : node.memory > 70 ? 'warning' : 'success'
  const podStatus = (node.pods / node.maxPods) > 0.9 ? 'danger' : (node.pods / node.maxPods) > 0.7 ? 'warning' : 'success'

  return (
    <motion.div
      className="relative overflow-hidden rounded-xl border border-bg-border bg-gradient-glass p-5 backdrop-blur-md transition-all duration-300 hover:shadow-card-hover hover:border-bg-elevated hover:scale-[1.01]"
      variants={cardVariants}
      whileHover={{ scale: 1.01, y: -2 }}
      whileTap={{ scale: 0.99 }}
      role="article"
      tabIndex={0}
      aria-label={`Node ${node.name}, status: ${node.status}`}
    >
      {/* Status glow */}
      <div className={clsx(
        'absolute -right-6 -top-6 h-20 w-20 rounded-full blur-3xl',
        node.status === 'healthy' ? 'bg-status-success/20' : node.status === 'warning' ? 'bg-status-warning/20' : 'bg-status-danger/20'
      )} aria-hidden="true" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={clsx(
              'flex h-11 w-11 items-center justify-center rounded-xl',
              node.role === 'control-plane' ? 'bg-gradient-to-br from-accent/20 to-violet-500/20 border border-accent/30' : 'bg-gradient-to-br from-bg-elevated to-bg-card border border-bg-border'
            )}>
              <Server className={clsx('h-5 w-5', node.role === 'control-plane' ? 'text-accent' : 'text-text-secondary')} />
            </div>
            <div>
              <h4 className="text-sm font-medium text-text-primary font-mono truncate max-w-[140px]">{node.name}</h4>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={clsx(
                  'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider',
                  node.role === 'control-plane' ? 'bg-accent/10 text-accent' : 'bg-bg-elevated text-text-secondary'
                )}>
                  {node.role}
                </span>
                <span className="text-[10px] text-text-muted">{node.region}</span>
              </div>
            </div>
          </div>
          <StatusBadge status={node.status} pulse={node.status !== 'healthy'} />
        </div>

        {/* Resource gauges */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5">
                <Cpu className="h-3 w-3 text-text-secondary" />
                <span className="text-[11px] text-text-secondary">CPU</span>
              </div>
              <span className={clsx('text-[11px] font-mono font-medium', cpuStatus === 'success' ? 'text-status-success' : cpuStatus === 'warning' ? 'text-status-warning' : 'text-status-danger')}>
                {node.cpu}%
              </span>
            </div>
            <ProgressBar value={node.cpu} status={cpuStatus} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5">
                <Database className="h-3 w-3 text-text-secondary" />
                <span className="text-[11px] text-text-secondary">Memory</span>
              </div>
              <span className={clsx('text-[11px] font-mono font-medium', memStatus === 'success' ? 'text-status-success' : memStatus === 'warning' ? 'text-status-warning' : 'text-status-danger')}>
                {node.memory}%
              </span>
            </div>
            <ProgressBar value={node.memory} status={memStatus} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5">
                <Container className="h-3 w-3 text-text-secondary" />
                <span className="text-[11px] text-text-secondary">Pods</span>
              </div>
              <span className={clsx('text-[11px] font-mono font-medium', podStatus === 'success' ? 'text-status-success' : podStatus === 'warning' ? 'text-status-warning' : 'text-status-danger')}>
                {node.pods}/{node.maxPods}
              </span>
            </div>
            <ProgressBar value={(node.pods / node.maxPods) * 100} status={podStatus} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between text-[10px] text-text-muted border-t border-bg-border pt-3">
          <span className="flex items-center gap-1">
            <Globe className="h-3 w-3" />
            {node.version}
          </span>
          <span className="flex items-center gap-1">
            <Zap className="h-3 w-3" />
            {node.maxPods - node.pods} available
          </span>
        </div>
      </div>
    </motion.div>
  )
}

function ResourceChart({ title, data, dataKey, gradientId, color, icon: Icon }: {
  title: string
  data: { time: string; value: number }[]
  dataKey: string
  gradientId: string
  color: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <motion.div
      className="rounded-xl border border-bg-border bg-gradient-glass p-5 backdrop-blur-md"
      variants={cardVariants}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 border border-accent/20">
            <Icon className="h-4 w-4 text-accent" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-text-primary">{title}</h3>
            <p className="text-[11px] text-text-secondary">Last 24 hours</p>
          </div>
        </div>
        <motion.button
          type="button"
          className="btn btn-ghost p-2"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => toast.info('Data refreshed', { description: `${title} metrics updated` })}
          aria-label={`Refresh ${title}`}
        >
          <RefreshCw className="h-4 w-4" />
        </motion.button>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(17, 24, 39, 0.95)',
                border: '1px solid rgba(75, 85, 99, 0.5)',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#F9FAFB',
                backdropFilter: 'blur(8px)',
              }}
              labelStyle={{ color: '#9CA3AF' }}
              formatter={(value: number) => [`${value}%`, title]}
            />
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 4, fill: color, stroke: '#1F2937', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}

function PodDistributionChart() {
  const colors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444']

  return (
    <motion.div
      className="rounded-xl border border-bg-border bg-gradient-glass p-5 backdrop-blur-md"
      variants={cardVariants}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 border border-violet-500/20">
            <Layers className="h-4 w-4 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-text-primary">Pods by Namespace</h3>
            <p className="text-[11px] text-text-secondary">Distribution overview</p>
          </div>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={podDistribution} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
            <XAxis dataKey="namespace" tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(17, 24, 39, 0.95)',
                border: '1px solid rgba(75, 85, 99, 0.5)',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#F9FAFB',
                backdropFilter: 'blur(8px)',
              }}
              labelStyle={{ color: '#9CA3AF' }}
            />
            <Bar dataKey="pods" radius={[4, 4, 0, 0]}>
              {podDistribution.map((_, index) => (
                <motion.rect
                  key={`cell-${index}`}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  fill={colors[index % colors.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}

function PodCard({ pod, index }: { pod: Pod; index: number }) {
  const statusConfig = podStatusConfig[pod.status]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, delay: index * 0.03 }}
      className={clsx(
        'group relative overflow-hidden rounded-xl border p-4 transition-all duration-300 cursor-pointer',
        'hover:shadow-card-hover hover:scale-[1.01] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
        pod.ready ? 'border-bg-border bg-gradient-glass backdrop-blur-md' : 'border-status-danger/30 bg-status-danger/5'
      )}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      role="article"
      tabIndex={0}
      aria-label={`Pod ${pod.name}, status: ${pod.status}, namespace: ${pod.namespace}`}
    >
      {/* Status indicator line */}
      <motion.div
        className={clsx('absolute left-0 top-0 h-full w-1 rounded-l-xl', statusConfig.bg)}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.3, delay: index * 0.05 }}
        aria-hidden="true"
      />

      <div className="relative z-10 pl-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <PodStatusDot status={pod.status} />
              <h4 className="text-sm font-medium text-text-primary font-mono truncate">{pod.name}</h4>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="inline-flex items-center rounded-md bg-bg-elevated px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                {pod.namespace}
              </span>
              <span className="flex items-center gap-1 text-[10px] text-text-muted">
                <Clock className="h-3 w-3" />
                {pod.age}
              </span>
            </div>
          </div>
          <motion.button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary opacity-0 transition-opacity group-hover:opacity-100 hover:bg-bg-elevated hover:text-text-primary"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            aria-label={`View details for ${pod.name}`}
            onClick={() => toast.info('Pod details', { description: `Opening details for ${pod.name}` })}
          >
            <ChevronRight className="h-4 w-4" />
          </motion.button>
        </div>

        {/* Resource mini-charts */}
        {pod.ready && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-text-secondary flex items-center gap-1">
                  <Cpu className="h-3 w-3" /> CPU
                </span>
                <span className="text-[10px] font-mono text-text-primary">{pod.cpu}%</span>
              </div>
              <div className="flex gap-0.5 h-4 items-end" aria-hidden="true">
                {Array.from({ length: 8 }).map((_, i) => {
                  const h = Math.random() * 100
                  return (
                    <motion.div
                      key={i}
                      className={clsx('flex-1 rounded-sm', h > 75 ? 'bg-status-danger' : h > 50 ? 'bg-status-warning' : 'bg-accent')}
                      style={{ opacity: 0.3 + (h / 100) * 0.7 }}
                      initial={{ height: 0 }}
                      animate={{ height: `${(h / 100) * 100}%` }}
                      transition={{ duration: 0.4, delay: i * 0.03 }}
                    />
                  )
                })}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-text-secondary flex items-center gap-1">
                  <HardDrive className="h-3 w-3" /> Memory
                </span>
                <span className="text-[10px] font-mono text-text-primary">{pod.memory}%</span>
              </div>
              <div className="flex gap-0.5 h-4 items-end" aria-hidden="true">
                {Array.from({ length: 8 }).map((_, i) => {
                  const h = Math.random() * 100
                  return (
                    <motion.div
                      key={i}
                      className={clsx('flex-1 rounded-sm', h > 75 ? 'bg-status-danger' : h > 50 ? 'bg-status-warning' : 'bg-violet-400')}
                      style={{ opacity: 0.3 + (h / 100) * 0.7 }}
                      initial={{ height: 0 }}
                      animate={{ height: `${(h / 100) * 100}%` }}
                      transition={{ duration: 0.4, delay: i * 0.03 }}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer with node and restarts */}
        <div className="mt-3 flex items-center justify-between text-[10px] text-text-muted border-t border-bg-border pt-2">
          <span className="flex items-center gap-1">
            <Server className="h-3 w-3" />
            {pod.node}
          </span>
          {pod.restarts > 0 && (
            <span className="flex items-center gap-1 text-status-warning">
              <RefreshCw className="h-3 w-3" />
              {pod.restarts} restart{pod.restarts > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function KubernetesPage() {
  useHealth(30000)
  useOnlineStatus()
  const [selectedNamespace, setSelectedNamespace] = useState<string>('all')

  const namespaces = useMemo(() => {
    const ns = new Set(podsMock.map((p) => p.namespace))
    return ['all', ...Array.from(ns)]
  }, [])

  const filteredPods = useMemo(() => {
    if (selectedNamespace === 'all') return podsMock
    return podsMock.filter((p) => p.namespace === selectedNamespace)
  }, [selectedNamespace])

  const stats = useMemo(() => ({
    totalPods: podsMock.length,
    runningPods: podsMock.filter((p) => p.status === 'Running').length,
    failedPods: podsMock.filter((p) => p.status === 'Failed' || p.status === 'CrashLoopBackOff').length,
    totalNodes: nodesMock.length,
    healthyNodes: nodesMock.filter((n) => n.status === 'healthy').length,
    avgCpu: Math.round(nodesMock.reduce((acc, n) => acc + n.cpu, 0) / nodesMock.length),
    avgMemory: Math.round(nodesMock.reduce((acc, n) => acc + n.memory, 0) / nodesMock.length),
    totalNamespaces: namespaces.length - 1,
  }), [namespaces])

  const headerActions = (
    <div className="flex items-center gap-2">
      <motion.button
        type="button"
        className="btn btn-ghost gap-2"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => toast.info('Refreshing cluster data...', { description: 'Fetching latest metrics from Kubernetes API' })}
        aria-label="Refresh cluster data"
      >
        <RefreshCw className="h-4 w-4" />
        <span className="hidden sm:inline">Refresh</span>
      </motion.button>
      <motion.button
        type="button"
        className="btn btn-primary gap-2"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => toast.success('Scaling initiated', { description: 'Deployment scaling operation started' })}
        aria-label="Scale deployment"
      >
        <Zap className="h-4 w-4" />
        <span className="hidden sm:inline">Scale</span>
      </motion.button>
    </div>
  )

  return (
    <PageErrorBoundary>
      <motion.div
        className="space-y-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <PageHeader
          title="Kubernetes"
          description="Cluster health, pod status, and resource utilization"
          actions={headerActions}
        />

        {/* Stats Overview */}
        <motion.div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" variants={containerVariants}>
          <MetricCard
            title="Total Pods"
            value={stats.totalPods}
            icon={<Box className="h-5 w-5" />}
            status="info"
            trend="up"
            trendValue="+2 this week"
            sparkline={[18, 20, 22, 21, 23, 24, 24]}
          />
          <MetricCard
            title="Running"
            value={stats.runningPods}
            icon={<CircleCheck className="h-5 w-5" />}
            status="success"
            trend="neutral"
            trendValue={`${stats.failedPods} failing`}
            sparkline={[16, 17, 18, 17, 18, 18, 19]}
          />
          <MetricCard
            title="Nodes"
            value={`${stats.healthyNodes}/${stats.totalNodes}`}
            icon={<Server className="h-5 w-5" />}
            status="success"
            trend="up"
            trendValue="All healthy"
            sparkline={[3, 3, 3, 4, 4, 4, 4]}
          />
          <MetricCard
            title="Avg CPU"
            value={`${stats.avgCpu}%`}
            icon={<Cpu className="h-5 w-5" />}
            status={stats.avgCpu > 70 ? 'warning' : 'success'}
            trend="down"
            trendValue="-5% from yesterday"
            sparkline={[52, 48, 55, 58, 52, 48, 44]}
          />
        </motion.div>

        {/* Node Health Section */}
        <motion.section variants={itemVariants} aria-labelledby="node-health-heading">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-accent" aria-hidden="true" />
              <h2 id="node-health-heading" className="text-lg font-semibold text-text-primary">Node Health</h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-status-success" /> Healthy: {stats.healthyNodes}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-status-warning" /> Warning: {nodesMock.filter((n) => n.status === 'warning').length}
              </span>
            </div>
          </div>
          <motion.div
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {nodesMock.map((node) => (
              <NodeHealthCard key={node.id} node={node} />
            ))}
          </motion.div>
        </motion.section>

        {/* Deployment Rollouts */}
        <motion.section variants={itemVariants} aria-labelledby="deployments-heading">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-accent" aria-hidden="true" />
              <h2 id="deployments-heading" className="text-lg font-semibold text-text-primary">Deployment Rollouts</h2>
            </div>
            <span className="text-xs text-text-secondary">
              {deploymentsMock.filter((d) => d.status === 'progressing').length} in progress
            </span>
          </div>
          <motion.div
            className="grid gap-4 sm:grid-cols-2"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {deploymentsMock.map((deployment) => (
              <DeploymentRollout key={deployment.id} deployment={deployment} />
            ))}
          </motion.div>
        </motion.section>

        {/* Resource Consumption Charts */}
        <motion.section variants={itemVariants} aria-labelledby="resource-charts-heading">
          <div className="flex items-center gap-2 mb-4">
            <HardDrive className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 id="resource-charts-heading" className="text-lg font-semibold text-text-primary">Resource Consumption</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ResourceChart
              title="CPU Usage"
              data={cpuHistory}
              dataKey="value"
              gradientId="cpuGradient"
              color="#3B82F6"
              icon={Cpu}
            />
            <ResourceChart
              title="Memory Usage"
              data={memoryHistory}
              dataKey="value"
              gradientId="memoryGradient"
              color="#8B5CF6"
              icon={Database}
            />
          </div>
          <div className="mt-4">
            <PodDistributionChart />
          </div>
        </motion.section>

        {/* Pod Status Grid */}
        <motion.section variants={itemVariants} aria-labelledby="pods-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Container className="h-5 w-5 text-accent" aria-hidden="true" />
              <h2 id="pods-heading" className="text-lg font-semibold text-text-primary">Pods</h2>
              <span className="text-xs text-text-secondary bg-bg-elevated px-2 py-0.5 rounded-full">
                {filteredPods.length} total
              </span>
            </div>
            <div className="flex items-center gap-2">
              {/* Namespace filter */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-bg-card border border-bg-border" role="tablist" aria-label="Filter by namespace">
                {namespaces.map((ns) => (
                  <motion.button
                    key={ns}
                    type="button"
                    role="tab"
                    aria-selected={selectedNamespace === ns}
                    className={clsx(
                      'px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200',
                      selectedNamespace === ns
                        ? 'bg-accent text-white shadow-glow-sm'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated'
                    )}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedNamespace(ns)}
                  >
                    {ns === 'all' ? 'All' : ns}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedNamespace}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {filteredPods.map((pod, index) => (
                <PodCard key={pod.id} pod={pod} index={index} />
              ))}
            </motion.div>
          </AnimatePresence>

          {filteredPods.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 text-text-secondary"
            >
              <Container className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No pods found in this namespace</p>
            </motion.div>
          )}
        </motion.section>
      </motion.div>
    </PageErrorBoundary>
  )
}
