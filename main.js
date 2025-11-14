const Apify = require('apify');
const { log } = Apify.utils;
const JobScraper = require('./jobScraper');
const ContactResearcher = require('./contactResearcher');
const DataProcessor = require('./dataProcessor');

Apify.main(async () => {
    const input = await Apify.getInput();
    log.info('Actor Input:', input);

    const {
        jobKeywords = ['Softwareentwickler', 'IT', 'Programmierer', 'Developer', 'Systemadministrator', 'DevOps'],
        location = 'Köln',
        maxJobListings = 50,
        contactSearch = true
    } = input;

    // Initialisiere Scraper
    const scraper = new JobScraper();
    const researcher = new ContactResearcher();
    const processor = new DataProcessor();

    try {
        log.info('Starte Job-Scraping...');
        
        // Scrape Jobs von verschiedenen Portalen
        const jobListings = await scraper.scrapeAllPortals(jobKeywords, location, maxJobListings);
        log.info(`Gefundene Jobs: ${jobListings.length}`);

        // Filtere Unternehmen (keine Personalvermittlungen)
        const filteredJobs = await scraper.filterCompanies(jobListings);
        log.info(`Jobs nach Filter: ${filteredJobs.length}`);

        // Recherchiere Kontaktdaten
        let enhancedJobs = filteredJobs;
        if (contactSearch) {
            log.info('Starte Kontaktrecherche...');
            enhancedJobs = await researcher.enhanceWithContacts(filteredJobs);
            log.info(`Jobs mit Kontaktdaten: ${enhancedJobs.length}`);
        }

        // Verarbeite und exportiere Daten
        await processor.exportToExcel(enhancedJobs);
        await processor.exportToCSV(enhancedJobs);
        await processor.generateSummaryReport(enhancedJobs);

        // Speichere Daten im Dataset
        await Apify.pushData(enhancedJobs);

        log.info('Scraping erfolgreich abgeschlossen!');
        
    } catch (error) {
        log.error('Fehler beim Scraping:', error);
        throw error;
    }
});