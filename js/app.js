/**
 * FocusFlow - Main Application Controller
 * Coordinates all modules and handles app-wide functionality
 */

class FocusFlowApp {
    constructor() {
        this.isInitialized = false;
        this.modules = {};
        this.settings = {
            theme: 'light',
            soundNotifications: true,
            browserNotifications: false,
            dailySessionGoal: 5,
            dailyTaskGoal: 5
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.toggleTheme = this.toggleTheme.bind(this);
        this.showNotification = this.showNotification.bind(this);
        this.requestNotificationPermission = this.requestNotificationPermission.bind(this);
    }

    async init() {
        if (this.isInitialized) return;
        
        try {
            console.log('🌟 Initializing FocusFlow...');
            
            // Load settings from storage
            await this.loadSettings();
            
            // Apply initial theme
            this.applyTheme();
            
            // Initialize modules in dependency order
            await this.initializeModules();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Setup keyboard shortcuts
            this.setupKeyboardShortcuts();
            
            // Request notification permission if enabled
            if (this.settings.browserNotifications) {
                await this.requestNotificationPermission();
            }
            
            // Show welcome message
            this.showWelcomeMessage();
            
            this.isInitialized = true;
            console.log('✅ FocusFlow initialized successfully!');
            
        } catch (error) {
            console.error('❌ Failed to initialize FocusFlow:', error);
            this.showNotification('Failed to initialize app', 'error');
        }
    }

    async initializeModules() {
        try {
            // Initialize storage first (dependency for others)
            if (typeof StorageManager !== 'undefined') {
                this.modules.storage = new StorageManager();
                await this.modules.storage.init();
            }

            // Initialize quotes system
            if (typeof QuotesManager !== 'undefined') {
                this.modules.quotes = new QuotesManager();
                await this.modules.quotes.init();
                this.displayDailyQuote();
            }

            // Initialize timer
            if (typeof TimerManager !== 'undefined') {
                this.modules.timer = new TimerManager();
                this.modules.timer.init();
                
                // Set up timer event listeners
                this.modules.timer.on('sessionComplete', (data) => {
                    this.handleSessionComplete(data);
                });
                
                this.modules.timer.on('sessionStart', (data) => {
                    this.handleSessionStart(data);
                });
            }

            // Initialize todo manager
            if (typeof TodoManager !== 'undefined') {
                this.modules.todo = new TodoManager();
                this.modules.todo.init();
                
                this.modules.todo.on('taskComplete', (task) => {
                    this.handleTaskComplete(task);
                });
            }

            // Initialize Spotify (optional)
            if (typeof SpotifyManager !== 'undefined') {
                this.modules.spotify = new SpotifyManager();
                this.modules.spotify.init();
            }

            // Initialize widgets
            if (typeof WidgetManager !== 'undefined') {
                this.modules.widgets = new WidgetManager();
                this.modules.widgets.init();
            }

        } catch (error) {
            console.error('Error initializing modules:', error);
            throw error;
        }
    }

    setupEventListeners() {
        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', this.toggleTheme);
        }

        // Settings modal
        const settingsBtn = document.getElementById('settingsBtn');
        const settingsModal = document.getElementById('settingsModal');
        const closeSettingsModal = document.getElementById('closeSettingsModal');
        
        if (settingsBtn && settingsModal) {
            settingsBtn.addEventListener('click', () => this.showModal('settingsModal'));
        }
        
        if (closeSettingsModal) {
            closeSettingsModal.addEventListener('click', () => this.hideModal('settingsModal'));
        }

        // History modal
        const historyFab = document.getElementById('historyFab');
        const historyModal = document.getElementById('historyModal');
        const closeHistoryModal = document.getElementById('closeHistoryModal');
        
        if (historyFab && historyModal) {
            historyFab.addEventListener('click', () => {
                this.updateHistoryDisplay();
                this.showModal('historyModal');
            });
        }
        
        if (closeHistoryModal) {
            closeHistoryModal.addEventListener('click', () => this.hideModal('historyModal'));
        }

        // Settings form elements
        this.setupSettingsListeners();

        // Click outside modal to close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal(e.target.id);
            }
        });

        // Window beforeunload
        window.addEventListener('beforeunload', () => {
            this.saveSettings();
        });

        // Visibility change (page focus/blur)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.handlePageHidden();
            } else {
                this.handlePageVisible();
            }
        });
    }

    setupSettingsListeners() {
        // Sound notifications toggle
        const soundNotifications = document.getElementById('soundNotifications');
        if (soundNotifications) {
            soundNotifications.checked = this.settings.soundNotifications;
            soundNotifications.addEventListener('change', (e) => {
                this.settings.soundNotifications = e.target.checked;
                this.saveSettings();
            });
        }

        // Browser notifications toggle
        const browserNotifications = document.getElementById('browserNotifications');
        if (browserNotifications) {
            browserNotifications.checked = this.settings.browserNotifications;
            browserNotifications.addEventListener('change', async (e) => {
                this.settings.browserNotifications = e.target.checked;
                if (e.target.checked) {
                    await this.requestNotificationPermission();
                }
                this.saveSettings();
            });
        }

        // Daily goals
        const dailySessionGoal = document.getElementById('dailySessionGoal');
        const dailyTaskGoal = document.getElementById('dailyTaskGoal');
        
        if (dailySessionGoal) {
            dailySessionGoal.value = this.settings.dailySessionGoal;
            dailySessionGoal.addEventListener('change', (e) => {
                this.settings.dailySessionGoal = parseInt(e.target.value) || 5;
                this.saveSettings();
                this.updateGoalDisplay();
            });
        }
        
        if (dailyTaskGoal) {
            dailyTaskGoal.value = this.settings.dailyTaskGoal;
            dailyTaskGoal.addEventListener('change', (e) => {
                this.settings.dailyTaskGoal = parseInt(e.target.value) || 5;
                this.saveSettings();
                this.updateGoalDisplay();
            });
        }

        // Clear data button
        const clearDataBtn = document.getElementById('clearDataBtn');
        if (clearDataBtn) {
            clearDataBtn.addEventListener('click', () => {
                this.showConfirmDialog(
                    'Clear All Data',
                    'Are you sure you want to clear all data? This cannot be undone.',
                    () => this.clearAllData()
                );
            });
        }
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ignore if typing in input fields
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            // Space - Play/Pause timer
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.modules.timer) {
                    this.modules.timer.toggleTimer();
                }
            }

            // R - Reset timer
            if (e.code === 'KeyR') {
                e.preventDefault();
                if (this.modules.timer) {
                    this.modules.timer.resetTimer();
                }
            }

            // N - New task
            if (e.code === 'KeyN') {
                e.preventDefault();
                if (this.modules.todo) {
                    this.modules.todo.showAddTaskForm();
                }
            }

            // T - Toggle theme
            if (e.code === 'KeyT') {
                e.preventDefault();
                this.toggleTheme();
            }

            // H - Show history
            if (e.code === 'KeyH') {
                e.preventDefault();
                this.updateHistoryDisplay();
                this.showModal('historyModal');
            }

            // Escape - Close modals
            if (e.code === 'Escape') {
                this.hideAllModals();
            }
        });
    }

    // Theme Management
    toggleTheme() {
        this.settings.theme = this.settings.theme === 'light' ? 'dark' : 'light';
        this.applyTheme();
        this.saveSettings();
        
        // Update theme toggle icon
        const themeToggle = document.getElementById('themeToggle');
        const icon = themeToggle?.querySelector('i');
        if (icon) {
            icon.className = this.settings.theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
        
        this.showNotification(`Switched to ${this.settings.theme} theme`, 'success');
    }

    applyTheme() {
        document.body.className = `${this.settings.theme}-theme`;
    }

    // Modal Management
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            modal.classList.add('fade-in');
            document.body.style.overflow = 'hidden';
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('fade-in');
            document.body.style.overflow = '';
        }
    }

    hideAllModals() {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.style.display = 'none';
            modal.classList.remove('fade-in');
        });
        document.body.style.overflow = '';
    }

    // Event Handlers
    handleSessionComplete(sessionData) {
        console.log('Session completed:', sessionData);
        
        // Update statistics
        this.updateSessionStats(sessionData);
        
        // Show completion notification
        if (this.settings.soundNotifications) {
            this.playSound('complete');
        }
        
        if (this.settings.browserNotifications) {
            this.showBrowserNotification(
                'Session Complete!',
                `You completed a ${sessionData.type} session (${sessionData.duration} minutes)`
            );
        }
        
        // Show completion modal
        this.showSessionCompleteModal(sessionData);
        
        // Update goal progress
        this.updateGoalDisplay();
    }

    handleSessionStart(sessionData) {
        console.log('Session started:', sessionData);
        
        if (this.settings.soundNotifications) {
            this.playSound('start');
        }
        
        this.showNotification(`Started ${sessionData.type} session`, 'info');
    }

    handleTaskComplete(task) {
        console.log('Task completed:', task);
        
        this.showNotification('Task completed! 🎉', 'success');
        this.updateGoalDisplay();
    }

    handlePageHidden() {
        // App went to background - could pause non-essential features
        console.log('App hidden');
    }

    handlePageVisible() {
        // App came back to foreground - resume features
        console.log('App visible');
        this.updateGoalDisplay();
    }

    // Notification System
    showNotification(message, type = 'info', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification ${type} slide-in-up`;
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">
                    <i class="fas ${icons[type] || icons.info}"></i>
                </div>
                <div class="notification-text">
                    <div class="notification-message">${message}</div>
                </div>
                <button class="notification-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        // Add close functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => this.removeNotification(notification));
        
        document.body.appendChild(notification);
        
        // Auto remove after duration
        setTimeout(() => this.removeNotification(notification), duration);
    }

    removeNotification(notification) {
        if (notification && notification.parentNode) {
            notification.classList.add('slide-out-down');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }
    }

    async showBrowserNotification(title, body) {
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                new Notification(title, {
                    body,
                    icon: '/assets/icons/logo.png',
                    badge: '/assets/icons/logo.png'
                });
            } catch (error) {
                console.error('Failed to show browser notification:', error);
            }
        }
    }

    async requestNotificationPermission() {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                this.settings.browserNotifications = false;
                this.saveSettings();
                const checkbox = document.getElementById('browserNotifications');
                if (checkbox) checkbox.checked = false;
            }
        }
    }

    // Audio System
    playSound(soundType) {
        if (!this.settings.soundNotifications) return;
        
        try {
            const audio = new Audio(`/assets/sounds/${soundType}.mp3`);
            audio.volume = 0.5;
            audio.play().catch(error => {
                console.error('Failed to play sound:', error);
            });
        } catch (error) {
            console.error('Audio error:', error);
        }
    }

    // Session Complete Modal
    showSessionCompleteModal(sessionData) {
        // Create and show session complete modal
        const modal = document.createElement('div');
        modal.className = 'modal session-complete-modal';
        modal.style.display = 'flex';
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="completion-icon">🎉</div>
                <div class="completion-message">Session Complete!</div>
                <div class="completion-stats">
                    <div class="completion-stat">
                        <span class="completion-stat-number">${sessionData.duration}</span>
                        <span class="completion-stat-label">Minutes</span>
                    </div>
                    <div class="completion-stat">
                        <span class="completion-stat-number">${sessionData.type}</span>
                        <span class="completion-stat-label">Session</span>
                    </div>
                </div>
                <button class="control-btn primary" onclick="this.closest('.modal').remove()">
                    Continue
                </button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Auto close after 5 seconds
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 5000);
    }

    // Quotes
    displayDailyQuote() {
        if (this.modules.quotes) {
            const quote = this.modules.quotes.getDailyQuote();
            const quoteElement = document.getElementById('dailyQuote');
            if (quoteElement && quote) {
                quoteElement.innerHTML = `
                    <p>"${quote.text}"</p>
                    <footer>- ${quote.author}</footer>
                `;
            }
        }
    }

    // Statistics and Goals
    updateSessionStats(sessionData) {
        if (this.modules.storage) {
            const today = new Date().toDateString();
            const stats = this.modules.storage.get('dailyStats') || {};
            
            if (!stats[today]) {
                stats[today] = { sessions: 0, tasks: 0, focusTime: 0 };
            }
            
            stats[today].sessions++;
            stats[today].focusTime += sessionData.duration;
            
            this.modules.storage.set('dailyStats', stats);
        }
    }

    updateGoalDisplay() {
        const today = new Date().toDateString();
        const stats = this.modules.storage?.get('dailyStats') || {};
        const todayStats = stats[today] || { sessions: 0, tasks: 0 };
        
        // Update session progress
        const sessionProgress = document.querySelector('.goal-item:first-child .progress-fill');
        const sessionCount = document.querySelector('.goal-item:first-child .goal-count');
        
        if (sessionProgress && sessionCount) {
            const percentage = Math.min((todayStats.sessions / this.settings.dailySessionGoal) * 100, 100);
            sessionProgress.style.width = `${percentage}%`;
            sessionCount.textContent = `${todayStats.sessions}/${this.settings.dailySessionGoal}`;
        }
        
        // Update task progress
        const completedTasks = this.modules.todo?.getCompletedTasksToday() || 0;
        const taskProgress = document.querySelector('.goal-item:last-child .progress-fill');
        const taskCount = document.querySelector('.goal-item:last-child .goal-count');
        
        if (taskProgress && taskCount) {
            const percentage = Math.min((completedTasks / this.settings.dailyTaskGoal) * 100, 100);
            taskProgress.style.width = `${percentage}%`;
            taskCount.textContent = `${completedTasks}/${this.settings.dailyTaskGoal}`;
        }
    }

    updateHistoryDisplay() {
        if (!this.modules.storage) return;
        
        const stats = this.modules.storage.get('dailyStats') || {};
        const totalSessions = Object.values(stats).reduce((sum, day) => sum + day.sessions, 0);
        const totalFocusTime = Object.values(stats).reduce((sum, day) => sum + day.focusTime, 0);
        const completedTasks = this.modules.todo?.getTotalCompletedTasks() || 0;
        
        // Update stats display
        const totalSessionsEl = document.getElementById('totalSessions');
        const totalFocusTimeEl = document.getElementById('totalFocusTime');
        const completedTasksEl = document.getElementById('completedTasks');
        
        if (totalSessionsEl) totalSessionsEl.textContent = totalSessions;
        if (totalFocusTimeEl) totalFocusTimeEl.textContent = `${Math.round(totalFocusTime / 60)}h`;
        if (completedTasksEl) completedTasksEl.textContent = completedTasks;
    }

    // Settings Management
    async loadSettings() {
        if (this.modules.storage) {
            const savedSettings = this.modules.storage.get('appSettings');
            if (savedSettings) {
                this.settings = { ...this.settings, ...savedSettings };
            }
        } else {
            // Fallback to localStorage
            const savedSettings = localStorage.getItem('focusflow-settings');
            if (savedSettings) {
                this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
            }
        }
    }

    saveSettings() {
        if (this.modules.storage) {
            this.modules.storage.set('appSettings', this.settings);
        } else {
            // Fallback to localStorage
            localStorage.setItem('focusflow-settings', JSON.stringify(this.settings));
        }
    }

    clearAllData() {
        if (this.modules.storage) {
            this.modules.storage.clear();
        }
        localStorage.clear();
        this.showNotification('All data cleared successfully', 'success');
        setTimeout(() => location.reload(), 1000);
    }

    // Utility Methods
    showConfirmDialog(title, message, onConfirm) {
        const confirmed = confirm(`${title}\n\n${message}`);
        if (confirmed && onConfirm) {
            onConfirm();
        }
    }

    showWelcomeMessage() {
        const hour = new Date().getHours();
        let greeting;
        
        if (hour < 12) greeting = 'Good morning';
        else if (hour < 17) greeting = 'Good afternoon';
        else greeting = 'Good evening';
        
        this.showNotification(`${greeting}! Ready to focus? 🌟`, 'info', 4000);
    }

    // Public API for modules
    getSettings() {
        return { ...this.settings };
    }

    updateSetting(key, value) {
        this.settings[key] = value;
        this.saveSettings();
    }
}

// Global app instance
let focusFlowApp;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    focusFlowApp = new FocusFlowApp();
    await focusFlowApp.init();
});

// Export for other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FocusFlowApp;
} 
