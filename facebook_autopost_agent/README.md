# Facebook Auto Post Agent

A powerful Node.js application that automates posting to multiple Facebook groups. This tool provides a complete solution for social media automation with an interactive CLI, scheduling capabilities, and comprehensive logging.

## 🚀 Features

- **Multi-Group Posting**: Post to multiple Facebook groups simultaneously
- **Interactive CLI**: User-friendly command-line interface
- **Post Templates**: Create and manage reusable post templates with dynamic variables
- **Scheduling**: Schedule automated posts using cron expressions
- **Rate Limiting**: Built-in rate limiting to respect Facebook API limits
- **Comprehensive Logging**: Track all posting activities with detailed logs
- **Group Management**: Easily configure and manage target groups
- **Error Handling**: Robust error handling with retry mechanisms
- **Template Variables**: Dynamic content with variables like {{date}}, {{time}}, etc.

## 📋 Requirements

### Facebook App Setup

1. **Create a Facebook App**:
   - Go to [Facebook Developers](https://developers.facebook.com/)
   - Create a new app for "Consumer" use case
   - Add "Facebook Login" product to your app

2. **Get App Credentials**:
   - Note down your App ID and App Secret from the app dashboard
   - Configure OAuth redirect URIs if needed

3. **Generate Access Token**:
   - Use Facebook's Graph API Explorer or generate via OAuth flow
   - Required permissions: `groups_access_member_info`, `publish_to_groups`
   - Make sure the token has `groups_access_member_info` and `publish_to_groups` permissions

### System Requirements

- Node.js 14.x or higher
- NPM or Yarn package manager

## 🔧 Installation

1. **Clone or create the project**:
```bash
git clone <repository-url>
cd facebook_autopost_agent
```

2. **Install dependencies**:
```bash
npm install
```

3. **Set up environment variables**:
```bash
cp env.example .env
```

Edit the `.env` file with your Facebook app credentials:
```env
FACEBOOK_APP_ID=your_app_id_here
FACEBOOK_APP_SECRET=your_app_secret_here
FACEBOOK_ACCESS_TOKEN=your_access_token_here

DEFAULT_DELAY_BETWEEN_POSTS=30000
MAX_RETRY_ATTEMPTS=3
ENABLE_LOGGING=true
POSTS_PER_HOUR=10
```

## 🎯 Usage

### Interactive Mode (Recommended)

Start the application in interactive mode:
```bash
npm start
```

The interactive CLI provides the following options:

1. **📤 Post to groups now**: Immediately post to selected groups
2. **⏰ Schedule automatic posting**: Set up scheduled posts using cron expressions
3. **🎯 Manage groups**: View, add, and configure target groups
4. **📝 Manage post templates**: Create and edit post templates
5. **📊 View logs**: Check recent posting activities and results
6. **⏲️ View scheduled jobs**: Monitor and manage scheduled posting jobs
7. **⚙️ Settings**: Configure application settings

### Template Variables

You can use dynamic variables in your post templates:

- `{{date}}` - Current date
- `{{time}}` - Current time  
- `{{timestamp}}` - ISO timestamp
- Custom variables can be passed when posting

Example template:
```
🎉 Welcome to our community! Today is {{date}} and we're excited to have you here!

Check out our latest {{product}} with {{discount}}% off!
```

### Scheduling

Use standard cron expressions for scheduling:

- `0 9 * * *` - Daily at 9:00 AM
- `0 */6 * * *` - Every 6 hours
- `0 9 * * 1` - Every Monday at 9:00 AM
- `0 12 1 * *` - First day of every month at noon

## 📁 Project Structure

```
facebook_autopost_agent/
├── lib/
│   ├── FacebookAPI.js      # Facebook Graph API wrapper
│   ├── PostManager.js      # Post templates and logging
│   └── AutoPoster.js       # Main automation logic
├── templates/
│   └── posts.json          # Post templates storage
├── config/
│   └── groups.json         # Group configurations
├── logs/                   # Activity logs (auto-generated)
├── package.json
├── env.example
└── index.js               # Main CLI application
```

## 🔒 Security & Best Practices

### Access Token Security
- Never commit your access token to version control
- Use environment variables for sensitive data
- Regularly rotate your access tokens
- Monitor token usage in Facebook's App Dashboard

### Rate Limiting
- The app includes built-in rate limiting (10 posts/hour by default)
- Facebook has strict rate limits - respect them to avoid account restrictions
- Use appropriate delays between posts (30+ seconds recommended)

### Group Permissions
- Only post to groups where you have explicit permission
- Some groups require admin approval for posts
- Always follow group rules and guidelines

## 🛠️ Configuration Files

### Group Configuration (`config/groups.json`)
```json
{
  "groups": [
    {
      "id": "GROUP_ID",
      "name": "Group Name",
      "enabled": true,
      "member_count": 1000
    }
  ],
  "settings": {
    "delayBetweenPosts": 30000,
    "maxRetryAttempts": 3,
    "enableLogging": true
  }
}
```

### Post Templates (`templates/posts.json`)
```json
[
  {
    "id": "welcome_post",
    "name": "Welcome Post",
    "message": "Welcome message with {{date}}",
    "link": "https://example.com",
    "imageUrl": null,
    "enabled": true
  }
]
```

## 📊 Logging

The application automatically logs all activities:

- **Success logs**: Successful posts with group ID, post ID, and timestamp
- **Error logs**: Failed attempts with error details
- **Monthly files**: Logs are organized by month for easy management

Log files are stored in the `logs/` directory with format: `posts-YYYY-MM.json`

## 🐛 Troubleshooting

### Common Issues

1. **"Invalid access token" error**:
   - Check if your token has expired
   - Verify the token has required permissions
   - Regenerate the token if necessary

2. **"Cannot post to group" error**:
   - Ensure you're a member of the target group
   - Check if the group allows member posts
   - Verify posting permissions

3. **Rate limit errors**:
   - Reduce posting frequency
   - Increase delays between posts
   - Check Facebook's rate limit documentation

4. **"App not approved" error**:
   - Some permissions require Facebook app review
   - Use a development token for testing
   - Submit for review if publishing publicly

### Debug Mode

Enable detailed logging by setting environment variable:
```bash
ENABLE_LOGGING=true
```

## 🚨 Important Notes

- **Facebook Terms**: Ensure your usage complies with Facebook's Terms of Service and Community Guidelines
- **Spam Prevention**: Avoid excessive posting that could be considered spam
- **Group Rules**: Always respect individual group rules and guidelines
- **Testing**: Test thoroughly with a small number of groups before scaling up
- **Backup**: Keep backups of your templates and configurations

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 🆘 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review Facebook's Graph API documentation
3. Check the logs for detailed error messages
4. Create an issue in the repository with detailed information

## ⚠️ Disclaimer

This tool is for educational and legitimate business purposes only. Users are responsible for:

- Complying with Facebook's Terms of Service
- Respecting group rules and community guidelines  
- Obtaining proper permissions before posting
- Not using the tool for spam or malicious activities

The developers are not responsible for any misuse of this tool or violations of platform policies.
