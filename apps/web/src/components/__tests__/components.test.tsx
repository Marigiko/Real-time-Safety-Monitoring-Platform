import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import MetricCard from '@/components/MetricCard'
import StatusBadge from '@/components/StatusBadge'
import LoadingSpinner from '@/components/LoadingSpinner'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'

describe('MetricCard', () => {
  it('renders title and value', () => {
    render(<MetricCard title="Test Metric" value={42} icon={<svg />} />)
    expect(screen.getByText('Test Metric')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('renders trend when provided', () => {
    render(<MetricCard title="Test" value={10} trend="up" trendValue="+5" icon={<svg />} />)
    expect(screen.getByText('+5')).toBeInTheDocument()
  })

  it('renders sparkline when provided', () => {
    render(<MetricCard title="Test" value={10} sparkline={[1, 2, 3, 4, 5]} icon={<svg />} />)
    const sparklineContainer = document.querySelector('.mt-3')
    expect(sparklineContainer).toBeInTheDocument()
  })
})

describe('StatusBadge', () => {
  it('renders health badge', () => {
    render(<StatusBadge status="healthy" />)
    expect(screen.getByText('healthy')).toBeInTheDocument()
  })

  it('renders severity badge for CRITICAL', () => {
    render(<StatusBadge status="CRITICAL" variant="severity" />)
    expect(screen.getByText('CRITICAL')).toBeInTheDocument()
  })

  it('renders severity badge for WARNING', () => {
    render(<StatusBadge status="WARNING" variant="severity" />)
    expect(screen.getByText('WARNING')).toBeInTheDocument()
  })

  it('renders severity badge for INFO', () => {
    render(<StatusBadge status="INFO" variant="severity" />)
    expect(screen.getByText('INFO')).toBeInTheDocument()
  })
})

describe('LoadingSpinner', () => {
  it('renders with default size', () => {
    render(<LoadingSpinner />)
    const spinner = document.querySelector('.animate-spin')
    expect(spinner).toBeInTheDocument()
    expect(spinner).toHaveClass('h-8')
    expect(spinner).toHaveClass('w-8')
  })

  it('renders with small size', () => {
    render(<LoadingSpinner size="sm" />)
    const spinner = document.querySelector('.animate-spin')
    expect(spinner).toHaveClass('h-4')
    expect(spinner).toHaveClass('w-4')
  })

  it('renders with large size', () => {
    render(<LoadingSpinner size="lg" />)
    const spinner = document.querySelector('.animate-spin')
    expect(spinner).toHaveClass('h-12')
    expect(spinner).toHaveClass('w-12')
  })
})

describe('EmptyState', () => {
  it('renders title', () => {
    render(<EmptyState title="No data" />)
    expect(screen.getByText('No data')).toBeInTheDocument()
  })

  it('renders description when provided', () => {
    render(<EmptyState title="No data" description="Try again later" />)
    expect(screen.getByText('Try again later')).toBeInTheDocument()
  })
})

describe('PageHeader', () => {
  it('renders title', () => {
    render(<PageHeader title="Dashboard" />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('renders description when provided', () => {
    render(<PageHeader title="Dashboard" description="Overview" />)
    expect(screen.getByText('Overview')).toBeInTheDocument()
  })

  it('renders actions when provided', () => {
    render(<PageHeader title="Dashboard" actions={<button>Click</button>} />)
    expect(screen.getByText('Click')).toBeInTheDocument()
  })
})
