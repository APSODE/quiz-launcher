# 문제 실행기 v2 — API 서버 + 웹 정적 파일을 컨테이너 하나로 (docs/배포.md)
# 빌드: docker compose build   실행: docker compose up -d

# ── 1) 실행용 의존성만 (package.json · lockfile 이 그대로면 캐시 → 배포 때 이 층은 다시 안 보낸다) ──
FROM node:26-bookworm-slim AS deps
RUN npm i -g pnpm@9.15.9
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/core/package.json packages/core/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --prod

# ── 2) 웹 빌드 (개발 의존성 포함) — 결과에서 node_modules 는 빼서 코드만 남긴다 ──
FROM node:26-bookworm-slim AS build
RUN npm i -g pnpm@9.15.9
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/core/package.json packages/core/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile
COPY packages packages
COPY apps apps
RUN pnpm --filter @quiz/web build \
 && rm -rf node_modules apps/*/node_modules packages/*/node_modules

# ── 3) 실행 이미지: 의존성 층(가끔 바뀜) 위에 코드 층(자주 바뀜, 수 MB) ──
FROM node:26-bookworm-slim
# git: 콘텐츠 pull · 승인 커밋 · push / openssh-client: 배포 키로 push / tini: 신호 전달 · 좀비 정리
RUN apt-get update \
 && apt-get install -y --no-install-recommends git openssh-client ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=deps --chown=node:node /app /app
COPY --from=build --chown=node:node /app /app
COPY --chown=node:node docker/entrypoint.sh /app/docker/entrypoint.sh
RUN chmod +x /app/docker/entrypoint.sh \
 && mkdir -p /data && chown node:node /data

ENV NODE_ENV=production \
    PORT=8787 \
    DATABASE_PATH=/data/db/quiz.sqlite \
    CONTENT_DIR=/data/content \
    CONTENT_BRANCH=master \
    WEB_DIST=/app/apps/web/dist

USER node
VOLUME ["/data"]
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/auth/me').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["tini", "--", "/app/docker/entrypoint.sh"]
CMD ["node", "apps/server/src/index.ts"]
