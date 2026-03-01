FROM node:20-alpine AS base
WORKDIR /app

ARG VITE_API_BASE
ENV VITE_API_BASE=$VITE_API_BASE


COPY package.json tsconfig.json vite.config.ts index.html ./
COPY public ./public
COPY src ./src
RUN npm install
RUN npm run build

EXPOSE 5173
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
