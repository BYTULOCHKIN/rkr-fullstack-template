FROM node:24-bookworm-slim AS base
WORKDIR /srv
COPY package*.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/database/package.json packages/database/

FROM base AS build
RUN npm ci --ignore-scripts --no-audit
COPY . .
RUN npm run build

FROM base AS api
ENV NODE_ENV=production HOST=0.0.0.0
RUN npm ci --omit=dev --ignore-scripts --no-audit --workspace @rkr/api --workspace @rkr/database --workspace @rkr/contracts
COPY --from=build /srv/apps/api/dist ./apps/api/dist
COPY packages ./packages
USER node
EXPOSE 3000
CMD ["node","apps/api/dist/main.js"]

FROM nginx:alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /srv/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
