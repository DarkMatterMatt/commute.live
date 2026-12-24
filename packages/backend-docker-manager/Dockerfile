# syntax=docker/dockerfile:1

############################################################
# Build Commute.live backend Docker manager.
############################################################
FROM node:lts-alpine AS builder
WORKDIR /app

# Install dependencies using npm workspaces.
COPY package*.json .
COPY packages/backend-docker-manager/package*.json packages/backend-docker-manager/
RUN npm ci --ignore-scripts
ENV PATH /app/node_modules/.bin:$PATH
COPY *.json .

# Build backend-docker-manager.
COPY packages/backend-docker-manager/*.json packages/backend-docker-manager/
COPY packages/backend-docker-manager/src/ packages/backend-docker-manager/src/
RUN lerna --scope=*/backend-docker-manager run build

# Remove dev dependencies.
COPY scripts/print_dependencies.js scripts/print_dependencies.js
RUN node scripts/print_dependencies.js package-lock.json dev \
    | grep -v "\w/node_modules" \
    | xargs rm -rf

# npm only creates the workspace's own node_modules when a dependency can't be hoisted to the root.
RUN mkdir -p packages/backend-docker-manager/node_modules

############################################################
# Extract distribution image.
############################################################
FROM node:lts-alpine
WORKDIR /app/packages/backend-docker-manager

# Install docker-cli.
RUN apk add --update --no-cache docker-cli

# Copy runtime files.
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/node_modules/ /app/node_modules/
COPY --from=builder /app/packages/backend-docker-manager/package.json /app/packages/backend-docker-manager/package.json
COPY --from=builder /app/packages/backend-docker-manager/node_modules/ /app/packages/backend-docker-manager/node_modules/
COPY --from=builder /app/packages/backend-docker-manager/dist/ dist/

# Set start command.
CMD ["npm", "start"]
