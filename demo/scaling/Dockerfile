# image ของ API สำหรับ demo F · build จาก root ของ repo (ดู compose.yaml)
FROM node:24-bookworm-slim
RUN npm install -g pnpm@12.30.1
WORKDIR /app

# ติดตั้ง package ก่อน copy โค้ด จะได้ใช้ cache ของ Docker ได้เมื่อแก้แค่โค้ด
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build \
    PRISMA_HIDE_UPDATE_MESSAGE=1
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

EXPOSE 3000
CMD ["node", "dist/main.js"]
