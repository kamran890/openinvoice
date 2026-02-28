FROM node:20-alpine AS base
WORKDIR /app

COPY package.json tsconfig.json vite.config.ts index.html ./
COPY public ./public
COPY src ./src
RUN npm install
RUN npm run build

EXPOSE 5173
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
