FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_API_URL=/api
ARG VITE_AZURE_TENANT_ID
ARG VITE_AZURE_SPA_CLIENT_ID
ARG VITE_AZURE_API_SCOPE
ENV VITE_API_URL=$VITE_API_URL \
    VITE_AZURE_TENANT_ID=$VITE_AZURE_TENANT_ID \
    VITE_AZURE_SPA_CLIENT_ID=$VITE_AZURE_SPA_CLIENT_ID \
    VITE_AZURE_API_SCOPE=$VITE_AZURE_API_SCOPE
COPY package.json package-lock.json* ./
RUN npm install
COPY tsconfig.json tsconfig.node.json vite.config.ts index.html ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
