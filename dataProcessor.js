const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const { log } = require('apify').utils;

class DataProcessor {
    constructor() {
        this.outputDir = '/mnt/okcomputer/output';
        this.ensureOutputDirectory();
    }

    ensureOutputDirectory() {
        if (!fs.existsSync(this.outputDir)) {
            fs.mkdirSync(this.outputDir, { recursive: true });
        }
    }

    async exportToExcel(enhancedJobs) {
        try {
            log.info('Exportiere Daten nach Excel...');
            
            // Erstelle Workbook
            const workbook = XLSX.utils.book_new();
            
            // Bereite Daten vor
            const excelData = this.prepareExcelData(enhancedJobs);
            
            // Erstelle Worksheet
            const worksheet = XLSX.utils.json_to_sheet(excelData);
            
            // Formatiere Spaltenbreiten
            const columnWidths = [
                { wch: 30 }, // Job Titel
                { wch: 25 }, // Unternehmensname
                { wch: 20 }, // Standort
                { wch: 10 }, // Anrede 1
                { wch: 15 }, // Vorname 1
                { wch: 15 }, // Nachname 1
                { wch: 30 }, // Email 1
                { wch: 20 }, // Telefon 1
                { wch: 25 }, // Position 1
                { wch: 10 }, // Anrede 2
                { wch: 15 }, // Vorname 2
                { wch: 15 }, // Nachname 2
                { wch: 30 }, // Email 2
                { wch: 20 }, // Telefon 2
                { wch: 25 }, // Position 2
                { wch: 15 }, // Portal
                { wch: 20 }  // Job URL
            ];
            worksheet['!cols'] = columnWidths;
            
            // Füge Worksheet zum Workbook hinzu
            XLSX.utils.book_append_sheet(workbook, worksheet, 'IT Jobs mit Kontakten');
            
            // Speichere Excel-Datei
            const excelPath = path.join(this.outputDir, 'it_jobs_mit_kontakten.xlsx');
            XLSX.writeFile(workbook, excelPath);
            
            log.info(`Excel-Datei gespeichert: ${excelPath}`);
            
        } catch (error) {
            log.error('Fehler beim Excel-Export:', error.message);
            throw error;
        }
    }

    async exportToCSV(enhancedJobs) {
        try {
            log.info('Exportiere Daten nach CSV...');
            
            // Bereite CSV-Daten vor
            const csvData = this.prepareExcelData(enhancedJobs);
            
            // Konvertiere zu CSV
            const csvContent = this.convertToCSV(csvData);
            
            // Speichere CSV-Datei
            const csvPath = path.join(this.outputDir, 'it_jobs_mit_kontakten.csv');
            fs.writeFileSync(csvPath, csvContent, 'utf8');
            
            log.info(`CSV-Datei gespeichert: ${csvPath}`);
            
        } catch (error) {
            log.error('Fehler beim CSV-Export:', error.message);
            throw error;
        }
    }

    prepareExcelData(enhancedJobs) {
        const data = [];
        
        for (const job of enhancedJobs) {
            const row = {
                'Job Titel': job.jobTitle || '',
                'Unternehmensname': job.companyName || '',
                'Standort': job.location || '',
                'Portal': job.portal || '',
                'Job URL': job.jobUrl || '',
                'Gescrapet am': job.scrapedAt || ''
            };
            
            // Kontaktdaten hinzufügen (maximal 2 Kontaktpersonen)
            if (job.contacts && job.contacts.length > 0) {
                const contact1 = job.contacts[0];
                row['Anrede 1'] = contact1.salutation || '';
                row['Vorname 1'] = contact1.firstName || '';
                row['Nachname 1'] = contact1.lastName || '';
                row['Email 1'] = contact1.email || '';
                row['Telefon 1'] = contact1.phone || '';
                row['Position 1'] = contact1.position || '';
                
                if (job.contacts.length > 1) {
                    const contact2 = job.contacts[1];
                    row['Anrede 2'] = contact2.salutation || '';
                    row['Vorname 2'] = contact2.firstName || '';
                    row['Nachname 2'] = contact2.lastName || '';
                    row['Email 2'] = contact2.email || '';
                    row['Telefon 2'] = contact2.phone || '';
                    row['Position 2'] = contact2.position || '';
                } else {
                    row['Anrede 2'] = '';
                    row['Vorname 2'] = '';
                    row['Nachname 2'] = '';
                    row['Email 2'] = '';
                    row['Telefon 2'] = '';
                    row['Position 2'] = '';
                }
            } else {
                // Leere Kontaktfelder wenn keine Kontakte vorhanden
                row['Anrede 1'] = '';
                row['Vorname 1'] = '';
                row['Nachname 1'] = '';
                row['Email 1'] = '';
                row['Telefon 1'] = '';
                row['Position 1'] = '';
                row['Anrede 2'] = '';
                row['Vorname 2'] = '';
                row['Nachname 2'] = '';
                row['Email 2'] = '';
                row['Telefon 2'] = '';
                row['Position 2'] = '';
            }
            
            data.push(row);
        }
        
        return data;
    }

    convertToCSV(data) {
        if (!data || data.length === 0) return '';
        
        // Extrahiere Header
        const headers = Object.keys(data[0]);
        
        // Erstelle Header-Zeile
        const csvHeaders = headers.map(header => `"${header}"`).join(',');
        
        // Erstelle Daten-Zeilen
        const csvRows = data.map(row => {
            return headers.map(header => {
                const value = row[header] || '';
                // Escape Anführungszeichen und umgeben mit Anführungszeichen
                return `"${value.toString().replace(/"/g, '""')}"`;
            }).join(',');
        });
        
        // Kombiniere Header und Daten
        return [csvHeaders, ...csvRows].join('\n');
    }

    async generateSummaryReport(enhancedJobs) {
        try {
            log.info('Erstelle Zusammenfassungsbericht...');
            
            const stats = this.calculateStatistics(enhancedJobs);
            
            const reportPath = path.join(this.outputDir, 'zusammenfassungsbericht.md');
            const reportContent = this.createReportContent(stats, enhancedJobs);
            
            fs.writeFileSync(reportPath, reportContent, 'utf8');
            log.info(`Zusammenfassungsbericht gespeichert: ${reportPath}`);
            
        } catch (error) {
            log.error('Fehler beim Erstellen des Berichts:', error.message);
        }
    }

    calculateStatistics(enhancedJobs) {
        const stats = {
            totalJobs: enhancedJobs.length,
            jobsWithContacts: 0,
            totalContacts: 0,
            portalDistribution: {},
            locationDistribution: {},
            contactPositionDistribution: {}
        };
        
        for (const job of enhancedJobs) {
            // Portal-Verteilung
            stats.portalDistribution[job.portal] = 
                (stats.portalDistribution[job.portal] || 0) + 1;
            
            // Standort-Verteilung
            const location = job.location || 'Unbekannt';
            stats.locationDistribution[location] = 
                (stats.locationDistribution[location] || 0) + 1;
            
            // Kontakt-Statistiken
            if (job.contacts && job.contacts.length > 0) {
                stats.jobsWithContacts++;
                stats.totalContacts += job.contacts.length;
                
                // Positions-Verteilung
                for (const contact of job.contacts) {
                    const position = contact.position || 'Unbekannt';
                    stats.contactPositionDistribution[position] = 
                        (stats.contactPositionDistribution[position] || 0) + 1;
                }
            }
        }
        
        return stats;
    }

    createReportContent(stats, enhancedJobs) {
        const report = `# Zusammenfassungsbericht - IT Jobs Scraper

## Übersicht
- **Gesamte Jobs gefunden:** ${stats.totalJobs}
- **Jobs mit Kontaktdaten:** ${stats.jobsWithContacts}
- **Gesamte Kontaktpersonen:** ${stats.totalContacts}
- **Erfolgsrate Kontaktrecherche:** ${((stats.jobsWithContacts / stats.totalJobs) * 100).toFixed(1)}%

## Verteilung nach Portalen
${Object.entries(stats.portalDistribution)
    .map(([portal, count]) => `- **${portal}:** ${count} Jobs`)
    .join('\n')}

## Verteilung nach Standorten
${Object.entries(stats.locationDistribution)
    .slice(0, 10) // Nur Top 10 anzeigen
    .map(([location, count]) => `- **${location}:** ${count} Jobs`)
    .join('\n')}

## Kontakt-Positionsverteilung
${Object.entries(stats.contactPositionDistribution)
    .slice(0, 10) // Nur Top 10 anzeigen
    .map(([position, count]) => `- **${position}:** ${count} Kontakte`)
    .join('\n')}

## Beispiel-Jobs mit Kontakten
${enhancedJobs
    .filter(job => job.contacts && job.contacts.length > 0)
    .slice(0, 5)
    .map(job => `
### ${job.jobTitle}
- **Unternehmen:** ${job.companyName}
- **Standort:** ${job.location}
- **Portal:** ${job.portal}
- **Kontakte:**
${job.contacts.map(contact => 
    `  - ${contact.salutation} ${contact.firstName} ${contact.lastName} (${contact.position})${contact.email ? ` - ${contact.email}` : ''}${contact.phone ? ` - ${contact.phone}` : ''}`
).join('\n')}
`).join('\n')}

## Dateien
- **Excel-Datei:** \`it_jobs_mit_kontakten.xlsx\`
- **CSV-Datei:** \`it_jobs_mit_kontakten.csv\`

## Erstellt am
${new Date().toLocaleString('de-DE')}
`;
        
        return report;
    }
}

module.exports = DataProcessor;