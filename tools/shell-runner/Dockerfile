# 실행기 컨테이너 (집 PC). 도커 소켓으로 세션 컨테이너를 만든다 — README 의 실행 명령 참고.
FROM node:26-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY runner.mjs check-questions.mjs ./
USER root
CMD ["node", "runner.mjs"]
