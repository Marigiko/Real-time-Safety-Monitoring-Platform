import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import LoadingSpinner from '../loading-spinner'
import EmptyState from '../empty-state'
import PageHeader from '../page-header'
import StatusBadge from '../status-badge'

describe('LoadingSpinner', () => {
  it('renders with default size', () => {
    render(<LoadingSpinner />)
    const svg = document.querySelector('svg')
    expect(svg).toBeTruthy()
    expect(svg?.classList.contains('h-8')).toBe(true)
  })

  it('renders with small size', () => {
    render(<LoadingSpinner size="sm" />)
    const svg = document.querySelector('svg')
    expect(svg?.classList.contains('h-4')).toBe(true)
  })

  it('renders with large size', () => {
    render(<LoadingSpinner size="lg" />)
    const svg = document.querySelector('svg')
    expect(svg?.classList.contains('h-12')).toBe(true)
  })
})

describe('EmptyState', () => {
  it('renders title', () => {
    render(<EmptyState title="No data" />)
    expect(screen.getByText('No data')).toBeTruthy()
  })

  it('renders description when provided', () => {
    render(<EmptyState title="No data" description="Try again later" />)
    expect(screen.getByText('Try again later')).toBeTruthy()
  })

  it('renders custom icon when provided', () => {
    render(<EmptyState title="No data" icon={<div data-testid="custom-icon" />} />)
    expect(screen.getByTestId('custom-icon')).toBeTruthy()
  })
})

describe('PageHeader', () => {
  it('renders title', () => {
    render(<PageHeader title="Dashboard" />)
    expect(screen.getByText('Dashboard')).toBeTruthy()
  })

  it('renders description when provided', () => {
    render(<PageHeader title="Dashboard" description="Overview" />)
    expect(screen.getByText('Overview')).toBeTruthy()
  })

  it('renders actions when provided', () => {
    render(<PageHeader title="Dashboard" actions={<button>Click</button>} />)
    expect(screen.getByText('Click')).toBeTruthy()
  })
})

describe('StatusBadge', () => {
  it('renders severity variant', () => {
    render(<StatusBadge status="CRITICAL" variant="severity" />)
    expect(screen.getByText('CRITICAL')).toBeTruthy()
  })

  it('renders health variant', () => {
    render(<StatusBadge status="healthy" variant="health" />)
    expect(screen.getByText('healthy')).toBeTruthy()
  })

  it('renders warning severity', () => {
    render(<StatusBadge status="WARNING" variant="severity" />)
    expect(screen.getByText('WARNING')).toBeTruthy()
  })

  it('renders info severity', () => {
    render(<StatusBadge status="INFO" variant="severity" />)
    expect(screen.getByText('INFO')).toBeTruthy()
  })

  it('renders degraded health', () => {
    render(<StatusBadge status="degraded" variant="health" />)
    expect(screen.getByText('degraded')).toBeTruthy()
  })
})
