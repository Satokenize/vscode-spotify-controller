import * as vscode from 'vscode';
import axios from 'axios';
import * as http from 'http';
import * as url from 'url';

export class SpotifyClient {
    private accessToken: string | null = null;
    private refreshToken: string | null = null;
    private expiresIn: number = 0;
    private tokenExpirationTime: number = 0;
    private clientId: string = '';
    private clientSecret: string = '';
    private redirectUri = 'http://127.0.0.1:8000/callback';

    constructor() {
        this.loadConfig();
    }

    private loadConfig() {
        const config = vscode.workspace.getConfiguration('spotify');
        this.clientId = (config.get<string>('clientId') || '').trim();
        this.clientSecret = (config.get<string>('clientSecret') || '').trim();
    }

    public async login(): Promise<void> {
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
                const code = reqUrl.query.code as string;
                if (code) {
                    try {
                        await this.getTokens(code);
                        res.end('Login successful! You can close this window.');
                        vscode.window.showInformationMessage('Spotify Login Successful!');
                    } catch (err: any) {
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

    private async getTokens(code: string) {
        const params = new URLSearchParams();
        params.append('grant_type', 'authorization_code');
        params.append('code', code);
        params.append('redirect_uri', this.redirectUri);

        const response = await axios.post('https://accounts.spotify.com/api/token', params, {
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

    private async refreshAccessToken() {
        if (!this.refreshToken) return;

        const params = new URLSearchParams();
        params.append('grant_type', 'refresh_token');
        params.append('refresh_token', this.refreshToken);

        const response = await axios.post('https://accounts.spotify.com/api/token', params, {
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

    private async getHeaders() {
        if (Date.now() > this.tokenExpirationTime - 60000) {
            await this.refreshAccessToken();
        }
        return {
            'Authorization': `Bearer ${this.accessToken}`
        };
    }

    public async getPlaybackState() {
        if (!this.accessToken) return null;
        try {
            const response = await axios.get('https://api.spotify.com/v1/me/player', {
                headers: await this.getHeaders()
            });
            return response.data;
        } catch (e) {
            console.error(e);
            return null;
        }
    }

    public async play() {
        if (!this.accessToken) return;
        await axios.put('https://api.spotify.com/v1/me/player/play', {}, { headers: await this.getHeaders() });
    }

    public async pause() {
        if (!this.accessToken) return;
        await axios.put('https://api.spotify.com/v1/me/player/pause', {}, { headers: await this.getHeaders() });
    }

    public async next() {
        if (!this.accessToken) return;
        await axios.post('https://api.spotify.com/v1/me/player/next', {}, { headers: await this.getHeaders() });
    }

    public async previous() {
        if (!this.accessToken) return;
        await axios.post('https://api.spotify.com/v1/me/player/previous', {}, { headers: await this.getHeaders() });
    }
}
