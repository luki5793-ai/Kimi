FROM node:18

# Erstelle App-Verzeichnis
WORKDIR /usr/src/app

# Kopiere Package-Dateien
COPY package*.json ./

# Installiere Dependencies
RUN npm ci --only=production

# Kopiere Source Code
COPY . .

# Setze Umgebungsvariablen
ENV APIFY_HEADLESS=1
ENV APIFY_MEMORY_MBYTES=4096

# Starte die Applikation
CMD [ "npm", "start" ]