# syntax=docker/dockerfile:1

############################################################
# Build Commute.live web.
############################################################
FROM node:24-slim AS builder
WORKDIR /app

# Install dependencies' dependencies.
# > lerna
# --> git
# ----> ssh
# ------> ca-certificates

RUN apt-get update \
    && apt-get install git ssh ca-certificates \
        -yq --reinstall --no-install-suggests --no-install-recommends --allow-downgrades --allow-remove-essential --allow-change-held-packages

# Install dependencies using npm workspaces.
COPY package*.json .
COPY packages/common/package*.json packages/common/
COPY packages/web/package*.json packages/web/
RUN npm ci --ignore-scripts
ENV PATH /app/node_modules/.bin:$PATH
COPY *.json .

# Build common.
COPY packages/common/*.json packages/common/
COPY packages/common/src/ packages/common/src/
RUN lerna --scope=*/common run build

# Build web.
COPY packages/web/.browserslistrc packages/web/
COPY packages/web/.env packages/web/
COPY packages/web/*.json packages/web/
COPY packages/web/*.js packages/web/
COPY packages/web/*.ts packages/web/
COPY packages/web/index.html packages/web/
COPY packages/web/public/ packages/web/public/
COPY packages/web/src/ packages/web/src/
RUN lerna --scope=*/web run build

############################################################
# Create distribution image.
############################################################
FROM nginx:stable-alpine-slim

# Copy static files.
COPY --from=builder /app/packages/web/dist /usr/share/nginx/html
