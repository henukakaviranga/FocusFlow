/**
 * FocusFlow - Spotify Manager
 * Handles Spotify Web API integration for focus music
 */

class SpotifyManager {
    constructor() {
        this.isConnected = false;
        this.accessToken = null;
        this.refreshToken = null;
        this.tokenExpiryTime = null;
        this.deviceId = null;
        this.currentTrack = null;
        this.playlists = [];
        this.focusPlaylists = [];
        this.isPlaying = false;
        this.volume = 50;
        this.player = null;
        
        // Spotify Web API config (you'll need to register your app)
        this.clientId = 'c14d33ceedc143ca9c0430dcd625a8e2'; // Replace with your actual client ID
        this.redirectUri = window.location.origin + '/callback';
        this.scopes = [
            'streaming',
            'user-read-email',
            'user-read-private',
            'user-read-playback-state',
            'user-modify-playback-state',
            'playlist-read-private',
            'playlist-read-collaborative'
        ].join(' ');
        
        // Focus playlist keywords
        this.focusKeywords = [
            'focus', 'concentration', 'study', 'work', 'ambient', 
            'instrumental', 'lo-fi', 'lofi', 'chill', 'productivity'
        ];
        
        // Bind methods
        this.init = this.init.bind(this);
        this.connect = this.connect.bind(this);
        this.disconnect = this.disconnect.bind(this);
        this.playPause = this.playPause.bind(this);
        this.nextTrack = this.nextTrack.bind(this);
        this.previousTrack = this.previousTrack.bind(this);
        this.setVolume = this.setVolume.bind(this);
    }

    async init() {
        console.log('🎵 Initializing Spotify Manager...');
        
        // Check if already connected
        this.loadTokens();
        
        // Setup UI elements
        this.setupUI();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Check for authorization callback
        this.handleAuthCallback();
        
        // If we have valid tokens, try to connect
        if (this.accessToken && !this.isTokenExpired()) {
            await this.connectToSpotify();
        }
        
        console.log('✅ Spotify Manager initialized');
    }

    setupUI() {
        this.elements = {
            connectBtn: document.getElementById('connectSpotify'),
            musicControls: document.getElementById('musicControls'),
            playPauseBtn: document.getElementById('playPauseMusic'),
            prevBtn: document.getElementById('prevTrack'),
            nextBtn: document.getElementById('nextTrack'),
            volumeSlider: document.getElementById('volumeSlider'),
            playlistSelect: document.getElementById('playlistSelect')
        };
        
        // Set initial volume
        if (this.elements.volumeSlider) {
            this.elements.volumeSlider.value = this.volume;
        }
    }

    setupEventListeners() {
        // Connect button
        if (this.elements.connectBtn) {
            this.elements.connectBtn.addEventListener('click', () => {
                if (this.isConnected) {
                    this.disconnect();
                } else {
                    this.connect();
                }
            });
        }
        
        // Music controls
        if (this.elements.playPauseBtn) {
            this.elements.playPauseBtn.addEventListener('click', this.playPause);
        }
        
        if (this.elements.prevBtn) {
            this.elements.prevBtn.addEventListener('click', this.previousTrack);
        }
        
        if (this.elements.nextBtn) {
            this.elements.nextBtn.addEventListener('click', this.nextTrack);
        }
        
        // Volume control
        if (this.elements.volumeSlider) {
            this.elements.volumeSlider.addEventListener('input', (e) => {
                this.setVolume(parseInt(e.target.value));
            });
        }
        
        // Playlist selection
        if (this.elements.playlistSelect) {
            this.elements.playlistSelect.addEventListener('change', (e) => {
                const playlistId = e.target.value;
                if (playlistId) {
                    this.playPlaylist(playlistId);
                }
            });
        }
    }

    // Authentication Methods
    connect() {
        if (this.clientId === 'YOUR_SPOTIFY_CLIENT_ID') {
            this.showError('Spotify Client ID not configured. Please set up your Spotify app credentials.');
            return;
        }
        
        const authUrl = this.buildAuthUrl();
        
        // Open auth window
        const authWindow = window.open(
            authUrl,
            'spotify-auth',
            'width=600,height=700,scrollbars=yes,resizable=yes'
        );
        
        // Listen for auth completion
        const authCheckInterval = setInterval(() => {
            try {
                if (authWindow.closed) {
                    clearInterval(authCheckInterval);
                    // Check if we got tokens
                    setTimeout(() => {
                        this.handleAuthCallback();
                    }, 1000);
                }
            } catch (error) {
                // Window access denied, likely means auth completed
                clearInterval(authCheckInterval);
            }
        }, 1000);
    }

    buildAuthUrl() {
        const params = new URLSearchParams({
            client_id: this.clientId,
            response_type: 'code',
            redirect_uri: this.redirectUri,
            scope: this.scopes,
            state: this.generateRandomString(16)
        });
        
        return `https://accounts.spotify.com/authorize?${params.toString()}`;
    }

    async handleAuthCallback() {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        const error = urlParams.get('error');
        
        if (error) {
            this.showError(`Spotify authentication failed: ${error}`);
            return;
        }
        
        if (code) {
            try {
                await this.exchangeCodeForTokens(code);
                // Clean up URL
                window.history.replaceState({}, document.title, window.location.pathname);
            } catch (error) {
                this.showError('Failed to connect to Spotify');
                console.error('Auth error:', error);
            }
        }
    }

    async exchangeCodeForTokens(code) {
        // Note: In a real implementation, this should be done on your backend
        // for security reasons. This is a simplified version for demonstration.
        
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: this.redirectUri,
                client_id: this.clientId,
                // In production, use PKCE instead of client_secret
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            this.accessToken = data.access_token;
            this.refreshToken = data.refresh_token;
            this.tokenExpiryTime = Date.now() + (data.expires_in * 1000);
            
            this.saveTokens();
            await this.connectToSpotify();
        } else {
            throw new Error('Token exchange failed');
        }
    }

    async connectToSpotify() {
        try {
            // Initialize Spotify Web Playback SDK
            if (!window.Spotify) {
                await this.loadSpotifySDK();
            }
            
            // Create player
            this.player = new window.Spotify.Player({
                name: 'FocusFlow',
                getOAuthToken: cb => cb(this.accessToken),
                volume: this.volume / 100
            });
            
            // Setup player event listeners
            this.setupPlayerEvents();
            
            // Connect player
            const success = await this.player.connect();
            
            if (success) {
                this.isConnected = true;
                await this.loadUserPlaylists();
                this.updateUI();
                this.showSuccess('Connected to Spotify! 🎵');
            } else {
                throw new Error('Failed to connect player');
            }
            
        } catch (error) {
            console.error('Spotify connection error:', error);
            this.showError('Failed to connect to Spotify');
        }
    }

    async loadSpotifySDK() {
        return new Promise((resolve, reject) => {
            if (window.Spotify) {
                resolve();
                return;
            }
            
            const script = document.createElement('script');
            script.src = 'https://sdk.scdn.co/spotify-player.js';
            script.onload = () => {
                // Wait for Spotify SDK to be ready
                window.onSpotifyWebPlaybackSDKReady = () => {
                    resolve();
                };
            };
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    setupPlayerEvents() {
        if (!this.player) return;
        
        // Ready
        this.player.addListener('ready', ({ device_id }) => {
            console.log('Spotify player ready with device ID:', device_id);
            this.deviceId = device_id;
        });
        
        // Not ready
        this.player.addListener('not_ready', ({ device_id }) => {
            console.log('Spotify player not ready:', device_id);
        });
        
        // Player state changed
        this.player.addListener('player_state_changed', (state) => {
            if (!state) return;
            
            this.currentTrack = state.track_window.current_track;
            this.isPlaying = !state.paused;
            this.updateNowPlaying();
            this.updatePlayPauseButton();
        });
        
        // Errors
        this.player.addListener('initialization_error', ({ message }) => {
            console.error('Spotify initialization error:', message);
        });
        
        this.player.addListener('authentication_error', ({ message }) => {
            console.error('Spotify authentication error:', message);
            this.handleTokenExpiry();
        });
        
        this.player.addListener('account_error', ({ message }) => {
            console.error('Spotify account error:', message);
        });
        
        this.player.addListener('playback_error', ({ message }) => {
            console.error('Spotify playback error:', message);
        });
    }

    disconnect() {
        if (this.player) {
            this.player.disconnect();
            this.player = null;
        }
        
        this.isConnected = false;
        this.accessToken = null;
        this.refreshToken = null;
        this.deviceId = null;
        this.currentTrack = null;
        this.isPlaying = false;
        
        this.clearTokens();
        this.updateUI();
        this.showSuccess('Disconnected from Spotify');
    }

    // Playback Controls
    async playPause() {
        if (!this.player) return;
        
        try {
            await this.player.togglePlay();
        } catch (error) {
            console.error('Play/pause error:', error);
            this.showError('Playback control failed');
        }
    }

    async nextTrack() {
        if (!this.player) return;
        
        try {
            await this.player.nextTrack();
        } catch (error) {
            console.error('Next track error:', error);
            this.showError('Failed to skip track');
        }
    }

    async previousTrack() {
        if (!this.player) return;
        
        try {
            await this.player.previousTrack();
        } catch (error) {
            console.error('Previous track error:', error);
            this.showError('Failed to go to previous track');
        }
    }

    async setVolume(volume) {
        this.volume = Math.max(0, Math.min(100, volume));
        
        if (this.player) {
            try {
                await this.player.setVolume(this.volume / 100);
            } catch (error) {
                console.error('Volume control error:', error);
            }
        }
        
        // Update slider
        if (this.elements.volumeSlider) {
            this.elements.volumeSlider.value = this.volume;
        }
    }

    async playPlaylist(playlistId) {
        if (!this.deviceId || !this.accessToken) return;
        
        try {
            const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${this.deviceId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    context_uri: `spotify:playlist:${playlistId}`,
                    offset: { position: 0 },
                    position_ms: 0
                })
            });
            
            if (response.ok) {
                this.showSuccess('Playing focus playlist 🎶');
            } else {
                throw new Error('Failed to start playlist');
            }
        } catch (error) {
            console.error('Playlist play error:', error);
            this.showError('Failed to play playlist');
        }
    }

    // Playlist Management
    async loadUserPlaylists() {
        if (!this.accessToken) return;
        
        try {
            const response = await fetch('https://api.spotify.com/v1/me/playlists?limit=50', {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.playlists = data.items;
                this.focusPlaylists = this.filterFocusPlaylists(this.playlists);
                this.updatePlaylistDropdown();
            } else {
                throw new Error('Failed to load playlists');
            }
        } catch (error) {
            console.error('Playlist loading error:', error);
        }
    }

    filterFocusPlaylists(playlists) {
        return playlists.filter(playlist => {
            const name = playlist.name.toLowerCase();
            const description = (playlist.description || '').toLowerCase();
            
            return this.focusKeywords.some(keyword => 
                name.includes(keyword) || description.includes(keyword)
            );
        });
    }

    updatePlaylistDropdown() {
        if (!this.elements.playlistSelect) return;
        
        // Clear existing options
        this.elements.playlistSelect.innerHTML = '<option value="">Choose Focus Playlist</option>';
        
        // Add focus playlists first
        if (this.focusPlaylists.length > 0) {
            const focusGroup = document.createElement('optgroup');
            focusGroup.label = 'Focus Playlists';
            
            this.focusPlaylists.forEach(playlist => {
                const option = document.createElement('option');
                option.value = playlist.id;
                option.textContent = playlist.name;
                focusGroup.appendChild(option);
            });
            
            this.elements.playlistSelect.appendChild(focusGroup);
        }
        
        // Add all playlists
        if (this.playlists.length > 0) {
            const allGroup = document.createElement('optgroup');
            allGroup.label = 'All Playlists';
            
            this.playlists.slice(0, 20).forEach(playlist => { // Limit to 20 for performance
                const option = document.createElement('option');
                option.value = playlist.id;
                option.textContent = playlist.name;
                allGroup.appendChild(option);
            });
            
            this.elements.playlistSelect.appendChild(allGroup);
        }
    }

    // UI Updates
    updateUI() {
        this.updateConnectButton();
        this.updateMusicControls();
        this.updateNowPlaying();
    }

    updateConnectButton() {
        if (!this.elements.connectBtn) return;
        
        if (this.isConnected) {
            this.elements.connectBtn.innerHTML = '<i class="fab fa-spotify"></i> Disconnect';
            this.elements.connectBtn.style.background = '#1aa34a';
        } else {
            this.elements.connectBtn.innerHTML = '<i class="fab fa-spotify"></i> Connect Spotify';
            this.elements.connectBtn.style.background = '#1db954';
        }
    }

    updateMusicControls() {
        if (!this.elements.musicControls) return;
        
        this.elements.musicControls.style.display = this.isConnected ? 'flex' : 'none';
    }

    updatePlayPauseButton() {
        if (!this.elements.playPauseBtn) return;
        
        const icon = this.elements.playPauseBtn.querySelector('i');
        if (icon) {
            icon.className = this.isPlaying ? 'fas fa-pause' : 'fas fa-play';
        }
    }

    updateNowPlaying() {
        // Create or update now playing display
        let nowPlayingEl = document.querySelector('.now-playing');
        
        if (!nowPlayingEl && this.currentTrack) {
            nowPlayingEl = document.createElement('div');
            nowPlayingEl.className = 'now-playing';
            
            const spotifyContainer = document.querySelector('.spotify-container');
            if (spotifyContainer) {
                spotifyContainer.appendChild(nowPlayingEl);
            }
        }
        
        if (nowPlayingEl && this.currentTrack) {
            nowPlayingEl.innerHTML = `
                <div class="track-info">
                    <div class="track-title">${this.escapeHtml(this.currentTrack.name)}</div>
                    <div class="track-artist">${this.escapeHtml(this.currentTrack.artists.map(a => a.name).join(', '))}</div>
                </div>
                ${this.currentTrack.album.images[0] ? `
                    <img class="album-art" src="${this.currentTrack.album.images[0].url}" alt="Album art">
                ` : ''}
            `;
        } else if (nowPlayingEl && !this.currentTrack) {
            nowPlayingEl.remove();
        }
    }

    // Token Management
    saveTokens() {
        try {
            const tokenData = {
                accessToken: this.accessToken,
                refreshToken: this.refreshToken,
                expiryTime: this.tokenExpiryTime
            };
            localStorage.setItem('focusflow-spotify-tokens', JSON.stringify(tokenData));
        } catch (error) {
            console.error('Failed to save Spotify tokens:', error);
        }
    }

    loadTokens() {
        try {
            const saved = localStorage.getItem('focusflow-spotify-tokens');
            if (saved) {
                const tokenData = JSON.parse(saved);
                this.accessToken = tokenData.accessToken;
                this.refreshToken = tokenData.refreshToken;
                this.tokenExpiryTime = tokenData.expiryTime;
            }
        } catch (error) {
            console.error('Failed to load Spotify tokens:', error);
        }
    }

    clearTokens() {
        localStorage.removeItem('focusflow-spotify-tokens');
    }

    isTokenExpired() {
        return !this.tokenExpiryTime || Date.now() >= this.tokenExpiryTime;
    }

    async handleTokenExpiry() {
        if (this.refreshToken) {
            try {
                await this.refreshAccessToken();
            } catch (error) {
                console.error('Token refresh failed:', error);
                this.disconnect();
                this.showError('Spotify session expired. Please reconnect.');
            }
        } else {
            this.disconnect();
            this.showError('Spotify session expired. Please reconnect.');
        }
    }

    async refreshAccessToken() {
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: this.refreshToken,
                client_id: this.clientId
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            this.accessToken = data.access_token;
            this.tokenExpiryTime = Date.now() + (data.expires_in * 1000);
            
            if (data.refresh_token) {
                this.refreshToken = data.refresh_token;
            }
            
            this.saveTokens();
        } else {
            throw new Error('Token refresh failed');
        }
    }

    // Focus Session Integration
    startFocusMusic() {
        if (!this.isConnected) {
            this.showNotification('Connect Spotify to play focus music', 'info');
            return;
        }
        
        // Try to play a focus playlist automatically
        if (this.focusPlaylists.length > 0) {
            const randomPlaylist = this.focusPlaylists[Math.floor(Math.random() * this.focusPlaylists.length)];
            this.playPlaylist(randomPlaylist.id);
        }
    }

    pauseFocusMusic() {
        if (this.isConnected && this.isPlaying) {
            this.playPause();
        }
    }

    // Utility Methods
    generateRandomString(length) {
        const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        const values = crypto.getRandomValues(new Uint8Array(length));
        return values.reduce((acc, x) => acc + possible[x % possible.length], '');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        // Try to use the global app notification system
        if (window.focusFlowApp && typeof window.focusFlowApp.showNotification === 'function') {
            window.focusFlowApp.showNotification(message, type);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Public API
    getConnectionStatus() {
        return {
            isConnected: this.isConnected,
            currentTrack: this.currentTrack,
            isPlaying: this.isPlaying,
            volume: this.volume,
            deviceId: this.deviceId
        };
    }

    getCurrentTrack() {
        return this.currentTrack;
    }

    getPlaylists() {
        return {
            all: this.playlists,
            focus: this.focusPlaylists
        };
    }

    // Cleanup
    destroy() {
        if (this.player) {
            this.player.disconnect();
        }
        console.log('Spotify Manager destroyed');
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpotifyManager;
} 
