import * as vscode from 'vscode';
import { SpotifyViewProvider } from './SpotifyViewProvider';
import { SpotifyClient } from './SpotifyClient';

export function activate(context: vscode.ExtensionContext) {
    const spotifyClient = new SpotifyClient();

    const provider = new SpotifyViewProvider(context.extensionUri, spotifyClient);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(SpotifyViewProvider.viewType, provider)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('spotify-control.login', async () => {
            await spotifyClient.login();
        })
    );
}

export function deactivate() { }
