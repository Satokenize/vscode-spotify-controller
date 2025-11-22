"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const SpotifyViewProvider_1 = require("./SpotifyViewProvider");
const SpotifyClient_1 = require("./SpotifyClient");
function activate(context) {
    const spotifyClient = new SpotifyClient_1.SpotifyClient();
    const provider = new SpotifyViewProvider_1.SpotifyViewProvider(context.extensionUri, spotifyClient);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider(SpotifyViewProvider_1.SpotifyViewProvider.viewType, provider));
    context.subscriptions.push(vscode.commands.registerCommand('spotify-control.login', async () => {
        await spotifyClient.login();
    }));
}
function deactivate() { }
//# sourceMappingURL=extension.js.map