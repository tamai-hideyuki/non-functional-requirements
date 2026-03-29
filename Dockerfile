# NFR: デプロイ容易性 — マルチステージビルドでイメージサイズを最小化
# NFR: セキュリティ — 非rootユーザーで実行

# ステージ1: 依存パッケージのインストール
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --production

# ステージ2: TypeScriptのビルド
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsup.config.ts ./
COPY src/ src/
RUN npx tsup

# ステージ3: 本番ランタイム
FROM node:22-slim AS runtime
WORKDIR /app

# セキュリティ: 非rootユーザーで実行
RUN mkdir -p /app/data && chown -R node:node /app
USER node

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DATABASE_URL=./data/urls.db
ENV BASE_URL=http://localhost:3000

EXPOSE 3000

# NFR: 可用性 — コンテナヘルスチェック
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1))"

CMD ["node", "dist/index.js"]
