FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs session-auth.mjs ./
USER node
EXPOSE 8787
CMD ["npm","start"]
