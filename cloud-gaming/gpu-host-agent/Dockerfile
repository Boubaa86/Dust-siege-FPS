FROM node:20-alpine
RUN apk add --no-cache tini
ENV NODE_ENV=production
WORKDIR /app
COPY package.json server.mjs ./
EXPOSE 3200
ENTRYPOINT ["/sbin/tini","--"]
CMD ["npm","start"]
