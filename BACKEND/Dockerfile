FROM node:18-alpine

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias sin ejecutar scripts arbitrarios
RUN npm ci --only=production --ignore-scripts

# Copiar código de la aplicación
COPY src/ ./src/
COPY sql/ ./sql/
COPY uploads/ ./uploads/

# Crear directorio para uploads y asignar propietario no-root
RUN mkdir -p uploads/contracts uploads/documentos && chown -R node:node /app

USER node

# Exponer puerto
EXPOSE 3000

# Comando para iniciar la aplicación
CMD ["node", "src/app.js"]

