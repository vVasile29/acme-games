FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/types ./packages/types
COPY services/lobby ./services/lobby
RUN npm ci
WORKDIR /app/services/lobby
EXPOSE 9999
CMD ["npx", "tsx", "src/index.ts"]
