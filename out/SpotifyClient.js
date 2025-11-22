"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpotifyClient = void 0;
const vscode = require("vscode");
const axios_1 = require("axios");
const http = require("http");
const url = require("url");
class SpotifyClient {
    constructor() {
        this.accessToken = null;
        this.refreshToken = null;
        this.expiresIn = 0;
        this.tokenExpirationTime = 0;
        this.clientId = '';
        this.clientSecret = '';
        this.redirectUri = 'http://127.0.0.1:8000/callback';
        this.loadConfig();
    }
    loadConfig() {
        const config = vscode.workspace.getConfiguration('spotify');
        this.clientId = (config.get('clientId') || '').trim();
        this.clientSecret = (config.get('clientSecret') || '').trim();
    }
    async login() {
        this.loadConfig();
        if (!this.clientId || !this.clientSecret) {
            vscode.window.showErrorMessage('Please configure spotify.clientId and spotify.clientSecret in settings.');
            return;
        }
        const state = Math.random().toString(36).substring(7);
        const scope = 'user-read-playback-state user-modify-playback-state user-read-currently-playing';
        const authUrl = `https://accounts.spotify.com/authorize?response_type=code&client_id=${this.clientId}&scope=${encodeURIComponent(scope)}&redirect_uri=${encodeURIComponent(this.redirectUri)}&state=${state}`;
        console.log('Spotify Auth URL:', authUrl);
        vscode.env.openExternal(vscode.Uri.parse(authUrl));
        // Start local server to handle callback
        const server = http.createServer(async (req, res) => {
            const reqUrl = url.parse(req.url || '', true);
            if (reqUrl.pathname === '/callback') {
                const code = reqUrl.query.code;
                if (code) {
                    try {
                        await this.getTokens(code);
                        res.end('Login successful! You can close this window.');
                        vscode.window.showInformationMessage('Spotify Login Successful!');
                    }
                    catch (err) {
                        console.error('Token Exchange Error:', err.response?.data || err.message);
                        res.end('Login failed. Check VS Code Debug Console for details.');
                        vscode.window.showErrorMessage('Spotify Login Failed. Check Debug Console.');
                    }
                }
                server.close();
            }
        });
        server.listen(8000);
    }
    async getTokens(code) {
        const params = new URLSearchParams();
        params.append('grant_type', 'authorization_code');
        params.append('code', code);
        params.append('redirect_uri', this.redirectUri);
        const response = await axios_1.default.post('https://accounts.spotify.com/api/token', params, {
            headers: {
                'Authorization': 'Basic ' + Buffer.from(this.clientId + ':' + this.clientSecret).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        this.accessToken = response.data.access_token;
        this.refreshToken = response.data.refresh_token;
        this.expiresIn = response.data.expires_in;
        this.tokenExpirationTime = Date.now() + this.expiresIn * 1000;
    }
    async refreshAccessToken() {
        if (!this.refreshToken)
            return;
        const params = new URLSearchParams();
        params.append('grant_type', 'refresh_token');
        params.append('refresh_token', this.refreshToken);
        const response = await axios_1.default.post('https://accounts.spotify.com/api/token', params, {
            headers: {
                'Authorization': 'Basic ' + Buffer.from(this.clientId + ':' + this.clientSecret).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        this.accessToken = response.data.access_token;
        if (response.data.refresh_token) {
            this.refreshToken = response.data.refresh_token;
        }
        this.expiresIn = response.data.expires_in;
        this.tokenExpirationTime = Date.now() + this.expiresIn * 1000;
    }
    async getHeaders() {
        if (Date.now() > this.tokenExpirationTime - 60000) {
            await this.refreshAccessToken();
        }
        return {
            'Authorization': `Bearer ${this.accessToken}`
        };
    }
    async getPlaybackState() {
        if (!this.accessToken)
            return null;
        try {
            const response = await axios_1.default.get('https://api.spotify.com/v1/me/player', {
                headers: await this.getHeaders()
            });
            return response.data;
        }
        catch (e) {
            console.error(e);
            return null;
        }
    }
    async play() {
        if (!this.accessToken)
            return;
        await axios_1.default.put('https://api.spotify.com/v1/me/player/play', {}, { headers: await this.getHeaders() });
    }
    async pause() {
        if (!this.accessToken)
            return;
        await axios_1.default.put('https://api.spotify.com/v1/me/player/pause', {}, { headers: await this.getHeaders() });
    }
    async next() {
        if (!this.accessToken)
            return;
        await axios_1.default.post('https://api.spotify.com/v1/me/player/next', {}, { headers: await this.getHeaders() });
    }
    async previous() {
        if (!this.accessToken)
            return;
        await axios_1.default.post('https://api.spotify.com/v1/me/player/previous', {}, { headers: await this.getHeaders() });
    }
}
exports.SpotifyClient = SpotifyClient;
//# sourceMappingURL=SpotifyClient.js.map