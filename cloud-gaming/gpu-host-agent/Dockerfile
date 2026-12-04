FROM nvidia/cuda:12.4.1-runtime-ubuntu22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV NODE_ENV=production
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl gnupg tini \
    && mkdir -p /etc/apt/keyrings \
    && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
    && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" > /etc/apt/sources.list.d/nodesource.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends nodejs \
    && (getent group video >/dev/null || groupadd --system video) \
    && (getent group render >/dev/null || groupadd --system render) \
    && useradd --system --create-home --uid 10001 --groups video,render node \
    && rm -rf /var/lib/apt/lists/*

COPY --chown=node:node package.json server.mjs supabase-auth.mjs ./
USER node

EXPOSE 3200
ENTRYPOINT ["/usr/bin/tini","--"]
CMD ["npm","start"]
