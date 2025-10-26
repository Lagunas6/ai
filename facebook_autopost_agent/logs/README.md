# Logs directory for Facebook Auto Post Agent

This directory contains activity logs organized by month.

## Log Format

Logs are stored as JSON files with the following structure:

```json
[
  {
    "type": "success",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "groupId": "123456789",
    "templateId": "welcome_post",
    "postId": "987654321_123456789",
    "message": "Welcome to our community! Today is 01/15/2024..."
  },
  {
    "type": "error", 
    "timestamp": "2024-01-15T10:35:00.000Z",
    "groupId": "987654321",
    "templateId": "daily_motivation",
    "error": "Rate limit exceeded"
  }
]
```

## File Naming

Log files are named using the pattern: `posts-YYYY-MM.json`

Examples:
- `posts-2024-01.json` - January 2024 logs
- `posts-2024-02.json` - February 2024 logs

## Log Types

- **success**: Successful posts with post ID
- **error**: Failed posting attempts with error details
- **warning**: Non-critical issues or warnings
- **info**: General information messages

## Maintenance

- Logs are automatically created when the application runs
- Consider archiving old log files periodically
- Monitor log file sizes for disk space management
