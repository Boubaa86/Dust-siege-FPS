FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY server.mjs test.mjs ./
EXPOSE 3100
CMD ["npm", "start"]
