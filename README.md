# German IT Job Scraper - Apify Actor

Ein professioneller Apify Actor zum Scrapen deutscher IT-Jobs und zur Recherche von Kontaktdaten von IT-Leitern und Personalentscheidern in der Region Köln/Bonn und PLZ-Gebiet 5xxx.

## Features

### 🎯 Job-Scraping
- **Multi-Portal Support**: Scrapt von führenden deutschen Jobportalen
  - Indeed
  - StepStone
  - Monster
  - XING
- **Regionale Filterung**: Fokus auf Köln/Bonn und PLZ-Gebiet 5xxx
- **IT-spezifische Keywords**: Automatische Erkennung von IT und Software Jobs
- **Anpassbare Suchparameter**: Flexible Keyword-Konfiguration

### 🚫 Intelligente Filterung
- **Ausschluss von Vermittlern**: Keine Jobs von:
  - Personalvermittlungen
  - Headhuntern
  - Zeitarbeitsfirmen
  - Personalberatungen
  - Recruiting-Agenturen

### 👥 Kontaktrecherche
- **Automatische Kontaktsuche**: Findet IT-Leiter und Personalentscheider
- **Multi-Quellen-Suche**: 
  - Unternehmens-Websites
  - LinkedIn Profile
  - Business-Verzeichnisse
  - Kontaktseiten und Impressum
- **Maximal 2 Kontakte pro Unternehmen**

### 📊 Datenexport
- **Excel-Export**: Professionelle Excel-Datei mit formatierten Spalten
- **CSV-Export**: Kompatibel mit allen gängigen Systemen
- **Zusammenfassungsbericht**: Statistische Auswertung der Ergebnisse

## Output-Format

### Excel/CSV Spaltenstruktur
| Spalte | Beschreibung |
|--------|--------------|
| Job Titel | Der ausgeschriebene Job-Titel |
| Unternehmensname | Name des ausschreibenden Unternehmens |
| Standort | Ort der Arbeitsstelle |
| Anrede 1 | Anrede des ersten Kontakts (Herr/Frau) |
| Vorname 1 | Vorname des ersten Kontakts |
| Nachname 1 | Nachname des ersten Kontakts |
| Email 1 | E-Mail-Adresse des ersten Kontakts |
| Telefon 1 | Telefonnummer des ersten Kontakts |
| Position 1 | Position/Titel des ersten Kontakts |
| Anrede 2 | Anrede des zweiten Kontakts (optional) |
| Vorname 2 | Vorname des zweiten Kontakts (optional) |
| Nachname 2 | Nachname des zweiten Kontakts (optional) |
| Email 2 | E-Mail-Adresse des zweiten Kontakts (optional) |
| Telefon 2 | Telefonnummer des zweiten Kontakts (optional) |
| Position 2 | Position/Titel des zweiten Kontakts (optional) |
| Portal | Jobportal, von dem der Job gescrapt wurde |
| Job URL | Direktlink zur Stellenanzeige |
| Gescrapet am | Zeitstempel des Scraping-Vorgangs |

## Installation & Verwendung

### 1. Apify Platform
1. Gehen Sie zu [apify.com](https://apify.com)
2. Erstellen Sie einen neuen Actor
3. Laden Sie die Projektdateien hoch
4. Konfigurieren Sie die Eingabeparameter
5. Starten Sie den Actor

### 2. Lokale Entwicklung
```bash
# Repository klonen
git clone [repository-url]
cd german-it-job-scraper

# Dependencies installieren
npm install

# Apify CLI installieren (falls nicht vorhanden)
npm install -g apify-cli

# Actor lokal testen
apify run
```

## Konfiguration

### Eingabeparameter
```json
{
  "jobKeywords": [
    "Softwareentwickler",
    "IT",
    "Programmierer", 
    "Developer",
    "Systemadministrator",
    "DevOps",
    "Data Scientist",
    "Cloud Engineer"
  ],
  "location": "Köln",
  "maxJobListings": 50,
  "contactSearch": true
}
```

### Umgebungsvariablen
- `APIFY_TOKEN`: Ihr Apify API Token
- `APIFY_HEADLESS`: Headless-Modus (1 = aktiv)
- `APIFY_MEMORY_MBYTES`: Speicherlimit in MB
- `APIFY_TIMEOUT_AT`: Timeout in Millisekunden

## Technische Details

### Architektur
```
src/
├── main.js              # Hauptskript und Steuerung
├── jobScraper.js        # Job-Scraping-Logik
├── contactResearcher.js # Kontaktrecherche-Modul
└── dataProcessor.js     # Datenverarbeitung und Export
```

### Verwendete Technologien
- **Apify SDK**: Web-Scraping und Automation
- **Puppeteer/Playwright**: Browser-Automation
- **Cheerio**: HTML-Parsing
- **Axios**: HTTP-Requests
- **XLSX**: Excel-Datei-Generierung
- **Node.js**: JavaScript-Runtime

### Performance-Optimierungen
- **Asynchrone Verarbeitung**: Parallele Verarbeitung wo möglich
- **Rate Limiting**: Respektiert Rate-Limits der Portale
- **Intelligentes Caching**: Vermeidet wiederholte Anfragen
- **Fehlerbehandlung**: Robuste Fehlerbehandlung und Recovery

## Datenschutz & Compliance

### Datenschutz
- **Keine Speicherung sensibler Daten**: Nur öffentlich zugängliche Informationen
- **DSGVO-konform**: Keine Verarbeitung personenbezogener Daten ohne Rechtsgrundlage
- **Transparenz**: Klare Kennzeichnung der Datenherkunft

### Nutzungsbedingungen
- **Respekt der robots.txt**: Befolgt die Richtlinien der Webseiten
- **Fair Use Policy**: Keine übermäßige Belastung der Zielseiten
- **Nutzungsrechte**: Daten nur für legitime geschäftliche Zwecke verwenden

## Fehlerbehandlung

### Häufige Probleme
1. **Rate-Limiting**: Automatische Verzögerung bei zu vielen Anfragen
2. **CAPTCHA-Erkennung**: Wechsel zu alternativen Portalen
3. **Netzwerkfehler**: Automatische Wiederholung mit Exponential Backoff
4. **Seitenstruktur-Änderungen**: Adaptive Selektoren und Fallbacks

### Logging
- **Detaillierte Logs**: Alle Aktionen werden protokolliert
- **Fehler-Tracking**: Klare Fehleridentifikation
- **Performance-Metriken**: Zeitmessung für Optimierungen

## Erweiterungsmöglichkeiten

### Zukünftige Features
- **Weitere Jobportale**: Integration zusätzlicher Plattformen
- **KI-gestützte Kontaktanalyse**: Verbesserte Kontaktidentifikation
- **Email-Verifizierung**: Überprüfung der gefundenen E-Mail-Adressen
- **CRM-Integration**: Direkte Synchronisation mit CRM-Systemen
- **API-Endpoints**: REST API für externe Integrationen

### Anpassungen
- **Individuelle Unternehmensfilter**: Erweiterte Ausschlusskriterien
- **Branchenspezifische Suche**: Fokussierte Suche nach bestimmten Branchen
- **Regionale Erweiterung**: Unterstützung weiterer Regionen
- **Mehrsprachige Unterstützung**: Internationalisierung

## Support & Beitrag

### Support
- **Dokumentation**: Ausführliche README und Code-Kommentare
- **Beispiele**: Konfigurationsbeispiele und Best Practices
- **Community**: Hilfe über Apify Community Forum

### Beitrag
1. Fork des Repositorys
2. Erstellen eines Feature-Branches
3. Commit der Änderungen
4. Push zum Branch
5. Erstellen eines Pull Requests

## Lizenz

MIT License - Siehe [LICENSE](LICENSE) Datei für Details.

---

**Hinweis**: Dieser Actor wurde entwickelt, um die Effizienz der Jobsuche und Kontaktrecherche zu erhöhen. Bitte verwenden Sie die gewonnenen Daten verantwortungsvoll und in Übereinstimmung mit geltenden Gesetzen und Bestimmungen.