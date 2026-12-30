# Build stage: all dependencies, production build of the page.
FROM node:24-slim AS build
WORKDIR /app
ENV CI=true
RUN npm install --global pnpm@12.31.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod

# Runtime stage: only what the server needs, without root rights.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
# The server needs no package manager; without npm the image has fewer known vulnerabilities.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx && mkdir data && chown node:node data
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/src/server ./src/server
COPY --from=build /app/dist ./dist
# Last, so that a new version reuses all layers above.
ARG APP_VERSION=development
ENV APP_VERSION=$APP_VERSION
USER node
EXPOSE 3000
CMD ["node", "src/server/index.ts"]
