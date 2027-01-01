FROM node:24.15.0-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY prisma/schema.prisma prisma/
RUN npm ci && npx prisma generate
COPY . .
ARG VITE_SCENARIOS
RUN npm run build
USER node
CMD ["sh","-c","npx prisma migrate deploy && npx prisma db execute --file prisma/runtime.sql --schema prisma/schema.prisma && DATABASE_URL=$RUNTIME_URL npm start"]
