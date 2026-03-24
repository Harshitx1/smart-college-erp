# Smart College ERP API
FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

RUN mkdir -p uploads/notes uploads/lost-found

ENV NODE_ENV=production
EXPOSE 5000

CMD ["node", "server.js"]
