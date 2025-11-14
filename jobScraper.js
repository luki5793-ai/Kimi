const Apify = require('apify');
const axios = require('axios');
const cheerio = require('cheerio');
const { log } = Apify.utils;

class JobScraper {
    constructor() {
        this.excludedCompanies = [
            'Randstad', 'Adecco', 'Manpower', 'Hays', 'Robert Half', 'Michael Page',
            'Aerotek', 'Kelly', 'Tempo-Team', 'Unique', 'Start People', 'Actief',
            'Vedior', 'Tempo Team', 'Timing', 'USG People', 'Randstad', 'Adecco',
            'Manpower', 'Hays', 'Robert Half', 'Michael Page', 'Aerotek', 'Kelly',
            'Tempo-Team', 'Unique', 'Start People', 'Actief', 'Vedior', 'Tempo Team',
            'Timing', 'USG People', 'Personalvermittlung', 'Headhunter', 'Recruiting',
            'Consulting', 'Consultant', 'Beratung', 'Vermittlung', 'Zeitarbeit',
            'Leiharbeit', 'Personaldienstleistung', 'Personalberatung'
        ];
        
        this.jobPortals = [
            {
                name: 'Indeed',
                baseUrl: 'https://de.indeed.com',
                searchPath: '/Jobs',
                selectors: {
                    jobCard: '[data-testid="job-search-result"]',
                    title: 'h2 a',
                    company: '[data-testid="company-name"]',
                    location: '[data-testid="text-location"]',
                    link: 'h2 a'
                }
            },
            {
                name: 'StepStone',
                baseUrl: 'https://www.stepstone.de',
                searchPath: '/5/ergebnisliste.html',
                selectors: {
                    jobCard: '.job-element',
                    title: '.job-element__body h2 a',
                    company: '.job-element__body .company-name',
                    location: '.job-element__body .job-element__location',
                    link: '.job-element__body h2 a'
                }
            },
            {
                name: 'Monster',
                baseUrl: 'https://www.monster.de',
                searchPath: '/jobs/suche',
                selectors: {
                    jobCard: '.job-search-resultsstyle__JobCardWrap-sc-1wpt60k-0',
                    title: '.job-search-resultsstyle__JobCardTitle-sc-1wpt60k-2',
                    company: '.job-search-resultsstyle__JobCompanyName-sc-1wpt60k-3',
                    location: '.job-search-resultsstyle__JobCardLocation-sc-1wpt60k-4',
                    link: '.job-search-resultsstyle__JobCardTitle-sc-1wpt60k-2 a'
                }
            },
            {
                name: 'XING',
                baseUrl: 'https://www.xing.com',
                searchPath: '/jobs/search',
                selectors: {
                    jobCard: '.job-card',
                    title: '.job-card__title',
                    company: '.job-card__company-name',
                    location: '.job-card__location',
                    link: '.job-card__title a'
                }
            }
        ];
    }

    async scrapeAllPortals(keywords, location, maxListings) {
        const allJobs = [];
        
        for (const portal of this.jobPortals) {
            try {
                log.info(`Scrape ${portal.name}...`);
                const jobs = await this.scrapePortal(portal, keywords, location, maxListings);
                allJobs.push(...jobs);
                log.info(`${portal.name}: ${jobs.length} Jobs gefunden`);
            } catch (error) {
                log.error(`Fehler beim Scrapen von ${portal.name}:`, error.message);
            }
        }
        
        return allJobs;
    }

    async scrapePortal(portal, keywords, location, maxListings) {
        const jobs = [];
        const searchQueries = this.buildSearchQueries(keywords, location);
        
        for (const query of searchQueries) {
            if (jobs.length >= maxListings) break;
            
            try {
                const url = `${portal.baseUrl}${portal.searchPath}?${query}`;
                log.info(`Scrape URL: ${url}`);
                
                const response = await axios.get(url, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    },
                    timeout: 30000
                });
                
                const $ = cheerio.load(response.data);
                const jobCards = $(portal.selectors.jobCard);
                
                jobCards.each((index, element) => {
                    if (jobs.length >= maxListings) return false;
                    
                    const $element = $(element);
                    const job = this.extractJobData($element, portal, $);
                    
                    if (job && this.isValidJob(job)) {
                        jobs.push(job);
                    }
                });
                
            } catch (error) {
                log.error(`Fehler beim Scrapen von ${portal.name} mit Query ${query}:`, error.message);
            }
        }
        
        return jobs;
    }

    buildSearchQueries(keywords, location) {
        const queries = [];
        
        // Keywords kombiniert mit Location
        for (const keyword of keywords) {
            const params = new URLSearchParams({
                q: keyword,
                l: location,
                radius: '50',
                sort: 'date'
            });
            queries.push(params.toString());
        }
        
        // PLZ 5xxx spezifische Suche
        if (location === 'Köln' || location.includes('5')) {
            for (const keyword of keywords) {
                const params = new URLSearchParams({
                    q: keyword,
                    l: 'Nordrhein-Westfalen',
                    r: '50',
                    sort: 'date'
                });
                queries.push(params.toString());
            }
        }
        
        return queries;
    }

    extractJobData($element, portal, $) {
        try {
            const title = $element.find(portal.selectors.title).text().trim();
            const company = $element.find(portal.selectors.company).text().trim();
            const location = $element.find(portal.selectors.location).text().trim();
            const linkElement = $element.find(portal.selectors.link);
            const link = linkElement.attr('href') || '';
            
            if (!title || !company) return null;
            
            return {
                jobTitle: title,
                companyName: company,
                location: location,
                jobUrl: link.startsWith('http') ? link : `${portal.baseUrl}${link}`,
                portal: portal.name,
                scrapedAt: new Date().toISOString()
            };
        } catch (error) {
            log.error('Fehler beim Extrahieren von Job-Daten:', error.message);
            return null;
        }
    }

    isValidJob(job) {
        // Prüfe ob es sich um IT/Software Job handelt
        const itKeywords = ['software', 'it', 'developer', 'programmierer', 'entwickler', 
                           'systemadministrator', 'devops', 'cloud', 'data', 'engineer',
                           'java', 'python', 'javascript', 'react', 'angular', 'vue'];
        
        const jobTitleLower = job.jobTitle.toLowerCase();
        const isITJob = itKeywords.some(keyword => jobTitleLower.includes(keyword));
        
        // Prüfe Location (Köln/Bonn oder PLZ 5xxx)
        const locationLower = job.location.toLowerCase();
        const isInTargetRegion = locationLower.includes('köln') || 
                                locationLower.includes('bonn') ||
                                locationLower.includes('5') ||
                                locationLower.includes('nrw') ||
                                locationLower.includes('nordrhein-westfalen');
        
        return isITJob && isInTargetRegion;
    }

    async filterCompanies(jobListings) {
        const filteredJobs = [];
        
        for (const job of jobListings) {
            const isExcluded = this.excludedCompanies.some(excluded => 
                job.companyName.toLowerCase().includes(excluded.toLowerCase())
            );
            
            if (!isExcluded) {
                filteredJobs.push(job);
            }
        }
        
        log.info(`Gefiltert: ${jobListings.length} -> ${filteredJobs.length} Jobs`);
        return filteredJobs;
    }
}

module.exports = JobScraper;