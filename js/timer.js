/**
 * FocusFlow - Timer Manager
 * Handles Pomodoro timer, stopwatch, and session management
 */

class TimerManager {
    constructor() {
        this.isRunning = false;
        this.isPaused = false;
        this.currentSession = 'focus'; // 'focus', 'break', 'longBreak'
        this.sessionCount = 0;
        this.timeLeft = 0;
        this.totalTime = 0;
        this.timerInterval = null;
        this.stopwatchTime = 0;
        this.stopwatchInterval = null;
        this.isStopwatchRunning = false;
        
        // Default durations (in minutes)
        this.durations = {
            focus: 25,
            break: 5,
            longBreak: 15
        };
        
        // Event listeners
        this.eventListeners = {
            sessionStart: [],
            sessionComplete: [],
            sessionPause: [],
            sessionResume: [],
            tick: []
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.startTimer = this.startTimer.bind(this);
        this.pauseTimer = this.pauseTimer.bind(this);
        this.resetTimer = this.resetTimer.bind(this);
        this.toggleTimer = this.toggleTimer.bind(this);
        this.tick = this.tick.bind(this);
        this.completeSession = this.completeSession.bind(this);
    }

    init() {
        console.log('🕐 Initializing Timer Manager...');
        
        // Load saved durations
        this.loadDurations();
        
        // Setup UI elements
        this.setupUI();
        
        // Initialize timer display
        this.updateDisplay();
        
        // Setup event listeners
        this.setupEventListeners();
        
        console.log('✅ Timer Manager initialized');
    }

    setupUI() {
        // Timer elements
        this.elements = {
            timeDisplay: document.getElementById('timeDisplay'),
            timerMode: document.getElementById('timerMode'),
            playPauseBtn: document.getElementById('playPauseBtn'),
            resetBtn: document.getElementById('resetBtn'),
            skipBtn: document.getElementById('skipBtn'),
            timerProgress: document.getElementById('timerProgress'),
            timerContainer: document.querySelector('.timer-container'),
            
            // Session settings
            focusTimeInput: document.getElementById('focusTime'),
            breakTimeInput: document.getElementById('breakTime'),
            longBreakTimeInput: document.getElementById('longBreakTime'),
            
            // Stopwatch elements
            stopwatchDisplay: document.getElementById('stopwatchDisplay'),
            stopwatchStart: document.getElementById('stopwatchStart'),
            stopwatchStop: document.getElementById('stopwatchStop'),
            stopwatchReset: document.getElementById('stopwatchReset'),
            
            // Quick timer buttons
            quickButtons: document.querySelectorAll('.quick-btn')
        };
        
        // Set initial values
        if (this.elements.focusTimeInput) {
            this.elements.focusTimeInput.value = this.durations.focus;
        }
        if (this.elements.breakTimeInput) {
            this.elements.breakTimeInput.value = this.durations.break;
        }
        if (this.elements.longBreakTimeInput) {
            this.elements.longBreakTimeInput.value = this.durations.longBreak;
        }
    }

    setupEventListeners() {
        // Main timer controls
        if (this.elements.playPauseBtn) {
            this.elements.playPauseBtn.addEventListener('click', this.toggleTimer);
        }
        
        if (this.elements.resetBtn) {
            this.elements.resetBtn.addEventListener('click', this.resetTimer);
        }
        
        if (this.elements.skipBtn) {
            this.elements.skipBtn.addEventListener('click', () => this.skipSession());
        }
        
        // Duration settings
        if (this.elements.focusTimeInput) {
            this.elements.focusTimeInput.addEventListener('change', (e) => {
                this.durations.focus = parseInt(e.target.value) || 25;
                this.saveDurations();
                if (this.currentSession === 'focus' && !this.isRunning) {
                    this.resetTimer();
                }
            });
        }
        
        if (this.elements.breakTimeInput) {
            this.elements.breakTimeInput.addEventListener('change', (e) => {
                this.durations.break = parseInt(e.target.value) || 5;
                this.saveDurations();
                if (this.currentSession === 'break' && !this.isRunning) {
                    this.resetTimer();
                }
            });
        }
        
        if (this.elements.longBreakTimeInput) {
            this.elements.longBreakTimeInput.addEventListener('change', (e) => {
                this.durations.longBreak = parseInt(e.target.value) || 15;
                this.saveDurations();
                if (this.currentSession === 'longBreak' && !this.isRunning) {
                    this.resetTimer();
                }
            });
        }
        
        // Quick timer buttons
        this.elements.quickButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const minutes = parseInt(e.target.dataset.time);
                this.startQuickTimer(minutes);
            });
        });
        
        // Stopwatch controls
        if (this.elements.stopwatchStart) {
            this.elements.stopwatchStart.addEventListener('click', () => this.toggleStopwatch());
        }
        
        if (this.elements.stopwatchStop) {
            this.elements.stopwatchStop.addEventListener('click', () => this.stopStopwatch());
        }
        
        if (this.elements.stopwatchReset) {
            this.elements.stopwatchReset.addEventListener('click', () => this.resetStopwatch());
        }
    }

    // Timer Core Functions
    startTimer() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.isPaused = false;
        
        // If starting fresh, set the time
        if (this.timeLeft === 0) {
            this.timeLeft = this.durations[this.currentSession] * 60;
            this.totalTime = this.timeLeft;
        }
        
        // Start the countdown
        this.timerInterval = setInterval(this.tick, 1000);
        
        // Update UI
        this.updatePlayPauseButton();
        this.updateTimerState('running');
        
        // Emit event
        this.emit('sessionStart', {
            type: this.currentSession,
            duration: this.durations[this.currentSession],
            sessionCount: this.sessionCount
        });
        
        console.log(`Started ${this.currentSession} session (${this.durations[this.currentSession]} min)`);
    }

    pauseTimer() {
        if (!this.isRunning) return;
        
        this.isRunning = false;
        this.isPaused = true;
        
        clearInterval(this.timerInterval);
        
        // Update UI
        this.updatePlayPauseButton();
        this.updateTimerState('paused');
        
        // Emit event
        this.emit('sessionPause', {
            type: this.currentSession,
            timeLeft: this.timeLeft
        });
        
        console.log(`Paused ${this.currentSession} session`);
    }

    resetTimer() {
        // Stop timer
        this.isRunning = false;
        this.isPaused = false;
        clearInterval(this.timerInterval);
        
        // Reset time
        this.timeLeft = this.durations[this.currentSession] * 60;
        this.totalTime = this.timeLeft;
        
        // Update UI
        this.updateDisplay();
        this.updatePlayPauseButton();
        this.updateTimerState('reset');
        
        console.log(`Reset ${this.currentSession} timer`);
    }

    toggleTimer() {
        if (this.isRunning) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }

    skipSession() {
        if (!this.isRunning && this.timeLeft === this.totalTime) {
            // If timer hasn't started, just switch to next session
            this.switchToNextSession();
            return;
        }
        
        // Complete current session immediately
        this.completeSession();
    }

    tick() {
        if (this.timeLeft <= 0) {
            this.completeSession();
            return;
        }
        
        this.timeLeft--;
        this.updateDisplay();
        this.updateProgress();
        
        // Emit tick event
        this.emit('tick', {
            timeLeft: this.timeLeft,
            totalTime: this.totalTime,
            session: this.currentSession
        });
        
        // Warning notifications
        if (this.timeLeft === 60) {
            this.showTimeWarning('1 minute remaining');
        } else if (this.timeLeft === 300 && this.currentSession === 'focus') {
            this.showTimeWarning('5 minutes remaining');
        }
    }

    completeSession() {
        // Stop timer
        this.isRunning = false;
        this.isPaused = false;
        clearInterval(this.timerInterval);
        
        const completedSession = {
            type: this.currentSession,
            duration: this.durations[this.currentSession],
            sessionCount: this.sessionCount,
            timestamp: new Date().toISOString()
        };
        
        // Update session count for focus sessions
        if (this.currentSession === 'focus') {
            this.sessionCount++;
        }
        
        // Save session to history
        this.saveSessionToHistory(completedSession);
        
        // Emit completion event
        this.emit('sessionComplete', completedSession);
        
        // Switch to next session
        this.switchToNextSession();
        
        console.log(`Completed ${completedSession.type} session #${this.sessionCount}`);
    }

    switchToNextSession() {
        let nextSession;
        
        if (this.currentSession === 'focus') {
            // After focus: short break or long break (every 4 sessions)
            nextSession = (this.sessionCount % 4 === 0) ? 'longBreak' : 'break';
        } else {
            // After any break: focus session
            nextSession = 'focus';
        }
        
        this.setSession(nextSession);
    }

    setSession(sessionType) {
        this.currentSession = sessionType;
        this.timeLeft = this.durations[sessionType] * 60;
        this.totalTime = this.timeLeft;
        
        this.updateDisplay();
        this.updateTimerState('ready');
        this.updatePlayPauseButton();
        
        console.log(`Switched to ${sessionType} session`);
    }

    startQuickTimer(minutes) {
        // Stop current timer
        this.resetTimer();
        
        // Set custom time
        this.timeLeft = minutes * 60;
        this.totalTime = this.timeLeft;
        this.currentSession = 'focus'; // Treat as focus session
        
        // Start immediately
        this.startTimer();
        
        console.log(`Started quick timer: ${minutes} minutes`);
    }

    // Stopwatch Functions
    toggleStopwatch() {
        if (this.isStopwatchRunning) {
            this.pauseStopwatch();
        } else {
            this.startStopwatch();
        }
    }

    startStopwatch() {
        if (this.isStopwatchRunning) return;
        
        this.isStopwatchRunning = true;
        this.stopwatchInterval = setInterval(() => {
            this.stopwatchTime++;
            this.updateStopwatchDisplay();
        }, 1000);
        
        // Update button
        if (this.elements.stopwatchStart) {
            this.elements.stopwatchStart.innerHTML = '<i class="fas fa-pause"></i>';
        }
    }

    pauseStopwatch() {
        this.isStopwatchRunning = false;
        clearInterval(this.stopwatchInterval);
        
        // Update button
        if (this.elements.stopwatchStart) {
            this.elements.stopwatchStart.innerHTML = '<i class="fas fa-play"></i>';
        }
    }

    stopStopwatch() {
        this.pauseStopwatch();
        
        // Save stopwatch session
        if (this.stopwatchTime > 0) {
            const session = {
                type: 'manual',
                duration: Math.round(this.stopwatchTime / 60),
                timestamp: new Date().toISOString()
            };
            this.saveSessionToHistory(session);
            
            this.emit('sessionComplete', session);
        }
    }

    resetStopwatch() {
        this.pauseStopwatch();
        this.stopwatchTime = 0;
        this.updateStopwatchDisplay();
    }

    // Display Update Functions
    updateDisplay() {
        if (!this.elements.timeDisplay || !this.elements.timerMode) return;
        
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        
        this.elements.timeDisplay.textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Update session mode text
        const modeTexts = {
            focus: 'Focus Time',
            break: 'Short Break',
            longBreak: 'Long Break'
        };
        this.elements.timerMode.textContent = modeTexts[this.currentSession] || 'Focus Time';
    }

    updateStopwatchDisplay() {
        if (!this.elements.stopwatchDisplay) return;
        
        const hours = Math.floor(this.stopwatchTime / 3600);
        const minutes = Math.floor((this.stopwatchTime % 3600) / 60);
        const seconds = this.stopwatchTime % 60;
        
        this.elements.stopwatchDisplay.textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    updateProgress() {
        if (!this.elements.timerProgress) return;
        
        const progress = 1 - (this.timeLeft / this.totalTime);
        const circumference = 2 * Math.PI * 45; // radius = 45
        const offset = circumference * (1 - progress);
        
        this.elements.timerProgress.style.strokeDasharray = circumference;
        this.elements.timerProgress.style.strokeDashoffset = offset;
    }

    updatePlayPauseButton() {
        if (!this.elements.playPauseBtn) return;
        
        const icon = this.elements.playPauseBtn.querySelector('i');
        if (icon) {
            icon.className = this.isRunning ? 'fas fa-pause' : 'fas fa-play';
        }
    }

    updateTimerState(state) {
        if (!this.elements.timerContainer) return;
        
        // Remove all state classes
        this.elements.timerContainer.classList.remove('running', 'paused', 'break', 'long-break', 'ready');
        
        // Add current state class
        if (state === 'running') {
            this.elements.timerContainer.classList.add('running');
            if (this.currentSession === 'break') {
                this.elements.timerContainer.classList.add('break');
            } else if (this.currentSession === 'longBreak') {
                this.elements.timerContainer.classList.add('long-break');
            }
        } else if (state === 'paused') {
            this.elements.timerContainer.classList.add('paused');
        }
    }

    showTimeWarning(message) {
        // Create a subtle notification for time warnings
        const notification = document.createElement('div');
        notification.className = 'time-warning fade-in';
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--warning);
            color: var(--text-white);
            padding: 1rem 2rem;
            border-radius: 8px;
            font-weight: 600;
            z-index: 1000;
            box-shadow: var(--shadow-lg);
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => notification.remove(), 300);
        }, 2000);
    }

    // Data Management
    saveSessionToHistory(session) {
        try {
            const history = JSON.parse(localStorage.getItem('focusflow-session-history') || '[]');
            history.push(session);
            
            // Keep only last 100 sessions
            if (history.length > 100) {
                history.splice(0, history.length - 100);
            }
            
            localStorage.setItem('focusflow-session-history', JSON.stringify(history));
        } catch (error) {
            console.error('Failed to save session history:', error);
        }
    }

    getSessionHistory() {
        try {
            return JSON.parse(localStorage.getItem('focusflow-session-history') || '[]');
        } catch (error) {
            console.error('Failed to load session history:', error);
            return [];
        }
    }

    getTodaysStats() {
        const today = new Date().toDateString();
        const history = this.getSessionHistory();
        
        const todaySessions = history.filter(session => {
            const sessionDate = new Date(session.timestamp).toDateString();
            return sessionDate === today;
        });
        
        const stats = {
            totalSessions: todaySessions.length,
            focusSessions: todaySessions.filter(s => s.type === 'focus').length,
            breakSessions: todaySessions.filter(s => s.type === 'break' || s.type === 'longBreak').length,
            totalTime: todaySessions.reduce((sum, s) => sum + s.duration, 0)
        };
        
        return stats;
    }

    loadDurations() {
        try {
            const saved = localStorage.getItem('focusflow-timer-durations');
            if (saved) {
                const durations = JSON.parse(saved);
                this.durations = { ...this.durations, ...durations };
            }
        } catch (error) {
            console.error('Failed to load durations:', error);
        }
    }

    saveDurations() {
        try {
            localStorage.setItem('focusflow-timer-durations', JSON.stringify(this.durations));
        } catch (error) {
            console.error('Failed to save durations:', error);
        }
    }

    // Event System
    on(event, callback) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(callback);
    }

    off(event, callback) {
        if (!this.eventListeners[event]) return;
        const index = this.eventListeners[event].indexOf(callback);
        if (index > -1) {
            this.eventListeners[event].splice(index, 1);
        }
    }

    emit(event, data) {
        if (!this.eventListeners[event]) return;
        this.eventListeners[event].forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in ${event} event listener:`, error);
            }
        });
    }

    // Public API
    getCurrentSession() {
        return {
            type: this.currentSession,
            timeLeft: this.timeLeft,
            totalTime: this.totalTime,
            isRunning: this.isRunning,
            isPaused: this.isPaused,
            sessionCount: this.sessionCount
        };
    }

    setDuration(sessionType, minutes) {
        if (this.durations.hasOwnProperty(sessionType)) {
            this.durations[sessionType] = minutes;
            this.saveDurations();
            
            // Update UI if needed
            const inputElement = document.getElementById(`${sessionType}Time`);
            if (inputElement) {
                inputElement.value = minutes;
            }
            
            // Reset timer if it's not running and we're changing current session
            if (!this.isRunning && this.currentSession === sessionType) {
                this.resetTimer();
            }
        }
    }

    getDuration(sessionType) {
        return this.durations[sessionType];
    }

    getDurations() {
        return { ...this.durations };
    }

    // Cleanup
    destroy() {
        clearInterval(this.timerInterval);
        clearInterval(this.stopwatchInterval);
        this.eventListeners = {};
        console.log('Timer Manager destroyed');
    }
}

// Add CSS for time warning if not already present
if (!document.querySelector('#timer-warning-styles')) {
    const style = document.createElement('style');
    style.id = 'timer-warning-styles';
    style.textContent = `
        .time-warning {
            animation: fadeIn 0.3s ease-out;
        }
        
        .time-warning.fade-out {
            animation: fadeOut 0.3s ease-in;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        
        @keyframes fadeOut {
            from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            to { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
        }
    `;
    document.head.appendChild(style);
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TimerManager;
} 
