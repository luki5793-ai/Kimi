const Apify = require('apify');
const axios = require('axios');
const cheerio = require('cheerio');
const { log } = Apify.utils;

class ContactResearcher {
    constructor() {
        this.contactTitles = [
            'IT-Leiter', 'Leiter IT', 'Head of IT', 'IT Manager', 'IT Direktor',
            'Geschäftsführer', 'CEO', 'Geschäftsführerin', 'Personalreferent',
            'Personalabteilung', 'HR Manager', 'HR Director', 'Personalchef',
            'Leiter Personal', 'Head of HR', 'HR Business Partner', 'Personalleiter',
            'Recruiter', 'Talent Acquisition', 'Personalberater', 'HR Specialist'
        ];
        
        this.searchEngines = [
            'https://www.google.com/search',
            'https://www.bing.com/search',
            'https://duckduckgo.com/'
        ];
    }

    async enhanceWithContacts(jobListings) {
        const enhancedJobs = [];
        
        for (const job of jobListings) {
            try {
                log.info(`Recherchiere Kontakte für ${job.companyName}...`);
                
                const contacts = await this.findCompanyContacts(job.companyName);
                const enhancedJob = {
                    ...job,
                    contacts: contacts.slice(0, 2) // Maximal 2 Kontaktpersonen
                };
                
                enhancedJobs.push(enhancedJob);
                
                // Kurze Pause zwischen den Anfragen
                await this.delay(2000);
                
            } catch (error) {
                log.error(`Fehler bei Kontaktrecherche für ${job.companyName}:`, error.message);
                enhancedJobs.push({ ...job, contacts: [] });
            }
        }
        
        return enhancedJobs;
    }

    async findCompanyContacts(companyName) {
        const contacts = [];
        
        try {
            // Suche nach Firmen-Website
            const companyWebsite = await this.findCompanyWebsite(companyName);
            if (companyWebsite) {
                const websiteContacts = await this.extractContactsFromWebsite(companyWebsite);
                contacts.push(...websiteContacts);
            }
            
            // Suche nach Kontakten in Business-Netzwerken
            const linkedInContacts = await this.searchLinkedIn(companyName);
            contacts.push(...linkedInContacts);
            
            // Suche nach Kontakten in Online-Verzeichnissen
            const directoryContacts = await this.searchBusinessDirectories(companyName);
            contacts.push(...directoryContacts);
            
        } catch (error) {
            log.error(`Fehler bei Kontaktsuche für ${companyName}:`, error.message);
        }
        
        // Entferne Duplikate und filtere nach relevanten Positionen
        const uniqueContacts = this.filterUniqueContacts(contacts);
        const relevantContacts = this.filterRelevantContacts(uniqueContacts);
        
        return relevantContacts;
    }

    async findCompanyWebsite(companyName) {
        try {
            const searchQueries = [
                `${companyName} official website`,
                `${companyName} site:de`,
                `"${companyName}" Unternehmen`,
                `"${companyName}" GmbH`,
                `"${companyName}" AG`
            ];
            
            for (const query of searchQueries) {
                const results = await this.searchGoogle(query);
                if (results.length > 0) {
                    // Filtere nach Unternehmens-Websites
                    const companySites = results.filter(result => 
                        !result.link.includes('linkedin') &&
                        !result.link.includes('xing') &&
                        !result.link.includes('facebook') &&
                        !result.link.includes('twitter') &&
                        !result.link.includes('instagram') &&
                        result.link.includes('.de')
                    );
                    
                    if (companySites.length > 0) {
                        return companySites[0].link;
                    }
                }
            }
        } catch (error) {
            log.error(`Fehler bei Websitesuche für ${companyName}:`, error.message);
        }
        
        return null;
    }

    async extractContactsFromWebsite(websiteUrl) {
        const contacts = [];
        
        try {
            const response = await axios.get(websiteUrl, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
                timeout: 15000
            });
            
            const $ = cheerio.load(response.data);
            
            // Suche nach Kontaktseiten
            const contactLinks = [
                'a[href*="kontakt"]', 'a[href*="contact"]', 'a[href*="impressum"]',
                'a[href*="team"]', 'a[href*="ueber-uns"]', 'a[href*="about"]'
            ];
            
            for (const selector of contactLinks) {
                const link = $(selector).attr('href');
                if (link) {
                    const contactPageUrl = link.startsWith('http') ? link : new URL(link, websiteUrl).href;
                    const pageContacts = await this.extractFromContactPage(contactPageUrl);
                    contacts.push(...pageContacts);
                }
            }
            
            // Extrahiere allgemeine Kontaktinfos
            const generalContacts = this.extractGeneralContactInfo($, websiteUrl);
            contacts.push(...generalContacts);
            
        } catch (error) {
            log.error(`Fehler beim Extrahieren von Kontakten von ${websiteUrl}:`, error.message);
        }
        
        return contacts;
    }

    async extractFromContactPage(contactPageUrl) {
        const contacts = [];
        
        try {
            const response = await axios.get(contactPageUrl, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
                timeout: 15000
            });
            
            const $ = cheerio.load(response.data);
            
            // Suche nach Namen und Positionen
            const text = $('body').text();
            const potentialContacts = this.extractNamesAndPositions(text);
            
            for (const contact of potentialContacts) {
                const email = this.extractEmail(text);
                const phone = this.extractPhone(text);
                
                contacts.push({
                    salutation: this.determineSalutation(contact.name),
                    firstName: this.extractFirstName(contact.name),
                    lastName: this.extractLastName(contact.name),
                    position: contact.position,
                    email: email,
                    phone: phone,
                    source: contactPageUrl
                });
            }
            
        } catch (error) {
            log.error(`Fehler beim Extrahieren von Kontaktseite ${contactPageUrl}:`, error.message);
        }
        
        return contacts;
    }

    async searchLinkedIn(companyName) {
        const contacts = [];
        
        try {
            const searchQueries = [
                `site:linkedin.com "${companyName}" "IT-Leiter"`,
                `site:linkedin.com "${companyName}" "Head of IT"`,
                `site:linkedin.com "${companyName}" "Personalreferent"`,
                `site:linkedin.com "${companyName}" "HR Manager"`,
                `site:linkedin.com "${companyName}" "Geschäftsführer"`
            ];
            
            for (const query of searchQueries) {
                const results = await this.searchGoogle(query);
                
                for (const result of results.slice(0, 3)) {
                    const contact = this.parseLinkedInProfile(result);
                    if (contact) {
                        contacts.push(contact);
                    }
                }
            }
        } catch (error) {
            log.error(`Fehler bei LinkedIn-Suche für ${companyName}:`, error.message);
        }
        
        return contacts;
    }

    async searchBusinessDirectories(companyName) {
        const contacts = [];
        
        try {
            const directories = [
                'firmenwissen.de',
                'handelsregister.de',
                'bundesanzeiger.de',
                'gelbeseiten.de',
                'das-telefonbuch.de'
            ];
            
            for (const directory of directories) {
                const query = `site:${directory} "${companyName}"`;
                const results = await this.searchGoogle(query);
                
                for (const result of results.slice(0, 2)) {
                    const directoryContacts = await this.extractFromDirectory(result.link);
                    contacts.push(...directoryContacts);
                }
            }
        } catch (error) {
            log.error(`Fehler bei Verzeichnissuche für ${companyName}:`, error.message);
        }
        
        return contacts;
    }

    async searchGoogle(query) {
        try {
            // Verwendung der Apify Google Search API
            const response = await axios.get('https://api.apify.com/v2/actor-tasks/google_search/runs/last/dataset/items', {
                params: {
                    token: process.env.APIFY_TOKEN,
                    query: query,
                    maxResults: 10
                },
                timeout: 15000
            });
            
            return response.data || [];
        } catch (error) {
            log.error(`Fehler bei Google-Suche für "${query}":`, error.message);
            return [];
        }
    }

    extractNamesAndPositions(text) {
        const contacts = [];
        const lines = text.split(/[.\n]/);
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            
            // Suche nach Mustern wie "Max Mustermann, IT-Leiter"
            for (const title of this.contactTitles) {
                if (trimmedLine.includes(title)) {
                    const nameMatch = trimmedLine.match(/([A-Z][a-z]+\s+[A-Z][a-z]+)/);
                    if (nameMatch) {
                        contacts.push({
                            name: nameMatch[1],
                            position: title
                        });
                    }
                }
            }
        }
        
        return contacts;
    }

    extractEmail(text) {
        const emailRegex = /[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
        const match = text.match(emailRegex);
        return match ? match[0] : '';
    }

    extractPhone(text) {
        const phoneRegex = /(\+49|0049|\+?49)?[\s\-\/]?[\(]?[0-9]{2,4}[\)]?[\s\-\/]?[0-9]{2,4}[\s\-\/]?[0-9]{2,4}[\s\-\/]?[0-9]{2,4}/;
        const match = text.match(phoneRegex);
        return match ? match[0] : '';
    }

    determineSalutation(name) {
        // Einfache Heuristik basierend auf typischen deutschen Vornamen
        const maleNames = ['Max', 'Hans', 'Peter', 'Klaus', 'Michael', 'Thomas', 'Andreas', 'Stefan', 'Markus', 'Christian'];
        const femaleNames = ['Anna', 'Maria', 'Lisa', 'Sarah', 'Julia', 'Katrin', 'Nicole', 'Stefanie', 'Christine', 'Sabine'];
        
        const firstName = name.split(' ')[0];
        if (maleNames.some(male => firstName.toLowerCase().includes(male.toLowerCase()))) {
            return 'Herr';
        } else if (femaleNames.some(female => firstName.toLowerCase().includes(female.toLowerCase()))) {
            return 'Frau';
        } else {
            return 'Herr/Frau'; // Fallback
        }
    }

    extractFirstName(fullName) {
        return fullName.split(' ')[0] || '';
    }

    extractLastName(fullName) {
        const parts = fullName.split(' ');
        return parts.length > 1 ? parts[parts.length - 1] : '';
    }

    filterUniqueContacts(contacts) {
        const unique = [];
        const seen = new Set();
        
        for (const contact of contacts) {
            const key = `${contact.firstName}-${contact.lastName}-${contact.position}`;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(contact);
            }
        }
        
        return unique;
    }

    filterRelevantContacts(contacts) {
        return contacts.filter(contact => {
            const position = contact.position.toLowerCase();
            return this.contactTitles.some(title => 
                position.includes(title.toLowerCase()) ||
                title.toLowerCase().includes(position)
            );
        });
    }

    parseLinkedInProfile(result) {
        try {
            // Vereinfachte LinkedIn-Profil-Extraktion
            const url = result.link;
            const title = result.title || '';
            
            if (url.includes('linkedin.com/in/')) {
                const nameMatch = title.match(/^([^-]+)-/);
                if (nameMatch) {
                    const name = nameMatch[1].trim();
                    return {
                        salutation: this.determineSalutation(name),
                        firstName: this.extractFirstName(name),
                        lastName: this.extractLastName(name),
                        position: 'LinkedIn Profil',
                        email: '',
                        phone: '',
                        source: url
                    };
                }
            }
        } catch (error) {
            log.error('Fehler beim Parsen des LinkedIn-Profils:', error.message);
        }
        
        return null;
    }

    async extractFromDirectory(url) {
        // Platzhalter für zukünftige Implementierung
        return [];
    }

    extractGeneralContactInfo($, websiteUrl) {
        const contacts = [];
        
        try {
            // Suche nach allgemeinen Kontaktinfos
            const contactInfo = $('.contact, .kontakt, .impressum').text();
            if (contactInfo) {
                const email = this.extractEmail(contactInfo);
                const phone = this.extractPhone(contactInfo);
                
                if (email || phone) {
                    contacts.push({
                        salutation: 'Allgemein',
                        firstName: 'Allgemein',
                        lastName: 'Kontakt',
                        position: 'Allgemeine Kontaktinformation',
                        email: email,
                        phone: phone,
                        source: websiteUrl
                    });
                }
            }
        } catch (error) {
            log.error('Fehler beim Extrahieren allgemeiner Kontaktinfos:', error.message);
        }
        
        return contacts;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = ContactResearcher;