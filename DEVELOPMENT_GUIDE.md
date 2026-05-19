# Development Guide

## How to Add a New Microservice

### 1. Create the directory structure

```bash
mkdir -p apps/my-service/src/__tests__
```

### 2. Create package.json

```json
{
  "name": "@rtsp/my-service",
  "version": "0.1.0",
  "private": true,
  "description": "My Service Description",
  "main": "dist/main.js",
  "scripts": {
    "build": "tsc --build",
    "dev": "bun --watch src/main.ts",
    "start": "node dist/main.js",
    "test": "jest"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/core": "^10.3.0",
    "@nestjs/platform-express": "^10.3.0",
    "@rtsp/domain": "workspace:*",
    "@rtsp/application": "workspace:*",
    "@rtsp/infrastructure": "workspace:*",
    "@rtsp/shared": "workspace:*",
    "reflect-metadata": "^0.1.13",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@types/jest": "^29.5.12",
    "@types/node": "^20.10.0",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.2",
    "typescript": "^5.3.3"
  }
}
```

### 3. Create tsconfig.json

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "references": [
    { "path": "../../libs/domain" },
    { "path": "../../libs/application" },
    { "path": "../../libs/infrastructure" },
    { "path": "../../libs/shared" }
  ]
}
```

### 4. Create src/main.ts

```typescript
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@rtsp/shared';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe());
  app.enableCors();
  const port = process.env.PORT || 3004;
  await app.listen(port);
  console.log(`My Service running on port ${port}`);
}
bootstrap();
```

### 5. Create src/app.module.ts

```typescript
import { Module } from '@nestjs/common';
import { MyController } from './my.controller';
import { MyService } from './my.service';
import { HealthController } from './health.controller';

@Module({
  imports: [],
  controllers: [MyController, HealthController],
  providers: [MyService],
})
export class AppModule {}
```

### 6. Update root package.json

Add to `workspaces` array:

```json
{
  "workspaces": ["apps/*", "libs/*"]
}
```

### 7. Update tsconfig.base.json

Add path mapping:

```json
{
  "compilerOptions": {
    "paths": {
      "@rtsp/my-service": ["apps/my-service/src"]
    }
  }
}
```

### 8. Update docker-compose.yml

Add service definition:

```yaml
my-service:
  build:
    context: ../../.
    dockerfile: apps/my-service/Dockerfile
  container_name: rtsp-my-service
  ports:
    - "3004:3004"
  environment:
    - NODE_ENV=development
    - PORT=3004
  depends_on:
    - kafka
  networks:
    - rtsp-network
```

### 9. Update K8s manifests

Create `infra/kubernetes/apps/my-service-deployment.yaml`

### 10. Build and test

```bash
bun install
bun run build
bun run test
```

---

## How to Add a New Kafka Event

### 1. Define the event interface

In `libs/contracts/src/my-event.ts`:

```typescript
export interface MyEvent {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
```

### 2. Create JSON Schema

```typescript
export const myEventSchema = {
  type: 'object',
  required: ['id', 'type', 'payload', 'timestamp'],
  properties: {
    id: { type: 'string' },
    type: { type: 'string' },
    payload: { type: 'object' },
    timestamp: { type: 'string', format: 'date-time' },
  },
};
```

### 3. Create validation function

```typescript
export function validateMyEvent(data: unknown): data is MyEvent {
  // validation logic
  return typeof data === 'object' && data !== null && 'id' in data;
}
```

### 4. Export from index

In `libs/contracts/src/index.ts`:

```typescript
export * from './my-event';
```

### 5. Use in service

```typescript
import { validateMyEvent, MyEvent } from '@rtsp/contracts';

if (validateMyEvent(rawData)) {
  const event: MyEvent = rawData;
  // process event
}
```

---

## How to Add a RabbitMQ Consumer

### 1. Import the module

In your service's `app.module.ts`:

```typescript
import { RabbitMQModule } from '@rtsp/infrastructure';

@Module({
  imports: [
    RabbitMQModule.register({
      url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
    }),
  ],
})
export class AppModule {}
```

### 2. Inject and consume

In your service:

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { RabbitMQConsumerService } from '@rtsp/infrastructure';

@Injectable()
export class MyConsumerService implements OnModuleInit {
  constructor(private readonly rabbitmqConsumer: RabbitMQConsumerService) {}

  async onModuleInit() {
    await this.rabbitmqConsumer.consume('my-queue', async (message) => {
      const data = JSON.parse(message.content.toString());
      // process message
    });
  }
}
```

---

## How to Add a DDD Entity

### 1. Create the entity

In `libs/domain/src/my-entity.ts`:

```typescript
export interface MyEntityProps {
  id: string;
  name: string;
  createdAt: Date;
}

export class MyEntity {
  constructor(private readonly props: MyEntityProps) {}

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  static create(props: MyEntityProps): MyEntity {
    return new MyEntity(props);
  }
}
```

### 2. Export from index

In `libs/domain/src/index.ts`:

```typescript
export * from './my-entity';
```

---

## How to Add a Repository

### 1. Define the interface (in domain)

In `libs/domain/src/my-repository.interface.ts`:

```typescript
import { MyEntity } from './my-entity';

export interface MyRepository {
  save(entity: MyEntity): Promise<void>;
  findById(id: string): Promise<MyEntity | null>;
  findAll(): Promise<MyEntity[]>;
}
```

### 2. Implement (in infrastructure)

In `libs/infrastructure/src/database/my.repository.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { MyEntity, MyRepository as MyRepositoryInterface } from '@rtsp/domain';

@Injectable()
export class TypeOrmMyRepository implements MyRepositoryInterface {
  constructor(
    @InjectRepository(MyEntity)
    private readonly repo: Repository<MyEntity>,
  ) {}

  async save(entity: MyEntity): Promise<void> {
    await this.repo.save(entity);
  }

  async findById(id: string): Promise<MyEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findAll(): Promise<MyEntity[]> {
    return this.repo.find();
  }
}
```

### 3. Register in DatabaseModule

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([MyEntity])],
  providers: [
    { provide: 'MY_REPOSITORY', useClass: TypeOrmMyRepository },
  ],
  exports: ['MY_REPOSITORY'],
})
export class DatabaseModule {}
```

---

## How to Add Tests

### 1. Create test file

In `src/__tests__/my.service.spec.ts`:

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { MyService } from '../my.service';

describe('MyService', () => {
  let service: MyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MyService],
    }).compile();

    service = module.get<MyService>(MyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should do something', () => {
    // arrange
    // act
    // assert
    expect(true).toBe(true);
  });
});
```

### 2. Run tests

```bash
# All tests
bun run test

# Single service
bun run --filter @rtsp/my-service test

# Watch mode
bun run --filter @rtsp/my-service test --watch
```

---

## Naming Conventions

| Element | Convention | Example |
|---|---|---|
| Service files | kebab-case + `.service.ts` | `telemetry-ingestion.service.ts` |
| Controller files | kebab-case + `.controller.ts` | `telemetry.controller.ts` |
| Module files | kebab-case + `.module.ts` | `kafka.module.ts` |
| Entity files | kebab-case + `.entity.ts` | `telemetry.entity.ts` |
| Use case files | kebab-case + `.usecase.ts` | `ingest-telemetry.usecase.ts` |
| Interface files | kebab-case + `.interface.ts` | `telemetry-repository.interface.ts` |
| Event files | kebab-case + `.event.ts` | `telemetry.event.ts` |
| Package names | `@rtsp/kebab-case` | `@rtsp/ingestion-service` |
| Directory names | kebab-case | `ingestion-service/` |
| Class names | PascalCase | `TelemetryIngestionService` |
| Interface names | PascalCase | `TelemetryRepository` |
| Variable/function names | camelCase | `processTelemetry()` |
| Constants | UPPER_SNAKE_CASE | `MAX_TEMPERATURE_THRESHOLD` |
| Type/Enum names | PascalCase | `AlertSeverity` |

---

## Architecture Rules

1. **Domain layer has ZERO external dependencies** — no imports from other libs or npm packages (except type definitions)
2. **Application layer depends ONLY on domain** — use cases orchestrate domain objects
3. **Infrastructure layer implements domain interfaces** — concrete adapters for external systems
4. **Services depend on libs, never on other services** — no cross-service imports
5. **No circular dependencies** — dependency graph must be a DAG
6. **All services must have `/health` endpoint** — GET /health returns service health
7. **All services must have `/metrics` endpoint** — GET /metrics returns Prometheus-format metrics
8. **Use workspace:* for internal libs** — never use file: or relative paths in package.json
