FROM oven/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lock ./
COPY tsconfig.base.json ./
COPY tsconfig.all.json ./

COPY libs/domain/package.json libs/domain/
COPY libs/domain/tsconfig.json libs/domain/
COPY libs/application/package.json libs/application/
COPY libs/application/tsconfig.json libs/application/
COPY libs/infrastructure/package.json libs/infrastructure/
COPY libs/infrastructure/tsconfig.json libs/infrastructure/
COPY libs/contracts/package.json libs/contracts/
COPY libs/contracts/tsconfig.json libs/contracts/
COPY libs/shared/package.json libs/shared/
COPY libs/shared/tsconfig.json libs/shared/

COPY apps/ingestion-service/package.json apps/ingestion-service/
COPY apps/ingestion-service/tsconfig.json apps/ingestion-service/
COPY apps/processing-service/package.json apps/processing-service/
COPY apps/processing-service/tsconfig.json apps/processing-service/
COPY apps/alert-service/package.json apps/alert-service/
COPY apps/alert-service/tsconfig.json apps/alert-service/
COPY apps/api-gateway/package.json apps/api-gateway/
COPY apps/api-gateway/tsconfig.json apps/api-gateway/

RUN bun install --frozen-lockfile

COPY libs/domain/src libs/domain/src
COPY libs/application/src libs/application/src
COPY libs/infrastructure/src libs/infrastructure/src
COPY libs/contracts/src libs/contracts/src
COPY libs/shared/src libs/shared/src

COPY apps/ingestion-service/src apps/ingestion-service/src
COPY apps/processing-service/src apps/processing-service/src
COPY apps/alert-service/src apps/alert-service/src
COPY apps/api-gateway/src apps/api-gateway/src

RUN bunx tsc -p tsconfig.all.json

FROM oven/bun:1 AS runtime

WORKDIR /app

COPY --from=builder /app .

RUN cd /app/node_modules && \
  mkdir -p @nestjs && \
  for pkg in $(ls .bun/ | grep '@nestjs+'); do \
    pkgname=$(echo "$pkg" | sed 's/@nestjs+\([^@]*\)@.*/\1/'); \
    ln -sf "../.bun/$pkg/node_modules/@nestjs/$pkgname" "@nestjs/$pkgname"; \
  done && \
  mkdir -p @rtsp && \
  ln -sf "../../dist/libs/domain/src" "@rtsp/domain" && \
  ln -sf "../../dist/libs/application/src" "@rtsp/application" && \
  ln -sf "../../dist/libs/infrastructure/src" "@rtsp/infrastructure" && \
  ln -sf "../../dist/libs/contracts/src" "@rtsp/contracts" && \
  ln -sf "../../dist/libs/shared/src" "@rtsp/shared" && \
  for pkg in $(ls .bun/ | grep -v '^@' | grep '+'); do \
    name=$(echo "$pkg" | sed 's/@*\(.*\)@.*/\1/'); \
    ln -sf ".bun/$pkg/node_modules/$name" "$name" 2>/dev/null; \
  done && \
  for pkg in $(ls .bun/ | grep -v '^@' | grep -v '+'); do \
    name=$(echo "$pkg" | sed 's/@.*//'); \
    ln -sf ".bun/$pkg/node_modules/$name" "$name" 2>/dev/null; \
  done && \
  for pkg in $(ls .bun/ | grep '^@'); do \
    scope=$(echo "$pkg" | sed 's/@\([^+]*\)+.*/\1/'); \
    name=$(echo "$pkg" | sed 's/@[^+]*+\([^@]*\)@.*/\1/'); \
    mkdir -p "@$scope" 2>/dev/null; \
    ln -sf ".bun/$pkg/node_modules/@$scope/$name" "@$scope/$name" 2>/dev/null; \
  done

ENV NODE_ENV=production

EXPOSE 3001

CMD ["bun", "run", "dist/apps/processing-service/src/main.js"]