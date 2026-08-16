# RTSP v2.0 — Premium UX Design & Implementation Guide

## Vision

Transform RTSP from a functional dashboard into a **premium industrial monitoring platform** that rivals Datadog, Grafana Cloud, and Linear in visual polish and user experience.

## Design Principles for v2.0

1. **Fluid Motion** — Every transition is animated with purpose (150-300ms)
2. **Depth & Layering** — Glassmorphism, shadows, and elevation create visual hierarchy
3. **Live Data Visualization** — Charts and metrics update smoothly in real-time
4. **Micro-interactions** — Hover states, focus rings, and click feedback everywhere
5. **Information Density** — Show more data without clutter through smart typography
6. **Delightful Details** — Gradient accents, glowing indicators, smooth curves

## Technical Upgrades

### Dependencies to Add
- `framer-motion` — Production-ready animations
- `@tanstack/react-virtual` — Virtualized lists/tables for high-frequency data
- `@tanstack/react-table` — Powerful table primitives
- `lucide-react` — Modern icon library (replace inline SVGs)
- `tailwindcss-animate` — Animation utilities for Tailwind
- `sonner` — Toast notifications
- `vaul` — Drawer component

### Dependencies to Upgrade
- TailwindCSS 3 → 4 (new CSS-first config, better performance)
- Keep React 19, Vite 6

## Color System Enhancement

### New Accent Palette
```css
--accent-primary: #3B82F6;
--accent-glow: rgba(59, 130, 246, 0.4);
--accent-gradient: linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%);
```

### Glass Surfaces
```css
--glass-bg: rgba(31, 41, 55, 0.6);
--glass-border: rgba(75, 85, 99, 0.4);
--glass-blur: blur(12px);
```

### Glow Effects
```css
--glow-success: 0 0 20px rgba(16, 185, 129, 0.3);
--glow-warning: 0 0 20px rgba(245, 158, 11, 0.3);
--glow-danger: 0 0 20px rgba(239, 68, 68, 0.4);
```

## Component Redesigns

### 1. Sidebar
- Glassmorphism background
- Active item: gradient accent + subtle glow
- Hover: smooth background transition + icon scale
- Section dividers for grouping
- Animated collapse (width + opacity)

### 2. Topbar
- Blur backdrop
- Environment badge with color coding
- Live status indicators (pulsing dots)
- Search with Cmd+K hint
- Notification bell with shake animation on new alerts

### 3. Metric Cards
- Gradient background on hover
- Animated number counting
- Sparkline with gradient fill + glow
- Status indicator with pulse animation
- Subtle border glow based on status

### 4. Charts
- Gradient fills under lines
- Animated entry (draw on mount)
- Custom tooltips with glass styling
- Grid lines fade in
- Smooth data updates

### 5. Tables
- Virtualized rendering (@tanstack/react-virtual)
- Sticky headers
- Row hover with scale + glow
- Severity-based left border accent
- Smooth row entry animations

### 6. Topology View
- SVG-based animated connections
- Particles flowing along edges
- Node health: pulsing glow rings
- Real-time throughput counters
- Drag-to-rearrange nodes

### 7. Alerts/Incidents
- Severity-based color coding with animations
- Pulse ring for critical alerts
- Slide-in panel for details
- Action buttons with micro-interactions
- Timeline view for incident history

## Page-Specific Improvements

### Dashboard
- Animated counter for metrics
- Real-time sparkline that draws itself
- Status grid with hover expansion
- Live event feed with smooth entry

### Events Page
- Virtualized table (10k+ rows capable)
- Real-time filtering with debounce
- Severity heatmap column
- Expandable row details with animation

### Alerts Page
- Incident response workflow (Acknowledge → Resolve → Escalate)
- Split-view: list + detail panel
- Timeline visualization
- Bulk actions

### Topology Page
- Animated data flow between nodes
- Real-time health indicators
- Zoom/pan controls
- Node detail popovers

### Infrastructure Pages
- Kafka: broker grid with live metrics, partition visualization
- PostgreSQL: query latency chart, connection pool visualization
- Kubernetes: pod status grid, deployment rollout animation

## Animation Specifications

### Timing
- Micro-interactions: 150ms ease-out
- State changes: 200ms ease-in-out
- Page transitions: 300ms ease
- Data updates: 500ms ease

### Patterns
- Hover: scale(1.02) + brightness(1.1)
- Active: scale(0.98)
- Entry: opacity(0→1) + translateY(10px→0)
- Exit: opacity(1→0) + translateY(0→-10px)
- Pulse: opacity(1→0.5→1) over 2s infinite

## Accessibility (v2.0 Requirements)

- Full keyboard navigation (Tab, Enter, Escape, Arrow keys)
- ARIA labels on all interactive elements
- Focus-visible rings (2px accent glow)
- Reduced motion support (@prefers-reduced-motion)
- Screen reader announcements for live updates

## File Structure Changes

```
apps/web/src/
├── presentation/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── sidebar.tsx        # Glass sidebar with animations
│   │   │   ├── topbar.tsx         # Blur topbar with status
│   │   │   ├── layout.tsx         # Animated layout wrapper
│   │   │   └── index.ts
│   │   ├── ui/
│   │   │   ├── metric-card.tsx    # Animated card with glow
│   │   │   ├── status-badge.tsx    # Pulsing indicator
│   │   │   ├── sparkline.tsx      # Animated sparkline
│   │   │   ├── skeleton.tsx       # Shimmer loading
│   │   │   ├── toast.tsx          # Toast notifications
│   │   │   ├── tooltip.tsx        # Custom tooltip
│   │   │   ├── drawer.tsx         # Slide-out panel
│   │   │   └── index.ts
│   │   └── charts/
│   │       ├── area-chart.tsx     # Enhanced chart
│   │       ├── heatmap.tsx        # Heatmap visualization
│   │       └── topology-graph.tsx # Animated topology
│   ├── pages/
│   │   ├── dashboard-page.tsx     # Animated dashboard
│   │   ├── events-page.tsx        # Virtualized table
│   │   ├── alerts-page.tsx        # Incident workflow
│   │   ├── topology-page.tsx      # Animated flow
│   │   └── ...
├── shared/
│   ├── styles/
│   │   └── globals.css            # Tailwind 4 + custom
│   └── hooks/
│       └── use-animated-value.ts  # Number animation hook
```

## Implementation Order

1. **Foundation**: Dependencies, Tailwind 4 config, global styles
2. **Core Components**: Sidebar, Topbar, Layout with animations
3. **UI Components**: Metric cards, badges, skeletons, charts
4. **Pages**: Dashboard → Events → Alerts → Topology → Infrastructure
5. **Polish**: Accessibility, reduced motion, final touches

## Success Criteria

- [ ] All animations smooth (60fps)
- [ ] Virtualized table handles 10k+ rows
- [ ] Keyboard navigable
- [ ] Reduced motion respected
- [ ] Build passes
- [ ] Tests pass (update snapshots)
- [ ] Visual parity with reference platforms
