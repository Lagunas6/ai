const FacebookAPI = require('./FacebookAPI');
const PostManager = require('./PostManager');
const chalk = require('chalk');
const cron = require('node-cron');

class AutoPoster {
    constructor(accessToken) {
        this.facebookAPI = new FacebookAPI(accessToken);
        this.postManager = new PostManager();
        this.isRunning = false;
        this.scheduledJobs = new Map();
        this.rateLimiter = {
            posts: [],
            maxPerHour: 10
        };
    }

    /**
     * Initialize the auto poster
     */
    async initialize() {
        console.log(chalk.blue('🔧 Initializing Facebook Auto Poster...'));
        
        // Validate access token
        const tokenValidation = await this.facebookAPI.validateToken();
        if (!tokenValidation.valid) {
            throw new Error(`Invalid access token: ${tokenValidation.error}`);
        }

        console.log(chalk.green(`✅ Authenticated as: ${tokenValidation.user.name}`));
        
        // Load configuration
        this.config = await this.postManager.loadGroupConfig();
        this.templates = await this.postManager.loadTemplates();

        console.log(chalk.green(`📁 Loaded ${this.templates.length} post templates`));
        console.log(chalk.green(`🎯 Configured for ${this.config.groups.length} groups`));

        return true;
    }

    /**
     * Get available groups for user
     */
    async getAvailableGroups() {
        try {
            console.log(chalk.blue('📋 Fetching available groups...'));
            const groups = await this.facebookAPI.getUserGroups();
            
            // Check posting permissions
            const groupsWithPermissions = [];
            for (const group of groups) {
                const canPost = await this.facebookAPI.canPostToGroup(group.id);
                groupsWithPermissions.push({
                    ...group,
                    canPost
                });
                await this.facebookAPI.sleep(100); // Small delay
            }

            return groupsWithPermissions;
        } catch (error) {
            console.error(chalk.red(`Error fetching groups: ${error.message}`));
            return [];
        }
    }

    /**
     * Post to multiple groups
     */
    async postToGroups(templateId, groupIds = null, customVariables = {}) {
        if (!this.isRunning) {
            this.isRunning = true;
        }

        try {
            // Get template
            const template = this.templates.find(t => t.id === templateId);
            if (!template || !template.enabled) {
                throw new Error(`Template '${templateId}' not found or disabled`);
            }

            // Use configured groups if none specified
            const targetGroups = groupIds || this.config.groups.filter(g => g.enabled).map(g => g.id);
            
            if (targetGroups.length === 0) {
                throw new Error('No target groups specified');
            }

            console.log(chalk.blue(`🚀 Starting to post to ${targetGroups.length} groups...`));

            const results = [];
            let successCount = 0;
            let failCount = 0;

            for (let i = 0; i < targetGroups.length; i++) {
                const groupId = targetGroups[i];
                
                // Check rate limit
                if (!this.checkRateLimit()) {
                    console.log(chalk.yellow('⏳ Rate limit reached. Waiting 1 hour...'));
                    await this.facebookAPI.sleep(60 * 60 * 1000); // Wait 1 hour
                    this.rateLimiter.posts = []; // Reset counter
                }

                try {
                    // Process template message
                    const message = this.postManager.replaceTemplateVariables(template.message, customVariables);
                    
                    console.log(chalk.yellow(`📤 Posting to group ${i + 1}/${targetGroups.length}...`));
                    
                    // Post to group
                    const result = await this.facebookAPI.postToGroup(
                        groupId,
                        message,
                        template.link,
                        template.imageUrl
                    );

                    // Log success
                    await this.postManager.logActivity({
                        type: 'success',
                        groupId: groupId,
                        templateId: templateId,
                        postId: result.id,
                        message: message
                    });

                    results.push({
                        groupId,
                        success: true,
                        postId: result.id
                    });

                    successCount++;
                    this.updateRateLimit();
                    
                    console.log(chalk.green(`✅ Successfully posted to group ${groupId}`));

                } catch (error) {
                    // Log error
                    await this.postManager.logActivity({
                        type: 'error',
                        groupId: groupId,
                        templateId: templateId,
                        error: error.message
                    });

                    results.push({
                        groupId,
                        success: false,
                        error: error.message
                    });

                    failCount++;
                    console.error(chalk.red(`❌ Failed to post to group ${groupId}: ${error.message}`));
                }

                // Delay between posts
                if (i < targetGroups.length - 1) {
                    const delay = this.config.settings.delayBetweenPosts || 30000;
                    console.log(chalk.blue(`⏱️  Waiting ${delay/1000}s before next post...`));
                    await this.facebookAPI.sleep(delay);
                }
            }

            console.log(chalk.green(`\n📊 Posting completed: ${successCount} successful, ${failCount} failed`));
            
            return {
                success: true,
                results,
                summary: {
                    total: targetGroups.length,
                    successful: successCount,
                    failed: failCount
                }
            };

        } catch (error) {
            console.error(chalk.red(`Error in batch posting: ${error.message}`));
            return {
                success: false,
                error: error.message
            };
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * Schedule automated posting
     */
    schedulePosting(templateId, groupIds, cronExpression, customVariables = {}) {
        if (!cron.validate(cronExpression)) {
            throw new Error('Invalid cron expression');
        }

        const jobId = `job_${Date.now()}`;
        const job = cron.schedule(cronExpression, async () => {
            console.log(chalk.blue(`⏰ Scheduled post triggered: ${new Date().toISOString()}`));
            await this.postToGroups(templateId, groupIds, customVariables);
        }, {
            scheduled: false
        });

        this.scheduledJobs.set(jobId, {
            job,
            templateId,
            groupIds,
            cronExpression,
            customVariables,
            created: new Date().toISOString()
        });

        job.start();
        console.log(chalk.green(`⏰ Scheduled job created: ${jobId}`));
        
        return jobId;
    }

    /**
     * Stop scheduled job
     */
    stopScheduledJob(jobId) {
        const scheduledJob = this.scheduledJobs.get(jobId);
        if (scheduledJob) {
            scheduledJob.job.stop();
            this.scheduledJobs.delete(jobId);
            console.log(chalk.green(`⏹️  Stopped scheduled job: ${jobId}`));
            return true;
        }
        return false;
    }

    /**
     * Get all scheduled jobs
     */
    getScheduledJobs() {
        const jobs = [];
        this.scheduledJobs.forEach((jobData, jobId) => {
            jobs.push({
                id: jobId,
                templateId: jobData.templateId,
                groupIds: jobData.groupIds,
                cronExpression: jobData.cronExpression,
                created: jobData.created
            });
        });
        return jobs;
    }

    /**
     * Check rate limit
     */
    checkRateLimit() {
        const now = Date.now();
        const hourAgo = now - (60 * 60 * 1000);
        
        // Remove old posts from rate limiter
        this.rateLimiter.posts = this.rateLimiter.posts.filter(time => time > hourAgo);
        
        return this.rateLimiter.posts.length < this.rateLimiter.maxPerHour;
    }

    /**
     * Update rate limit counter
     */
    updateRateLimit() {
        this.rateLimiter.posts.push(Date.now());
    }

    /**
     * Stop the auto poster
     */
    stop() {
        this.isRunning = false;
        // Stop all scheduled jobs
        this.scheduledJobs.forEach((jobData, jobId) => {
            jobData.job.stop();
        });
        this.scheduledJobs.clear();
        console.log(chalk.yellow('🛑 Auto Poster stopped'));
    }
}

module.exports = AutoPoster;
