FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/types ./packages/types
COPY services/game-hochstapler ./services/game-hochstapler
RUN npm ci
WORKDIR /app/services/game-hochstapler
CMD ["npx", "tsx", "src/index.ts"]
