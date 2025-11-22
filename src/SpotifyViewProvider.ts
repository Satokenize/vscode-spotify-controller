import * as vscode from 'vscode';
import { SpotifyClient } from './SpotifyClient';

export class SpotifyViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'spotify-control.view';
    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        private readonly _spotifyClient: SpotifyClient
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                this._extensionUri
            ]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        webviewView.webview.onDidReceiveMessage(data => {
            switch (data.type) {
                case 'play':
                    this._spotifyClient.play();
                    break;
                case 'pause':
                    this._spotifyClient.pause();
                    break;
                case 'next':
                    this._spotifyClient.next();
                    break;
                case 'prev':
                    this._spotifyClient.previous();
                    break;
            }
        });

        // Poll for updates
        setInterval(async () => {
            if (this._view && this._view.visible) {
                const state = await this._spotifyClient.getPlaybackState();
                if (state) {
                    this._view.webview.postMessage({ type: 'update', state });
                }
            }
        }, 1000);
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Spotify Control</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    padding: 0;
                    color: var(--vscode-foreground);
                    background-color: transparent;
                    display: flex;
                    flex-direction: column;
                    align-items: stretch;
                }
                .container {
                    width: 100%;
                    background: rgba(255, 255, 255, 0.05);
                    backdrop-filter: blur(10px);
                    padding: 10px;
                    box-sizing: border-box;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                }
                .top-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 10px;
                    text-align: left;
                }
                .album-art {
                    width: 50px;
                    height: 50px;
                    border-radius: 4px;
                    background-color: #333;
                    background-size: cover;
                    background-position: center;
                    flex-shrink: 0;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                }
                .track-info {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                }
                .track-name {
                    font-weight: bold;
                    font-size: 1em;
                    margin-bottom: 2px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .artist-name {
                    font-size: 0.85em;
                    opacity: 0.8;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .controls {
                    display: flex;
                    justify-content: center;
                    gap: 10px;
                    align-items: center;
                }
                button {
                    background: none;
                    border: none;
                    color: var(--vscode-foreground);
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: background 0.2s;
                }
                button:hover {
                    background: rgba(255, 255, 255, 0.1);
                }
                button svg {
                    width: 20px;
                    height: 20px;
                    fill: currentColor;
                }
                .play-pause-btn svg {
                    width: 28px;
                    height: 28px;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="top-row">
                    <div class="album-art" id="album-art"></div>
                    <div class="track-info">
                        <div class="track-name" id="track-name">Not Playing</div>
                        <div class="artist-name" id="artist-name">-</div>
                    </div>
                </div>
                <div class="controls">
                    <button id="prev-btn">
                        <svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
                    </button>
                    <button id="play-pause-btn" class="play-pause-btn">
                        <svg id="play-icon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                        <svg id="pause-icon" viewBox="0 0 24 24" style="display:none"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                    </button>
                    <button id="next-btn">
                        <svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
                    </button>
                </div>
            </div>
            <script>
                const vscode = acquireVsCodeApi();
                const albumArt = document.getElementById('album-art');
                const trackName = document.getElementById('track-name');
                const artistName = document.getElementById('artist-name');
                const playIcon = document.getElementById('play-icon');
                const pauseIcon = document.getElementById('pause-icon');

                document.getElementById('prev-btn').addEventListener('click', () => {
                    vscode.postMessage({ type: 'prev' });
                });
                
                document.getElementById('play-pause-btn').addEventListener('click', () => {
                    if (playIcon.style.display === 'none') {
                        vscode.postMessage({ type: 'pause' });
                    } else {
                        vscode.postMessage({ type: 'play' });
                    }
                });

                document.getElementById('next-btn').addEventListener('click', () => {
                    vscode.postMessage({ type: 'next' });
                });

                window.addEventListener('message', event => {
                    const message = event.data;
                    if (message.type === 'update') {
                        const state = message.state;
                        if (state && state.item) {
                            trackName.textContent = state.item.name;
                            artistName.textContent = state.item.artists.map(a => a.name).join(', ');
                            if (state.item.album.images.length > 0) {
                                albumArt.style.backgroundImage = 'url(' + state.item.album.images[0].url + ')';
                            }
                            
                            if (state.is_playing) {
                                playIcon.style.display = 'none';
                                pauseIcon.style.display = 'block';
                            } else {
                                playIcon.style.display = 'block';
                                pauseIcon.style.display = 'none';
                            }
                        } else {
                            trackName.textContent = 'Not Playing';
                            artistName.textContent = '-';
                            albumArt.style.backgroundImage = '';
                            playIcon.style.display = 'block';
                            pauseIcon.style.display = 'none';
                        }
                    }
                });
            </script>
        </body>
        </html>`;
    }
}
