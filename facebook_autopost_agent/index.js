#!/usr/bin/env node

const { program } = require('commander');
const inquirer = require('inquirer');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');
require('dotenv').config();

const AutoPoster = require('./lib/AutoPoster');
const PostManager = require('./lib/PostManager');

class FacebookAutoPosterCLI {
    constructor() {
        this.autoPoster = null;
        this.postManager = new PostManager();
    }

    async initialize() {
        const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;
        if (!accessToken) {
            console.error(chalk.red('❌ FACEBOOK_ACCESS_TOKEN not found in environment variables'));
            console.log(chalk.yellow('Please set up your .env file with the required Facebook API credentials'));
            process.exit(1);
        }

        this.autoPoster = new AutoPoster(accessToken);
        await this.autoPoster.initialize();
    }

    async main() {
        console.log(chalk.blue.bold('\n🚀 Facebook Auto Post Agent'));
        console.log(chalk.blue('================================\n'));

        while (true) {
            try {
                const { action } = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'action',
                        message: 'What would you like to do?',
                        choices: [
                            { name: '📤 Post to groups now', value: 'post_now' },
                            { name: '⏰ Schedule automatic posting', value: 'schedule' },
                            { name: '🎯 Manage groups', value: 'manage_groups' },
                            { name: '📝 Manage post templates', value: 'manage_templates' },
                            { name: '📊 View logs', value: 'view_logs' },
                            { name: '⏲️  View scheduled jobs', value: 'view_jobs' },
                            { name: '⚙️  Settings', value: 'settings' },
                            { name: '❌ Exit', value: 'exit' }
                        ]
                    }
                ]);

                switch (action) {
                    case 'post_now':
                        await this.handlePostNow();
                        break;
                    case 'schedule':
                        await this.handleSchedule();
                        break;
                    case 'manage_groups':
                        await this.handleManageGroups();
                        break;
                    case 'manage_templates':
                        await this.handleManageTemplates();
                        break;
                    case 'view_logs':
                        await this.handleViewLogs();
                        break;
                    case 'view_jobs':
                        await this.handleViewJobs();
                        break;
                    case 'settings':
                        await this.handleSettings();
                        break;
                    case 'exit':
                        console.log(chalk.yellow('\nThank you for using Facebook Auto Post Agent! 👋'));
                        process.exit(0);
                }

            } catch (error) {
                console.error(chalk.red(`\nError: ${error.message}`));
                await this.pressEnterToContinue();
            }
        }
    }

    async handlePostNow() {
        console.log(chalk.blue('\n📤 Post to Groups Now'));
        console.log('====================\n');

        const templates = await this.postManager.loadTemplates();
        const config = await this.postManager.loadGroupConfig();

        if (templates.length === 0) {
            console.log(chalk.yellow('No templates available. Please create templates first.'));
            return;
        }

        if (config.groups.length === 0) {
            console.log(chalk.yellow('No groups configured. Please configure groups first.'));
            return;
        }

        // Select template
        const { templateId } = await inquirer.prompt([
            {
                type: 'list',
                name: 'templateId',
                message: 'Select a post template:',
                choices: templates.filter(t => t.enabled).map(t => ({
                    name: `${t.name} - "${t.message.substring(0, 50)}..."`,
                    value: t.id
                }))
            }
        ]);

        // Select groups
        const { selectedGroups } = await inquirer.prompt([
            {
                type: 'checkbox',
                name: 'selectedGroups',
                message: 'Select groups to post to:',
                choices: config.groups.filter(g => g.enabled).map(g => ({
                    name: `${g.name} (${g.id})`,
                    value: g.id,
                    checked: true
                }))
            }
        ]);

        if (selectedGroups.length === 0) {
            console.log(chalk.yellow('No groups selected.'));
            return;
        }

        // Custom variables (optional)
        const { useCustomVars } = await inquirer.prompt([
            {
                type: 'confirm',
                name: 'useCustomVars',
                message: 'Do you want to use custom variables in the post?',
                default: false
            }
        ]);

        let customVariables = {};
        if (useCustomVars) {
            const { customVarsJson } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'customVarsJson',
                    message: 'Enter custom variables as JSON (e.g., {"name": "John", "product": "Widget"}):',
                    validate: (input) => {
                        try {
                            JSON.parse(input || '{}');
                            return true;
                        } catch {
                            return 'Please enter valid JSON';
                        }
                    }
                }
            ]);
            customVariables = JSON.parse(customVarsJson || '{}');
        }

        // Confirm and post
        console.log(chalk.yellow(`\nReady to post to ${selectedGroups.length} groups`));
        const { confirm } = await inquirer.prompt([
            {
                type: 'confirm',
                name: 'confirm',
                message: 'Continue with posting?',
                default: true
            }
        ]);

        if (confirm) {
            const result = await this.autoPoster.postToGroups(templateId, selectedGroups, customVariables);
            
            if (result.success) {
                console.log(chalk.green(`\n✅ Posting completed!`));
                console.log(chalk.green(`📊 ${result.summary.successful} successful, ${result.summary.failed} failed`));
            } else {
                console.log(chalk.red(`\n❌ Posting failed: ${result.error}`));
            }
        }

        await this.pressEnterToContinue();
    }

    async handleSchedule() {
        console.log(chalk.blue('\n⏰ Schedule Automatic Posting'));
        console.log('=============================\n');

        const templates = await this.postManager.loadTemplates();
        const config = await this.postManager.loadGroupConfig();

        if (templates.length === 0 || config.groups.length === 0) {
            console.log(chalk.yellow('Templates and groups must be configured first.'));
            return;
        }

        const answers = await inquirer.prompt([
            {
                type: 'list',
                name: 'templateId',
                message: 'Select template:',
                choices: templates.filter(t => t.enabled).map(t => ({
                    name: t.name,
                    value: t.id
                }))
            },
            {
                type: 'checkbox',
                name: 'groupIds',
                message: 'Select groups:',
                choices: config.groups.filter(g => g.enabled).map(g => ({
                    name: g.name,
                    value: g.id
                }))
            },
            {
                type: 'input',
                name: 'cronExpression',
                message: 'Enter cron expression (e.g., "0 9 * * *" for daily at 9 AM):',
                validate: (input) => {
                    const cronRegex = /^(\*|([0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-9]|5[0-9])|\*\/([0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-9]|5[0-9])) (\*|([0-9]|1[0-9]|2[0-3])|\*\/([0-9]|1[0-9]|2[0-3])) (\*|([1-9]|1[0-9]|2[0-9]|3[0-1])|\*\/([1-9]|1[0-9]|2[0-9]|3[0-1])) (\*|([1-9]|1[0-2])|\*\/([1-9]|1[0-2])) (\*|([0-6])|\*\/([0-6]))$/;
                    return cronRegex.test(input) || 'Please enter a valid cron expression';
                }
            }
        ]);

        try {
            const jobId = this.autoPoster.schedulePosting(
                answers.templateId,
                answers.groupIds,
                answers.cronExpression
            );
            console.log(chalk.green(`\n✅ Scheduled job created with ID: ${jobId}`));
        } catch (error) {
            console.error(chalk.red(`❌ Failed to create scheduled job: ${error.message}`));
        }

        await this.pressEnterToContinue();
    }

    async handleManageGroups() {
        console.log(chalk.blue('\n🎯 Manage Groups'));
        console.log('=================\n');

        const { action } = await inquirer.prompt([
            {
                type: 'list',
                name: 'action',
                message: 'What would you like to do?',
                choices: [
                    { name: '📋 View available groups', value: 'view' },
                    { name: '➕ Add groups to config', value: 'add' },
                    { name: '✏️  Edit group config', value: 'edit' },
                    { name: '🔙 Back to main menu', value: 'back' }
                ]
            }
        ]);

        switch (action) {
            case 'view':
                const groups = await this.autoPoster.getAvailableGroups();
                console.log(chalk.blue('\nAvailable Groups:'));
                groups.forEach(group => {
                    const canPostIcon = group.canPost ? '✅' : '❌';
                    console.log(`${canPostIcon} ${group.name} (${group.id}) - ${group.member_count} members`);
                });
                break;

            case 'add':
                const availableGroups = await this.autoPoster.getAvailableGroups();
                const config = await this.postManager.loadGroupConfig();
                const existingGroupIds = config.groups.map(g => g.id);
                
                const newGroups = availableGroups.filter(g => !existingGroupIds.includes(g.id) && g.canPost);
                
                if (newGroups.length === 0) {
                    console.log(chalk.yellow('No new groups available to add.'));
                    break;
                }

                const { selectedGroups } = await inquirer.prompt([
                    {
                        type: 'checkbox',
                        name: 'selectedGroups',
                        message: 'Select groups to add:',
                        choices: newGroups.map(g => ({
                            name: `${g.name} (${g.member_count} members)`,
                            value: g
                        }))
                    }
                ]);

                selectedGroups.forEach(group => {
                    config.groups.push({
                        id: group.id,
                        name: group.name,
                        enabled: true,
                        member_count: group.member_count
                    });
                });

                await this.postManager.saveGroupConfig(config);
                console.log(chalk.green(`✅ Added ${selectedGroups.length} groups to config`));
                break;

            case 'edit':
                const currentConfig = await this.postManager.loadGroupConfig();
                if (currentConfig.groups.length === 0) {
                    console.log(chalk.yellow('No groups in config.'));
                    break;
                }

                const { groupToEdit } = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'groupToEdit',
                        message: 'Select group to edit:',
                        choices: currentConfig.groups.map(g => ({
                            name: `${g.name} (${g.enabled ? 'Enabled' : 'Disabled'})`,
                            value: g.id
                        }))
                    }
                ]);

                const groupIndex = currentConfig.groups.findIndex(g => g.id === groupToEdit);
                const group = currentConfig.groups[groupIndex];

                const { enabled } = await inquirer.prompt([
                    {
                        type: 'confirm',
                        name: 'enabled',
                        message: `Enable posting for ${group.name}?`,
                        default: group.enabled
                    }
                ]);

                currentConfig.groups[groupIndex].enabled = enabled;
                await this.postManager.saveGroupConfig(currentConfig);
                console.log(chalk.green(`✅ Updated ${group.name}`));
                break;
        }

        if (action !== 'back') {
            await this.pressEnterToContinue();
        }
    }

    async handleManageTemplates() {
        console.log(chalk.blue('\n📝 Manage Post Templates'));
        console.log('========================\n');

        const { action } = await inquirer.prompt([
            {
                type: 'list',
                name: 'action',
                message: 'What would you like to do?',
                choices: [
                    { name: '👀 View templates', value: 'view' },
                    { name: '➕ Create new template', value: 'create' },
                    { name: '✏️  Edit template', value: 'edit' },
                    { name: '🗑️  Delete template', value: 'delete' },
                    { name: '🔙 Back to main menu', value: 'back' }
                ]
            }
        ]);

        const templates = await this.postManager.loadTemplates();

        switch (action) {
            case 'view':
                console.log(chalk.blue('\nTemplates:'));
                templates.forEach(template => {
                    const statusIcon = template.enabled ? '✅' : '❌';
                    console.log(`${statusIcon} ${template.name}: "${template.message.substring(0, 100)}..."`);
                });
                break;

            case 'create':
                const newTemplate = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'name',
                        message: 'Template name:',
                        validate: input => input.length > 0 || 'Name is required'
                    },
                    {
                        type: 'input',
                        name: 'message',
                        message: 'Post message (use {{variable}} for dynamic content):',
                        validate: input => input.length > 0 || 'Message is required'
                    },
                    {
                        type: 'input',
                        name: 'link',
                        message: 'Link URL (optional):'
                    },
                    {
                        type: 'input',
                        name: 'imageUrl',
                        message: 'Image URL (optional):'
                    }
                ]);

                templates.push({
                    id: `template_${Date.now()}`,
                    name: newTemplate.name,
                    message: newTemplate.message,
                    link: newTemplate.link || null,
                    imageUrl: newTemplate.imageUrl || null,
                    enabled: true
                });

                await this.postManager.saveTemplates(templates);
                console.log(chalk.green('✅ Template created successfully'));
                break;

            case 'edit':
                if (templates.length === 0) {
                    console.log(chalk.yellow('No templates available.'));
                    break;
                }

                const { templateToEdit } = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'templateToEdit',
                        message: 'Select template to edit:',
                        choices: templates.map(t => ({
                            name: t.name,
                            value: t.id
                        }))
                    }
                ]);

                const templateIndex = templates.findIndex(t => t.id === templateToEdit);
                const template = templates[templateIndex];

                const updatedTemplate = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'name',
                        message: 'Template name:',
                        default: template.name
                    },
                    {
                        type: 'input',
                        name: 'message',
                        message: 'Post message:',
                        default: template.message
                    },
                    {
                        type: 'input',
                        name: 'link',
                        message: 'Link URL:',
                        default: template.link || ''
                    },
                    {
                        type: 'input',
                        name: 'imageUrl',
                        message: 'Image URL:',
                        default: template.imageUrl || ''
                    },
                    {
                        type: 'confirm',
                        name: 'enabled',
                        message: 'Enable template?',
                        default: template.enabled
                    }
                ]);

                templates[templateIndex] = {
                    ...template,
                    name: updatedTemplate.name,
                    message: updatedTemplate.message,
                    link: updatedTemplate.link || null,
                    imageUrl: updatedTemplate.imageUrl || null,
                    enabled: updatedTemplate.enabled
                };

                await this.postManager.saveTemplates(templates);
                console.log(chalk.green('✅ Template updated successfully'));
                break;

            case 'delete':
                if (templates.length === 0) {
                    console.log(chalk.yellow('No templates available.'));
                    break;
                }

                const { templateToDelete } = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'templateToDelete',
                        message: 'Select template to delete:',
                        choices: templates.map(t => ({
                            name: t.name,
                            value: t.id
                        }))
                    }
                ]);

                const deleteIndex = templates.findIndex(t => t.id === templateToDelete);
                const templateToRemove = templates[deleteIndex];

                const { confirmDelete } = await inquirer.prompt([
                    {
                        type: 'confirm',
                        name: 'confirmDelete',
                        message: `Are you sure you want to delete "${templateToRemove.name}"?`,
                        default: false
                    }
                ]);

                if (confirmDelete) {
                    templates.splice(deleteIndex, 1);
                    await this.postManager.saveTemplates(templates);
                    console.log(chalk.green('✅ Template deleted successfully'));
                }
                break;
        }

        if (action !== 'back') {
            await this.pressEnterToContinue();
        }
    }

    async handleViewLogs() {
        console.log(chalk.blue('\n📊 View Logs'));
        console.log('=============\n');

        const logs = await this.postManager.getRecentLogs(20);
        
        if (logs.length === 0) {
            console.log(chalk.yellow('No logs available.'));
        } else {
            logs.forEach(log => {
                const icon = log.type === 'success' ? '✅' : '❌';
                const time = new Date(log.timestamp).toLocaleString();
                console.log(`${icon} [${time}] Group: ${log.groupId} - Template: ${log.templateId}`);
                if (log.error) {
                    console.log(chalk.red(`   Error: ${log.error}`));
                }
            });
        }

        await this.pressEnterToContinue();
    }

    async handleViewJobs() {
        console.log(chalk.blue('\n⏲️  View Scheduled Jobs'));
        console.log('=====================\n');

        const jobs = this.autoPoster.getScheduledJobs();
        
        if (jobs.length === 0) {
            console.log(chalk.yellow('No scheduled jobs.'));
        } else {
            jobs.forEach(job => {
                console.log(`🔄 ${job.id}`);
                console.log(`   Template: ${job.templateId}`);
                console.log(`   Groups: ${job.groupIds.length} groups`);
                console.log(`   Schedule: ${job.cronExpression}`);
                console.log(`   Created: ${new Date(job.created).toLocaleString()}\n`);
            });

            const { manageJob } = await inquirer.prompt([
                {
                    type: 'confirm',
                    name: 'manageJob',
                    message: 'Do you want to stop any scheduled job?',
                    default: false
                }
            ]);

            if (manageJob) {
                const { jobToStop } = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'jobToStop',
                        message: 'Select job to stop:',
                        choices: jobs.map(job => ({
                            name: `${job.id} (${job.cronExpression})`,
                            value: job.id
                        }))
                    }
                ]);

                if (this.autoPoster.stopScheduledJob(jobToStop)) {
                    console.log(chalk.green('✅ Job stopped successfully'));
                }
            }
        }

        await this.pressEnterToContinue();
    }

    async handleSettings() {
        console.log(chalk.blue('\n⚙️  Settings'));
        console.log('=============\n');

        const config = await this.postManager.loadGroupConfig();
        
        const settings = await inquirer.prompt([
            {
                type: 'input',
                name: 'delayBetweenPosts',
                message: 'Delay between posts (milliseconds):',
                default: config.settings.delayBetweenPosts || 30000,
                validate: input => !isNaN(input) && input > 0 || 'Please enter a valid number'
            },
            {
                type: 'input',
                name: 'maxRetryAttempts',
                message: 'Maximum retry attempts:',
                default: config.settings.maxRetryAttempts || 3,
                validate: input => !isNaN(input) && input >= 0 || 'Please enter a valid number'
            },
            {
                type: 'confirm',
                name: 'enableLogging',
                message: 'Enable logging?',
                default: config.settings.enableLogging !== false
            }
        ]);

        config.settings = {
            delayBetweenPosts: parseInt(settings.delayBetweenPosts),
            maxRetryAttempts: parseInt(settings.maxRetryAttempts),
            enableLogging: settings.enableLogging
        };

        await this.postManager.saveGroupConfig(config);
        console.log(chalk.green('✅ Settings saved successfully'));

        await this.pressEnterToContinue();
    }

    async pressEnterToContinue() {
        await inquirer.prompt([
            {
                type: 'input',
                name: 'continue',
                message: 'Press Enter to continue...'
            }
        ]);
    }
}

// Command line interface
program
    .version('1.0.0')
    .description('Facebook Auto Post Agent - Post to multiple groups automatically')
    .option('-i, --interactive', 'Run in interactive mode (default)', true)
    .parse();

// Main execution
(async () => {
    try {
        const cli = new FacebookAutoPosterCLI();
        await cli.initialize();
        await cli.main();
    } catch (error) {
        console.error(chalk.red(`\nFatal error: ${error.message}`));
        process.exit(1);
    }
})();
