# Facebook Auto Post Agent - Setup Guide

## Quick Start Guide

### Step 1: Facebook App Setup

1. **Go to Facebook Developers Console**
   - Visit: https://developers.facebook.com/
   - Click "My Apps" → "Create App"
   - Choose "Consumer" as the app type
   - Fill in app details (name, email, etc.)

2. **Add Facebook Login Product**
   - In your app dashboard, click "Add Product"
   - Select "Facebook Login"
   - Configure OAuth settings:
     - Valid OAuth Redirect URIs: `https://localhost:3000/auth/callback`

3. **Get App Credentials**
   - Go to Settings → Basic
   - Copy your App ID and App Secret
   - Keep these secure!

### Step 2: Generate Access Token

#### Option A: Using Graph API Explorer (Quick Testing)
1. Go to https://developers.facebook.com/tools/explorer/
2. Select your app from the dropdown
3. Click "Generate Access Token"
4. Select these permissions:
   - `groups_access_member_info`
   - `publish_to_groups`
   - `user_posts` (if needed)
5. Copy the generated token

#### Option B: Using OAuth Flow (Production)
1. Create an OAuth authorization URL:
   ```
   https://www.facebook.com/v18.0/dialog/oauth?
     client_id={app-id}&
     redirect_uri={redirect-uri}&
     scope=groups_access_member_info,publish_to_groups&
     response_type=code
   ```
2. Visit the URL and authorize your app
3. Exchange the code for an access token using the Graph API

### Step 3: Application Setup

1. **Install the application**:
   ```bash
   cd facebook_autopost_agent
   npm install
   ```

2. **Create environment file**:
   ```bash
   cp env.example .env
   ```

3. **Edit .env file**:
   ```env
   FACEBOOK_APP_ID=your_app_id_here
   FACEBOOK_APP_SECRET=your_app_secret_here
   FACEBOOK_ACCESS_TOKEN=your_access_token_here
   
   DEFAULT_DELAY_BETWEEN_POSTS=30000
   MAX_RETRY_ATTEMPTS=3
   ENABLE_LOGGING=true
   POSTS_PER_HOUR=10
   ```

4. **Start the application**:
   ```bash
   npm start
   ```

### Step 4: First Run Configuration

1. **Configure Groups**:
   - Select "🎯 Manage groups"
   - Choose "📋 View available groups" to see your groups
   - Choose "➕ Add groups to config" to select groups for posting
   - Only groups where you can post will be available

2. **Review Templates**:
   - Select "📝 Manage post templates"
   - Review the default templates
   - Create custom templates as needed

3. **Test Posting**:
   - Select "📤 Post to groups now"
   - Choose a template and select test groups
   - Monitor the results in logs

## Advanced Configuration

### Creating Custom Templates

Templates support variables that get replaced at post time:

```json
{
  "id": "my_template",
  "name": "My Custom Template",
  "message": "Hello {{name}}! Today is {{date}} and we have a special offer: {{offer}}",
  "link": "https://mywebsite.com",
  "imageUrl": null,
  "enabled": true
}
```

### Scheduling Posts

Use cron expressions for scheduling:

- **Every day at 9 AM**: `0 9 * * *`
- **Every Monday at 10 AM**: `0 10 * * 1`
- **Every 6 hours**: `0 */6 * * *`
- **First day of month**: `0 9 1 * *`

### Rate Limiting

Facebook has strict rate limits:
- **Posts per hour**: 10 (configurable)
- **API calls**: Various limits per endpoint
- **User limits**: Based on app verification status

## Common Permission Issues

### Required Permissions

For posting to groups, you need:
- `groups_access_member_info`: To see groups you're a member of
- `publish_to_groups`: To post to groups

### Getting Permissions

1. **Development Mode**: Basic permissions are available immediately
2. **Live Mode**: Some permissions require Facebook app review
3. **Business Verification**: May be required for sensitive permissions

### App Review Process

If you need advanced permissions:

1. Go to App Review in your Facebook app dashboard
2. Submit permissions for review
3. Provide detailed use case and screenshots
4. Wait for Facebook's approval (can take several days)

## Security Best Practices

### Token Management
- Use short-lived tokens when possible
- Implement token refresh logic for long-lived tokens
- Store tokens securely (environment variables, not in code)
- Monitor token usage in Facebook's developer dashboard

### Access Control
- Only add necessary permissions
- Regularly audit app permissions
- Remove unused apps and tokens
- Monitor for suspicious activity

### Data Protection
- Don't log sensitive data
- Use HTTPS for all communications
- Implement proper error handling
- Follow GDPR/privacy requirements

## Monitoring and Maintenance

### Log Management
- Logs are stored in JSON format by month
- Set up log rotation if needed
- Monitor for error patterns
- Archive old logs regularly

### Performance Monitoring
- Monitor API response times
- Track success/failure rates
- Set up alerts for high error rates
- Monitor Facebook rate limit usage

### Regular Maintenance
- Update dependencies regularly
- Monitor Facebook API changes
- Test posting functionality periodically
- Update access tokens before expiry

## Troubleshooting Common Issues

### Access Token Problems
```
Error: Invalid access token
```
**Solutions**:
- Regenerate the access token
- Check token permissions
- Verify app is in correct mode (development vs live)

### Group Access Issues
```
Error: Cannot post to group
```
**Solutions**:
- Verify you're a group member
- Check group posting settings
- Ensure group allows member posts
- Try with a different group

### Rate Limit Errors
```
Error: Rate limit exceeded
```
**Solutions**:
- Wait before retry (app does this automatically)
- Reduce posting frequency
- Check Facebook's current rate limits
- Consider spreading posts across more time

### App Review Required
```
Error: This operation requires app review
```
**Solutions**:
- Submit app for Facebook review
- Use development mode for testing
- Use a personal access token
- Reduce permission scope

## Getting Help

### Resources
- Facebook Graph API Documentation: https://developers.facebook.com/docs/graph-api/
- Facebook Community: https://www.facebook.com/groups/fbdevelopers/
- Graph API Explorer: https://developers.facebook.com/tools/explorer/

### Support
- Check application logs for detailed errors
- Review Facebook's error codes documentation
- Test with Facebook's Graph API Explorer
- Create detailed bug reports with error messages
