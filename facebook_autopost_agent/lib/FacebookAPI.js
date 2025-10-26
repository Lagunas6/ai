const axios = require('axios');
const fs = require('fs-extra');
const chalk = require('chalk');

class FacebookAPI {
    constructor(accessToken) {
        this.accessToken = accessToken;
        this.baseURL = 'https://graph.facebook.com/v18.0';
        this.rateLimitDelay = 1000; // 1 second between API calls
    }

    /**
     * Get user's groups
     */
    async getUserGroups() {
        try {
            const response = await axios.get(`${this.baseURL}/me/groups`, {
                params: {
                    access_token: this.accessToken,
                    fields: 'id,name,description,privacy,member_count'
                }
            });

            return response.data.data;
        } catch (error) {
            throw new Error(`Failed to fetch user groups: ${error.response?.data?.error?.message || error.message}`);
        }
    }

    /**
     * Post to a specific group
     */
    async postToGroup(groupId, message, link = null, imageUrl = null) {
        try {
            const postData = {
                message: message,
                access_token: this.accessToken
            };

            if (link) {
                postData.link = link;
            }

            if (imageUrl) {
                postData.url = imageUrl;
            }

            const response = await axios.post(`${this.baseURL}/${groupId}/feed`, postData);
            
            return response.data;
        } catch (error) {
            throw new Error(`Failed to post to group ${groupId}: ${error.response?.data?.error?.message || error.message}`);
        }
    }

    /**
     * Check if user can post to a group
     */
    async canPostToGroup(groupId) {
        try {
            const response = await axios.get(`${this.baseURL}/${groupId}`, {
                params: {
                    access_token: this.accessToken,
                    fields: 'can_post'
                }
            });

            return response.data.can_post || false;
        } catch (error) {
            console.warn(`Cannot check post permission for group ${groupId}: ${error.message}`);
            return false;
        }
    }

    /**
     * Validate access token
     */
    async validateToken() {
        try {
            const response = await axios.get(`${this.baseURL}/me`, {
                params: {
                    access_token: this.accessToken,
                    fields: 'id,name'
                }
            });

            return {
                valid: true,
                user: response.data
            };
        } catch (error) {
            return {
                valid: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }

    /**
     * Sleep function for rate limiting
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = FacebookAPI;
