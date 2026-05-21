import { describe, it, expect } from 'vitest'
import { getInfraServices, getPipelineNodes, getPipelineEdges } from '@/api/client'

describe('API Client - Static Functions', () => {
  describe('getInfraServices', () => {
    it('returns all infrastructure services', () => {
      const services = getInfraServices()
      expect(services).toHaveLength(5)
      expect(services.map(s => s.name)).toContain('Kafka')
      expect(services.map(s => s.name)).toContain('RabbitMQ')
      expect(services.map(s => s.name)).toContain('PostgreSQL')
      expect(services.map(s => s.name)).toContain('MQTT Broker')
      expect(services.map(s => s.name)).toContain('Zookeeper')
    })

    it('each service has required fields', () => {
      const services = getInfraServices()
      for (const svc of services) {
        expect(svc).toHaveProperty('name')
        expect(svc).toHaveProperty('type')
        expect(svc).toHaveProperty('port')
        expect(svc).toHaveProperty('status')
      }
    })
  })

  describe('getPipelineNodes', () => {
    it('returns all pipeline nodes', () => {
      const nodes = getPipelineNodes()
      expect(nodes).toHaveLength(6)
    })

    it('nodes are in correct order', () => {
      const nodes = getPipelineNodes()
      expect(nodes[0].id).toBe('mqtt')
      expect(nodes[1].id).toBe('ingestion')
      expect(nodes[2].id).toBe('kafka')
      expect(nodes[3].id).toBe('processing')
      expect(nodes[4].id).toBe('rabbitmq')
      expect(nodes[5].id).toBe('alerts')
    })

    it('each node has required fields', () => {
      const nodes = getPipelineNodes()
      for (const node of nodes) {
        expect(node).toHaveProperty('id')
        expect(node).toHaveProperty('name')
        expect(node).toHaveProperty('type')
        expect(node).toHaveProperty('status')
      }
    })
  })

  describe('getPipelineEdges', () => {
    it('returns all pipeline edges', () => {
      const edges = getPipelineEdges()
      expect(edges).toHaveLength(5)
    })

    it('edges connect nodes in order', () => {
      const edges = getPipelineEdges()
      expect(edges[0].from).toBe('mqtt')
      expect(edges[0].to).toBe('ingestion')
      expect(edges[1].from).toBe('ingestion')
      expect(edges[1].to).toBe('kafka')
      expect(edges[2].from).toBe('kafka')
      expect(edges[2].to).toBe('processing')
      expect(edges[3].from).toBe('processing')
      expect(edges[3].to).toBe('rabbitmq')
      expect(edges[4].from).toBe('rabbitmq')
      expect(edges[4].to).toBe('alerts')
    })
  })
})
