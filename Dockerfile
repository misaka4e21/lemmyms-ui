# Build the client-rendered Vue SPA.
FROM node:22-alpine AS builder

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY lemmy-js-client ./lemmy-js-client
RUN pnpm install --frozen-lockfile

COPY . .

ARG LEMMY_SITE_NAME
ARG LEMMY_SITE_SHORT_NAME
ARG LEMMY_SITE_DESCRIPTION
ARG LEMMY_SITE_THEME_COLOR
ARG LEMMY_SITE_BACKGROUND_COLOR
ARG LEMMY_SITE_ICON_DIR
ARG LEMMY_UI_EXTRA_THEMES_FOLDER
ENV LEMMY_SITE_NAME=${LEMMY_SITE_NAME} \
    LEMMY_SITE_SHORT_NAME=${LEMMY_SITE_SHORT_NAME} \
    LEMMY_SITE_DESCRIPTION=${LEMMY_SITE_DESCRIPTION} \
    LEMMY_SITE_THEME_COLOR=${LEMMY_SITE_THEME_COLOR} \
    LEMMY_SITE_BACKGROUND_COLOR=${LEMMY_SITE_BACKGROUND_COLOR} \
    LEMMY_SITE_ICON_DIR=${LEMMY_SITE_ICON_DIR} \
    LEMMY_UI_EXTRA_THEMES_FOLDER=${LEMMY_UI_EXTRA_THEMES_FOLDER}

RUN pnpm translations:generate && pnpm build:vue

# Nginx serves the SPA and proxies same-origin backend paths to LemmyMultisite.
FROM nginx:1.27-alpine AS runner

ENV LEMMY_BACKEND_ADDRESS=lemmy:8536 \
    NGINX_ENVSUBST_FILTER=^LEMMY_BACKEND_ADDRESS$

COPY deploy/vue-nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist-vue/ /usr/share/nginx/html/

LABEL org.opencontainers.image.authors="The LemmyMS Authors" \
      org.opencontainers.image.source="https://github.com/misaka4e21/lemmyms-ui" \
      org.opencontainers.image.licenses="AGPL-3.0-or-later" \
      org.opencontainers.image.description="The official web app for LemmyMS."

EXPOSE 80
