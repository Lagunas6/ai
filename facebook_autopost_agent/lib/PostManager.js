const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class PostManager {
    constructor() {
        this.templatesPath = path.join(__dirname, '..', 'templates');
        this.configPath = path.join(__dirname, '..', 'config');
        this.logsPath = path.join(__dirname, '..', 'logs');
        
        this.ensureDirectories();
    }

    /**
     * Ensure required directories exist
     */
    async ensureDirectories() {
        await fs.ensureDir(this.templatesPath);
        await fs.ensureDir(this.configPath);
        await fs.ensureDir(this.logsPath);
    }

    /**
     * Load post templates
     */
    async loadTemplates() {
        try {
            const templatesFile = path.join(this.templatesPath, 'posts.json');
            
            if (await fs.pathExists(templatesFile)) {
                const templates = await fs.readJson(templatesFile);
                return templates;
            }

            // Create default template if none exists
            const defaultTemplates = [
                {
                    id: 'default',
                    name: 'Default Post',
                    message: 'Hello from the Facebook Auto Post Agent! 🚀',
                    link: null,
                    imageUrl: null,
                    enabled: true
                }
            ];

            await this.saveTemplates(defaultTemplates);
            return defaultTemplates;
        } catch (error) {
            console.error(chalk.red(`Error loading templates: ${error.message}`));
            return [];
        }
    }

    /**
     * Save post templates
     */
    async saveTemplates(templates) {
        try {
            const templatesFile = path.join(this.templatesPath, 'posts.json');
            await fs.writeJson(templatesFile, templates, { spaces: 2 });
            return true;
        } catch (error) {
            console.error(chalk.red(`Error saving templates: ${error.message}`));
            return false;
        }
    }

    /**
     * Load group configuration
     */
    async loadGroupConfig() {
        try {
            const configFile = path.join(this.configPath, 'groups.json');
            
            if (await fs.pathExists(configFile)) {
                const config = await fs.readJson(configFile);
                return config;
            }

            // Create default config if none exists
            const defaultConfig = {
                groups: [],
                settings: {
                    delayBetweenPosts: 30000,
                    maxRetryAttempts: 3,
                    enableLogging: true
                }
            };

            await this.saveGroupConfig(defaultConfig);
            return defaultConfig;
        } catch (error) {
            console.error(chalk.red(`Error loading group config: ${error.message}`));
            return { groups: [], settings: {} };
        }
    }

    /**
     * Save group configuration
     */
    async saveGroupConfig(config) {
        try {
            const configFile = path.join(this.configPath, 'groups.json');
            await fs.writeJson(configFile, config, { spaces: 2 });
            return true;
        } catch (error) {
            console.error(chalk.red(`Error saving group config: ${error.message}`));
            return false;
        }
    }

    /**
     * Log posting activity
     */
    async logActivity(activity) {
        if (!activity.timestamp) {
            activity.timestamp = new Date().toISOString();
        }

        try {
            const logFile = path.join(this.logsPath, `posts-${new Date().getFullYear()}-${(new Date().getMonth() + 1).toString().padStart(2, '0')}.json`);
            
            let logs = [];
            if (await fs.pathExists(logFile)) {
                logs = await fs.readJson(logFile);
            }

            logs.push(activity);
            await fs.writeJson(logFile, logs, { spaces: 2 });
            
            return true;
        } catch (error) {
            console.error(chalk.red(`Error logging activity: ${error.message}`));
            return false;
        }
    }

    /**
     * Get recent logs
     */
    async getRecentLogs(limit = 50) {
        try {
            const logFile = path.join(this.logsPath, `posts-${new Date().getFullYear()}-${(new Date().getMonth() + 1).toString().padStart(2, '0')}.json`);
            
            if (await fs.pathExists(logFile)) {
                const logs = await fs.readJson(logFile);
                return logs.slice(-limit);
            }

            return [];
        } catch (error) {
            console.error(chalk.red(`Error reading logs: ${error.message}`));
            return [];
        }
    }

    /**
     * Replace template variables in message
     */
    replaceTemplateVariables(message, variables = {}) {
        let processedMessage = message;

        // Default variables
        const defaultVars = {
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString(),
            timestamp: new Date().toISOString()
        };

        const allVars = { ...defaultVars, ...variables };

        // Replace variables in format {{variableName}}
        Object.keys(allVars).forEach(key => {
            const regex = new RegExp(`{{${key}}}`, 'g');
            processedMessage = processedMessage.replace(regex, allVars[key]);
        });

        return processedMessage;
    }
}

module.exports = PostManager;
