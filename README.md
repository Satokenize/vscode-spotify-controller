# Spotify Control for VS Code

Control Spotify playback directly from VS Code's Explorer view.

## Features

- **Playback Control**: Play, Pause, Next, Previous.
- **Track Info**: See current track title, artist, and album art.
- **Dynamic Background**: The player background adapts to the album art color.
- **Compact Design**: Fits neatly into your Explorer sidebar.

## Setup

1.  Install the extension.
2.  Go to VS Code Settings and search for `Spotify`.
3.  Enter your **Client ID** and **Client Secret** from the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
    - Ensure your Redirect URI in the dashboard is set to `http://127.0.0.1:8000/callback`.
    - If in Development Mode, add your email to "Users and Access".
4.  Run the command `Spotify: Login` to authenticate.
