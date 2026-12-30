/**
 * FocusFlow - Widgets Manager
 * Handles quick actions, shortcuts, and widget functionality
 */

class WidgetManager {
    constructor() {
        this.widgets = [];
        this.activeWidgets = [];
        this.updateInterval = null;
        this.shortcuts = [];
        
        // Widget types available
        this.widgetTypes = {
            quickTimer: 'Quick Timer',
            dailyGoals: 'Daily Goals', 
            quotes: 'Daily Quote',
            stats: 'Session Stats',
            weather: 'Weather',
            clock: 'Clock',
            streaks: 'Streaks'
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.createWidget = this.createWidget.bind(this);
        this.updateWidgets = this.updateWidgets.bind(this);
        this.handleQuickAction = this.handleQuickAction.bind(this);
    }

    async init() {
        console.log('🔧 Initializing Widgets Manager...');
        
        // Setup default widgets
        this.setupDefaultWidgets();
        
        // Setup quick actions
        this.setupQuickActions();
        
        // Setup keyboard shortcuts display
        this.setupShortcutsHelp();
        
        // Setup update interval for dynamic widgets
        this.setupUpdateInterval();
        
        // Setup widget customization
        this.setupWidgetCustomization();
        
        console.log('✅ Widgets Manager initialized');
    }

    setupDefaultWidgets() {
        // Quick Timer Widget (already in HTML)
        this.registerWidget({
            id: 'quick-timer',
            type: 'quickTimer',
            element: document.querySelector('.quick-timer'),
            update: this.updateQuickTimer.bind(this),
            interval: null // No auto-update needed
        });
        
        // Daily Goals Widget (already in HTML)
        this.registerWidget({
            id: 'daily-goals',
            type: 'dailyGoals', 
            element: document.querySelector('.daily-goals'),
            update: this.updateDailyGoals.bind(this),
            interval: 30000 // Update every 30 seconds
        });
        
        // Quote Widget (already in HTML)
        this.registerWidget({
            id: 'quote-widget',
            type: 'quotes',
            element: document.querySelector('.quote-widget'),
            update: this.updateQuoteWidget.bind(this),
            interval: null // Manual refresh only
        });
        
        // Create additional dynamic widgets
        this.createStatsWidget();
        this.createClockWidget();
        this.createStreaksWidget();
    }

    registerWidget(widget) {
        this.widgets.push(widget);
        if (widget.element) {
            this.activeWidgets.push(widget);
        }
    }

    createStatsWidget() {
        const statsWidget = this.createWidget('stats', 'Session Stats', `
            <div class="widget stats-widget" id="stats-widget">
                <h3><i class="fas fa-chart-line"></i> Today's Stats</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <span class="stat-number" id="todaySessions">0</span>
                        <span class="stat-label">Sessions</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number" id="todayFocusTime">0m</span>
                        <span class="stat-label">Focus Time</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number" id="todayTasks">0</span>
                        <span class="stat-label">Tasks Done</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number" id="todayStreak">0</span>
                        <span class="stat-label">Day Streak</span>
                    </div>
                </div>
            </div>
        `);
        
        // Add to dashboard if space available
        const dashboard = document.querySelector('.dashboard-grid');
        if (dashboard && this.activeWidgets.length < 4) {
            dashboard.appendChild(statsWidget);
            
            this.registerWidget({
                id: 'stats-widget',
                type: 'stats',
                element: statsWidget,
                update: this.updateStatsWidget.bind(this),
                interval: 60000 // Update every minute
            });
        }
    }

    createClockWidget() {
        const clockWidget = this.createWidget('clock', 'Clock', `
            <div class="widget clock-widget" id="clock-widget">
                <h3><i class="fas fa-clock"></i> Current Time</h3>
                <div class="clock-display">
                    <div class="time" id="currentTime">00:00:00</div>
                    <div class="date" id="currentDate">Today</div>
                </div>
                <div class="timezone" id="timezone">UTC</div>
            </div>
        `);
        
        this.registerWidget({
            id: 'clock-widget',
            type: 'clock',
            element: clockWidget,
            update: this.updateClockWidget.bind(this),
            interval: 1000 // Update every second
        });
    }

    createStreaksWidget() {
        const streaksWidget = this.createWidget('streaks', 'Streaks', `
            <div class="widget streaks-widget" id="streaks-widget">
                <h3><i class="fas fa-fire"></i> Streaks</h3>
                <div class="streaks-display">
                    <div class="streak-item">
                        <span class="streak-number" id="currentStreak">0</span>
                        <span class="streak-label">Current</span>
                    </div>
                    <div class="streak-item">
                        <span class="streak-number" id="longestStreak">0</span>
                        <span class="streak-label">Longest</span>
                    </div>
                </div>
                <div class="streak-calendar" id="streakCalendar">
                    <!-- Mini calendar showing streak days -->
                </div>
            </div>
        `);
        
        this.registerWidget({
            id: 'streaks-widget',
            type: 'streaks',
            element: streaksWidget,
            update: this.updateStreaksWidget.bind(this),
            interval: 300000 // Update every 5 minutes
        });
    }

    createWidget(type, title, content) {
        const widget = document.createElement('div');
        widget.innerHTML = content;
        return widget.firstElementChild;
    }

updateQuickTimer() {
        // Quick timer is event-driven, no regular updates needed
        // But we can enhance the buttons with current timer state
        const quickButtons = document.querySelectorAll('.quick-btn');
        
        quickButtons.forEach(btn => {
            const minutes = parseInt(btn.dataset.time);
            const isCurrentSession = this.isCurrentTimerDuration(minutes);
            
            btn.classList.toggle('active', isCurrentSession);
            
            if (isCurrentSession) {
                btn.innerHTML = `<i class="fas fa-play"></i> ${minutes}m (Active)`;
            } else {
                btn.innerHTML = `<i class="fas fa-clock"></i> ${minutes}m Focus`;
            }
        });
    }

    updateDailyGoals() {
        // Get today's statistics
        const stats = this.getTodayStats();
        const settings = this.getAppSettings();
        
        // Update session progress
        const sessionProgress = document.querySelector('.goal-item:first-child .progress-fill');
        const sessionCount = document.querySelector('.goal-item:first-child .goal-count');
        
        if (sessionProgress && sessionCount) {
            const sessionPercentage = Math.min((stats.sessions / settings.dailySessionGoal) * 100, 100);
            sessionProgress.style.width = `${sessionPercentage}%`;
            sessionCount.textContent = `${stats.sessions}/${settings.dailySessionGoal}`;
            
            // Add completion effect
            if (stats.sessions >= settings.dailySessionGoal) {
                sessionProgress.parentElement.classList.add('completed');
            }
        }
        
        // Update task progress
        const taskProgress = document.querySelector('.goal-item:last-child .progress-fill');
        const taskCount = document.querySelector('.goal-item:last-child .goal-count');
        
        if (taskProgress && taskCount) {
            const taskPercentage = Math.min((stats.completedTasks / settings.dailyTaskGoal) * 100, 100);
            taskProgress.style.width = `${taskPercentage}%`;
            taskCount.textContent = `${stats.completedTasks}/${settings.dailyTaskGoal}`;
            
            // Add completion effect
            if (stats.completedTasks >= settings.dailyTaskGoal) {
                taskProgress.parentElement.classList.add('completed');
            }
        }
    }

    updateQuoteWidget() {
        // Handled by QuotesManager, but we can add enhancements
        const quoteWidget = document.querySelector('.quote-widget');
        if (quoteWidget) {
            const now = new Date();
            const timeOfDay = this.getTimeOfDay(now);
            
            // Add time-based styling
            quoteWidget.classList.remove('morning', 'afternoon', 'evening', 'night');
            quoteWidget.classList.add(timeOfDay);
        }
    }

    updateStatsWidget() {
        const stats = this.getTodayStats();
        
        // Update session count
        const sessionsEl = document.getElementById('todaySessions');
        if (sessionsEl) {
            sessionsEl.textContent = stats.sessions;
            this.animateNumber(sessionsEl, stats.sessions);
        }
        
        // Update focus time
        const focusTimeEl = document.getElementById('todayFocusTime');
        if (focusTimeEl) {
            const hours = Math.floor(stats.focusTime / 60);
            const minutes = stats.focusTime % 60;
            const timeText = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
            focusTimeEl.textContent = timeText;
        }
        
        // Update completed tasks
        const tasksEl = document.getElementById('todayTasks');
        if (tasksEl) {
            tasksEl.textContent = stats.completedTasks;
            this.animateNumber(tasksEl, stats.completedTasks);
        }
        
        // Update streak
        const streakEl = document.getElementById('todayStreak');
        if (streakEl) {
            const streakDays = this.getCurrentStreak();
            streakEl.textContent = streakDays;
            this.animateNumber(streakEl, streakDays);
        }
    }

    updateClockWidget() {
        const now = new Date();
        
        // Update time
        const timeEl = document.getElementById('currentTime');
        if (timeEl) {
            const timeString = now.toLocaleTimeString('en-US', { 
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            timeEl.textContent = timeString;
        }
        
        // Update date
        const dateEl = document.getElementById('currentDate');
        if (dateEl) {
            const dateString = now.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            dateEl.textContent = dateString;
        }
        
        // Update timezone
        const timezoneEl = document.getElementById('timezone');
        if (timezoneEl) {
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            timezoneEl.textContent = timezone;
        }
    }

    updateStreaksWidget() {
        const streakData = this.getStreakData();
        
        // Update current streak
        const currentStreakEl = document.getElementById('currentStreak');
        if (currentStreakEl) {
            currentStreakEl.textContent = streakData.current;
            this.animateNumber(currentStreakEl, streakData.current);
        }
        
        // Update longest streak
        const longestStreakEl = document.getElementById('longestStreak');
        if (longestStreakEl) {
            longestStreakEl.textContent = streakData.longest;
            this.animateNumber(longestStreakEl, streakData.longest);
        }
        
        // Update streak calendar
        this.updateStreakCalendar();
    }

    updateStreakCalendar() {
        const calendarEl = document.getElementById('streakCalendar');
        if (!calendarEl) return;
        
        const streakDays = this.getStreakDays();
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
        
        let calendarHTML = '<div class="streak-days">';
        
        for (let d = new Date(thirtyDaysAgo); d <= today; d.setDate(d.getDate() + 1)) {
            const dateString = d.toDateString();
            const hasSession = streakDays.includes(dateString);
            const isToday = d.toDateString() === today.toDateString();
            
            calendarHTML += `
                <div class="streak-day ${hasSession ? 'active' : ''} ${isToday ? 'today' : ''}" 
                     title="${d.toLocaleDateString()}">
                    <div class="day-dot"></div>
                </div>
            `;
        }
        
        calendarHTML += '</div>';
        calendarEl.innerHTML = calendarHTML;
    }

    // Quick Actions Setup
    setupQuickActions() {
        this.quickActions = [
            {
                id: 'start-focus',
                name: 'Start Focus Session',
                icon: 'fas fa-play',
                shortcut: 'Space',
                action: () => this.handleQuickAction('start-focus')
            },
            {
                id: 'add-task',
                name: 'Add Quick Task',
                icon: 'fas fa-plus',
                shortcut: 'N',
                action: () => this.handleQuickAction('add-task')
            },
            {
                id: 'toggle-theme',
                name: 'Toggle Theme',
                icon: 'fas fa-moon',
                shortcut: 'T',
                action: () => this.handleQuickAction('toggle-theme')
            },
            {
                id: 'show-stats',
                name: 'Show Statistics',
                icon: 'fas fa-chart-bar',
                shortcut: 'S',
                action: () => this.handleQuickAction('show-stats')
            },
            {
                id: 'refresh-quote',
                name: 'New Quote',
                icon: 'fas fa-refresh',
                shortcut: 'Q',
                action: () => this.handleQuickAction('refresh-quote')
            }
        ];
        
        // Create quick action buttons (floating menu)
        this.createQuickActionMenu();
    }

    createQuickActionMenu() {
        // Create floating quick action button
        const quickActionFab = document.createElement('div');
        quickActionFab.className = 'quick-action-fab';
        quickActionFab.innerHTML = `
            <button class="fab quick-actions-btn" id="quickActionsBtn">
                <i class="fas fa-bolt"></i>
            </button>
            <div class="quick-actions-menu" id="quickActionsMenu">
                ${this.quickActions.map(action => `
                    <button class="quick-action-item" data-action="${action.id}" title="${action.name} (${action.shortcut})">
                        <i class="${action.icon}"></i>
                        <span>${action.name}</span>
                    </button>
                `).join('')}
            </div>
        `;
        
        document.body.appendChild(quickActionFab);
        
        // Setup event listeners
        const quickActionsBtn = document.getElementById('quickActionsBtn');
        const quickActionsMenu = document.getElementById('quickActionsMenu');
        
        quickActionsBtn.addEventListener('click', () => {
            quickActionsMenu.classList.toggle('visible');
        });
        
        // Setup action handlers
        document.querySelectorAll('.quick-action-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const actionId = e.currentTarget.dataset.action;
                this.handleQuickAction(actionId);
                quickActionsMenu.classList.remove('visible');
            });
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!quickActionFab.contains(e.target)) {
                quickActionsMenu.classList.remove('visible');
            }
        });
    }

    handleQuickAction(actionId) {
        const action = this.quickActions.find(a => a.id === actionId);
        if (!action) return;
        
        switch (actionId) {
            case 'start-focus':
                if (window.focusFlowApp?.modules?.timer) {
                    window.focusFlowApp.modules.timer.toggleTimer();
                }
                break;
                
            case 'add-task':
                if (window.focusFlowApp?.modules?.todo) {
                    window.focusFlowApp.modules.todo.showAddTaskForm();
                }
                break;
                
            case 'toggle-theme':
                if (window.focusFlowApp) {
                    window.focusFlowApp.toggleTheme();
                }
                break;
                
            case 'show-stats':
                this.showStatsModal();
                break;
                
            case 'refresh-quote':
                if (window.focusFlowApp?.modules?.quotes) {
                    window.focusFlowApp.modules.quotes.refreshDisplayedQuote();
                }
                break;
        }
        
        // Show feedback
        this.showActionFeedback(action.name);
    }

    showActionFeedback(actionName) {
        const feedback = document.createElement('div');
        feedback.className = 'action-feedback';
        feedback.textContent = actionName;
        feedback.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--primary);
            color: var(--text-white);
            padding: 0.5rem 1rem;
            border-radius: 8px;
            font-weight: 600;
            z-index: 2000;
            animation: actionFeedback 1s ease-out forwards;
        `;
        
        document.body.appendChild(feedback);
        
        setTimeout(() => feedback.remove(), 1000);
    }

    // Keyboard Shortcuts Help
    setupShortcutsHelp() {
        this.shortcuts = [
            { key: 'Space', action: 'Play/Pause Timer' },
            { key: 'R', action: 'Reset Timer' },
            { key: 'N', action: 'New Task' },
            { key: 'T', action: 'Toggle Theme' },
            { key: 'H', action: 'Show History' },
            { key: 'S', action: 'Show Statistics' },
            { key: 'Q', action: 'New Quote' },
            { key: 'Esc', action: 'Close Modals' }
        ];
        
        // Create shortcuts help overlay
        this.createShortcutsHelp();
    }

    createShortcutsHelp() {
        const shortcutsHelp = document.createElement('div');
        shortcutsHelp.className = 'shortcuts-help';
        shortcutsHelp.innerHTML = `
            <div class="shortcuts-content">
                <h3>Keyboard Shortcuts</h3>
                <div class="shortcuts-list">
                    ${this.shortcuts.map(shortcut => `
                        <div class="shortcut-item">
                            <kbd class="shortcut-key">${shortcut.key}</kbd>
                            <span class="shortcut-action">${shortcut.action}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="shortcuts-tip">
                    Press <kbd>?</kbd> to toggle this help
                </div>
            </div>
        `;
        
        document.body.appendChild(shortcutsHelp);
        
        // Toggle shortcuts help with '?' key
        document.addEventListener('keydown', (e) => {
            if (e.key === '?' && !e.target.matches('input, textarea')) {
                e.preventDefault();
                shortcutsHelp.classList.toggle('visible');
            }
        });
    }

    // Statistics Modal
    showStatsModal() {
        const stats = this.getDetailedStats();
        
        const modal = document.createElement('div');
        modal.className = 'modal stats-modal';
        modal.style.display = 'flex';
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-chart-bar"></i> Detailed Statistics</h3>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="stats-overview">
                        <div class="stat-card">
                            <h4>Today</h4>
                            <div class="stat-value">${stats.today.sessions}</div>
                            <div class="stat-label">Sessions</div>
                        </div>
                        <div class="stat-card">
                            <h4>This Week</h4>
                            <div class="stat-value">${stats.week.sessions}</div>
                            <div class="stat-label">Sessions</div>
                        </div>
                        <div class="stat-card">
                            <h4>Total</h4>
                            <div class="stat-value">${stats.total.sessions}</div>
                            <div class="stat-label">Sessions</div>
                        </div>
                        <div class="stat-card">
                            <h4>Streak</h4>
                            <div class="stat-value">${stats.streak.current}</div>
                            <div class="stat-label">Days</div>
                        </div>
                    </div>
                    
                    <div class="stats-charts">
                        <div class="chart-container">
                            <h4>Weekly Progress</h4>
                            <div class="weekly-chart" id="weeklyChart">
                                ${this.generateWeeklyChart(stats.week.daily)}
                            </div>
                        </div>
                        
                        <div class="chart-container">
                            <h4>Focus Time Distribution</h4>
                            <div class="time-chart" id="timeChart">
                                ${this.generateTimeChart(stats.timeDistribution)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Auto close after 30 seconds
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 30000);
    }

    generateWeeklyChart(dailyData) {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const maxSessions = Math.max(...Object.values(dailyData), 1);
        
        return `
            <div class="bar-chart">
                ${days.map(day => {
                    const sessions = dailyData[day] || 0;
                    const height = (sessions / maxSessions) * 100;
                    return `
                        <div class="bar-item">
                            <div class="bar" style="height: ${height}%"></div>
                            <div class="bar-value">${sessions}</div>
                            <div class="bar-label">${day}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    generateTimeChart(timeData) {
        const hours = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
        const maxTime = Math.max(...Object.values(timeData), 1);
        
        return `
            <div class="time-distribution">
                ${hours.map(hour => {
                    const time = timeData[hour] || 0;
                    const width = (time / maxTime) * 100;
                    return `
                        <div class="time-bar">
                            <span class="time-label">${hour}</span>
                            <div class="time-progress">
                                <div class="time-fill" style="width: ${width}%"></div>
                            </div>
                            <span class="time-value">${time}m</span>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    // Update Interval Management
    setupUpdateInterval() {
        this.updateInterval = setInterval(() => {
            this.updateWidgets();
        }, 5000); // Update every 5 seconds
    }

    updateWidgets() {
        this.activeWidgets.forEach(widget => {
            if (widget.update && widget.interval) {
                const now = Date.now();
                const lastUpdate = widget.lastUpdate || 0;
                
                if (now - lastUpdate >= widget.interval) {
                    try {
                        widget.update();
                        widget.lastUpdate = now;
                    } catch (error) {
                        console.error(`Error updating widget ${widget.id}:`, error);
                    }
                }
            }
        });
    }

    // Widget Customization
    setupWidgetCustomization() {
        // Allow users to show/hide widgets
        this.createWidgetToggle();
    }

    createWidgetToggle() {
        // Add widget toggle to settings
        const settingsModal = document.getElementById('settingsModal');
        if (settingsModal) {
            const widgetSection = document.createElement('div');
            widgetSection.className = 'settings-section';
            widgetSection.innerHTML = `
                <h4>Widgets</h4>
                ${Object.entries(this.widgetTypes).map(([type, name]) => `
                    <label class="switch">
                        <input type="checkbox" id="widget-${type}" checked>
                        <span class="slider"></span>
                        ${name}
                    </label>
                `).join('')}
            `;
            
            const modalBody = settingsModal.querySelector('.modal-body');
            if (modalBody) {
                modalBody.appendChild(widgetSection);
            }
        }
    }

    // Utility Methods
    getTodayStats() {
        // Get stats from other managers
        const timerStats = window.focusFlowApp?.modules?.timer?.getTodaysStats() || { totalSessions: 0, totalTime: 0 };
        const todoStats = window.focusFlowApp?.modules?.todo?.getCompletedTasksToday() || 0;
        
        return {
            sessions: timerStats.totalSessions,
            focusTime: timerStats.totalTime,
            completedTasks: todoStats
        };
    }

    getDetailedStats() {
        // Comprehensive stats for the modal
        return {
            today: this.getTodayStats(),
            week: this.getWeekStats(),
            total: this.getTotalStats(),
            streak: this.getStreakData(),
            timeDistribution: this.getTimeDistribution()
        };
    }

    getWeekStats() {
        // Implementation would get weekly data
        return {
            sessions: 12,
            focusTime: 300,
            daily: {
                'Mon': 2, 'Tue': 3, 'Wed': 1, 'Thu': 4, 'Fri': 2, 'Sat': 0, 'Sun': 0
            }
        };
    }

    getTotalStats() {
        return {
            sessions: 45,
            focusTime: 1125,
            tasks: 89
        };
    }

    getStreakData() {
        return {
            current: 5,
            longest: 12
        };
    }

    getTimeDistribution() {
        return {
            '6AM': 15, '9AM': 45, '12PM': 30, '3PM': 60, '6PM': 25, '9PM': 10
        };
    }

    getCurrentStreak() {
        return 5; // Implementation would calculate actual streak
    }

    getStreakDays() {
        // Return array of dates with completed sessions
        const days = [];
        const today = new Date();
        for (let i = 0; i < 5; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            days.push(date.toDateString());
        }
        return days;
    }

    getAppSettings() {
        return window.focusFlowApp?.getSettings() || { dailySessionGoal: 5, dailyTaskGoal: 5 };
    }

    isCurrentTimerDuration(minutes) {
        const timer = window.focusFlowApp?.modules?.timer;
        if (!timer) return false;
        
        const currentSession = timer.getCurrentSession();
        return currentSession.totalTime === minutes * 60;
    }

    getTimeOfDay(date) {
        const hour = date.getHours();
        if (hour < 6) return 'night';
        if (hour < 12) return 'morning';
        if (hour < 18) return 'afternoon';
        if (hour < 22) return 'evening';
        return 'night';
    }

    animateNumber(element, targetNumber) {
        const currentNumber = parseInt(element.textContent) || 0;
        if (currentNumber === targetNumber) return;
        
        const increment = targetNumber > currentNumber ? 1 : -1;
        const duration = Math.min(Math.abs(targetNumber - currentNumber) * 50, 1000);
        const steps = Math.abs(targetNumber - currentNumber);
        const stepDuration = duration / steps;
        
        let current = currentNumber;
        const timer = setInterval(() => {
            current += increment;
            element.textContent = current;
            
            if (current === targetNumber) {
                clearInterval(timer);
                element.classList.add('pulse');
                setTimeout(() => element.classList.remove('pulse'), 600);
            }
        }, stepDuration);
    }

    // Public API
    getActiveWidgets() {
        return this.activeWidgets.map(w => ({ id: w.id, type: w.type }));
    }

    toggleWidget(widgetId, visible) {
        const widget = this.activeWidgets.find(w => w.id === widgetId);
        if (widget && widget.element) {
            widget.element.style.display = visible ? 'block' : 'none';
        }
    }

    refreshAllWidgets() {
        this.activeWidgets.forEach(widget => {
            if (widget.update) {
                try {
                    widget.update();
                } catch (error) {
                    console.error(`Error refreshing widget ${widget.id}:`, error);
                }
            }
        });
    }

    // Cleanup
    destroy() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
        console.log('Widgets Manager destroyed');
    }
}

// Add CSS for widgets and animations
if (!document.querySelector('#widgets-styles')) {
    const style = document.createElement('style');
    style.id = 'widgets-styles';
    style.textContent = `
        /* Quick Actions Menu */
        .quick-action-fab {
            position: fixed;
            bottom: 8rem;
            right: 2rem;
            z-index: 150;
        }
        
        .quick-actions-menu {
            position: absolute;
            bottom: 100%;
            right: 0;
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--border-radius);
            box-shadow: var(--shadow-lg);
            padding: var(--spacing-sm);
            opacity: 0;
            visibility: hidden;
            transform: translateY(10px);
            transition: var(--transition);
            min-width: 200px;
        }
        
        .quick-actions-menu.visible {
            opacity: 1;
            visibility: visible;
            transform: translateY(0);
        }
        
        .quick-action-item {
            display: flex;
            align-items: center;
            gap: var(--spacing-sm);
            width: 100%;
            padding: var(--spacing-sm);
            background: none;
            border: none;
            border-radius: var(--border-radius-sm);
            cursor: pointer;
            transition: var(--transition);
            text-align: left;
            color: var(--text-primary);
        }
        
        .quick-action-item:hover {
            background: var(--bg-secondary);
        }
        
        /* Shortcuts Help */
        .shortcuts-help {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--border-radius-lg);
            box-shadow: var(--shadow-xl);
            padding: var(--spacing-xl);
            z-index: 1500;
            opacity: 0;
            visibility: hidden;
            transition: var(--transition);
            max-width: 400px;
            width: 90%;
        }
        
        .shortcuts-help.visible {
            opacity: 1;
            visibility: visible;
        }
        
        .shortcuts-list {
            display: grid;
            gap: var(--spacing-sm);
            margin: var(--spacing-md) 0;
        }
        
        .shortcut-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .shortcut-key {
            background: var(--bg-secondary);
            padding: 2px 8px;
            border-radius: 4px;
            font-family: monospace;
            font-size: 0.9rem;
            border: 1px solid var(--border-color);
        }
        
        /* Stats Widget */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: var(--spacing-sm);
        }
        
        .stat-item {
            text-align: center;
            padding: var(--spacing-sm);
            background: var(--bg-secondary);
            border-radius: var(--border-radius-sm);
        }
        
        .stat-number {
            display: block;
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--primary);
        }
        
        .stat-label {
            font-size: 0.8rem;
            color: var(--text-secondary);
        }
        
        /* Clock Widget */
        .clock-display {
            text-align: center;
            margin: var(--spacing-md) 0;
        }
        
        .time {
            font-size: 2rem;
            font-weight: 700;
            color: var(--text-primary);
        }
        
        .date {
            color: var(--text-secondary);
            margin-top: var(--spacing-xs);
        }
        
        .timezone {
            font-size: 0.8rem;
            color: var(--text-muted);
            text-align: center;
        }
        
        /* Streaks Widget */
        .streaks-display {
            display: flex;
            justify-content: space-around;
            margin: var(--spacing-md) 0;
        }
        
        .streak-item {
            text-align: center;
        }
        
        .streak-number {
            display: block;
            font-size: 1.8rem;
            font-weight: 700;
            color: var(--warning);
        }
        
        .streak-label {
            font-size: 0.8rem;
            color: var(--text-secondary);
        }
        
        .streak-days {
            display: grid;
            grid-template-columns: repeat(10, 1fr);
            gap: 2px;
            margin-top: var(--spacing-sm);
        }
        
        .streak-day {
            aspect-ratio: 1;
            border-radius: 2px;
            background: var(--bg-secondary);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .streak-day.active {
            background: var(--warning);
        }
        
        .streak-day.today {
            border: 2px solid var(--primary);
        }
        
        .day-dot {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: var(--text-muted);
        }
        
        .streak-day.active .day-dot {
            background: var(--text-white);
        }
        
        /* Action Feedback Animation */
        @keyframes actionFeedback {
            0% {
                opacity: 0;
                transform: translate(-50%, -50%) scale(1);
            }
            80% {
                opacity: 1;
                transform: translate(-50%, -50%) scale(1);
            }
            100% {
                opacity: 0;
                transform: translate(-50%, -50%) scale(0.8);
            }
        }
        
        /* Progress completion effects */
        .progress-bar.completed .progress-fill {
            background: linear-gradient(90deg, var(--success), #059669);
            animation: pulse 2s infinite;
        }
        
        /* Quick timer active state */
        .quick-btn.active {
            background: linear-gradient(135deg, var(--warning), #d97706);
            transform: scale(1.02);
        }
        
        /* Stats modal */
        .stats-modal .modal-content {
            max-width: 800px;
            width: 95%;
        }
        
        .stats-overview {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: var(--spacing-md);
            margin-bottom: var(--spacing-xl);
        }
        
        .stat-card {
            background: var(--bg-secondary);
            padding: var(--spacing-lg);
            border-radius: var(--border-radius);
            text-align: center;
        }
        
        .stat-card h4 {
            color: var(--text-secondary);
            margin-bottom: var(--spacing-sm);
            font-size: 0.9rem;
        }
        
        .stat-card .stat-value {
            font-size: 2rem;
            font-weight: 700;
            color: var(--primary);
            margin-bottom: var(--spacing-xs);
        }
        
        .stat-card .stat-label {
            font-size: 0.8rem;
            color: var(--text-muted);
        }
        
        .stats-charts {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: var(--spacing-xl);
        }
        
        .chart-container h4 {
            margin-bottom: var(--spacing-md);
            color: var(--text-primary);
        }
        
        /* Bar chart */
        .bar-chart {
            display: flex;
            align-items: end;
            gap: var(--spacing-sm);
            height: 120px;
            padding: var(--spacing-sm);
            background: var(--bg-secondary);
            border-radius: var(--border-radius-sm);
        }
        
        .bar-item {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: var(--spacing-xs);
        }
        
        .bar {
            width: 100%;
            background: linear-gradient(to top, var(--primary), var(--secondary));
            border-radius: 2px 2px 0 0;
            min-height: 2px;
            transition: var(--transition);
        }
        
        .bar-value {
            font-size: 0.8rem;
            font-weight: 600;
            color: var(--text-primary);
        }
        
        .bar-label {
            font-size: 0.7rem;
            color: var(--text-secondary);
        }
        
        /* Time distribution chart */
        .time-distribution {
            display: flex;
            flex-direction: column;
            gap: var(--spacing-sm);
            padding: var(--spacing-sm);
            background: var(--bg-secondary);
            border-radius: var(--border-radius-sm);
        }
        
        .time-bar {
            display: flex;
            align-items: center;
            gap: var(--spacing-sm);
        }
        
        .time-label {
            min-width: 40px;
            font-size: 0.8rem;
            color: var(--text-secondary);
        }
        
        .time-progress {
            flex: 1;
            height: 8px;
            background: var(--bg-primary);
            border-radius: 4px;
            overflow: hidden;
        }
        
        .time-fill {
            height: 100%;
            background: linear-gradient(90deg, var(--accent), #f59e0b);
            border-radius: 4px;
            transition: width 0.3s ease;
        }
        
        .time-value {
            min-width: 30px;
            font-size: 0.8rem;
            color: var(--text-primary);
            text-align: right;
        }
        
        /* Responsive design */
        @media (max-width: 768px) {
            .quick-action-fab {
                bottom: 6rem;
                right: 1rem;
            }
            
            .stats-overview {
                grid-template-columns: repeat(2, 1fr);
            }
            
            .stats-charts {
                grid-template-columns: 1fr;
            }
            
            .shortcuts-help {
                width: 95%;
                padding: var(--spacing-lg);
            }
            
            .stats-grid {
                grid-template-columns: repeat(2, 1fr);
            }
            
            .streaks-display {
                flex-direction: column;
                gap: var(--spacing-sm);
            }
            
            .streak-days {
                grid-template-columns: repeat(15, 1fr);
            }
        }
        
        @media (max-width: 480px) {
            .stats-overview {
                grid-template-columns: 1fr;
            }
            
            .time-bar {
                flex-direction: column;
                align-items: flex-start;
                gap: var(--spacing-xs);
            }
            
            .time-progress {
                width: 100%;
            }
        }
    `;
    document.head.appendChild(style);
}


class WidgetManager {
    constructor() {
        this.widgets = [];
        this.activeWidgets = [];
        this.updateInterval = null;
        this.shortcuts = [];
        
        // Widget types available
        this.widgetTypes = {
            quickTimer: 'Quick Timer',
            dailyGoals: 'Daily Goals', 
            quotes: 'Daily Quote',
            stats: 'Session Stats',
            weather: 'Weather',
            clock: 'Clock',
            streaks: 'Streaks'
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.createWidget = this.createWidget.bind(this);
        this.updateWidgets = this.updateWidgets.bind(this);
        this.handleQuickAction = this.handleQuickAction.bind(this);
    }

    async init() {
        console.log('🔧 Initializing Widgets Manager...');
        
        // Setup default widgets
        this.setupDefaultWidgets();
        
        // Setup quick actions
        this.setupQuickActions();
        
        // Setup keyboard shortcuts display
        this.setupShortcutsHelp();
        
        // Setup update interval for dynamic widgets
        this.setupUpdateInterval();
        
        // Setup widget customization
        this.setupWidgetCustomization();
        
        console.log('✅ Widgets Manager initialized');
    }

    setupDefaultWidgets() {
        // Quick Timer Widget (already in HTML)
        this.registerWidget({
            id: 'quick-timer',
            type: 'quickTimer',
            element: document.querySelector('.quick-timer'),
            update: this.updateQuickTimer.bind(this),
            interval: null // No auto-update needed
        });
        
        // Daily Goals Widget (already in HTML)
        this.registerWidget({
            id: 'daily-goals',
            type: 'dailyGoals', 
            element: document.querySelector('.daily-goals'),
            update: this.updateDailyGoals.bind(this),
            interval: 30000 // Update every 30 seconds
        });
        
        // Quote Widget (already in HTML)
        this.registerWidget({
            id: 'quote-widget',
            type: 'quotes',
            element: document.querySelector('.quote-widget'),
            update: this.updateQuoteWidget.bind(this),
            interval: null // Manual refresh only
        });
        
        // Create additional dynamic widgets
        this.createStatsWidget();
        this.createClockWidget();
        this.createStreaksWidget();
    }

    registerWidget(widget) {
        this.widgets.push(widget);
        if (widget.element) {
            this.activeWidgets.push(widget);
        }
    }

    createStatsWidget() {
        const statsWidget = this.createWidget('stats', 'Session Stats', `
            <div class="widget stats-widget" id="stats-widget">
                <h3><i class="fas fa-chart-line"></i> Today's Stats</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <span class="stat-number" id="todaySessions">0</span>
                        <span class="stat-label">Sessions</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number" id="todayFocusTime">0m</span>
                        <span class="stat-label">Focus Time</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number" id="todayTasks">0</span>
                        <span class="stat-label">Tasks Done</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number" id="todayStreak">0</span>
                        <span class="stat-label">Day Streak</span>
                    </div>
                </div>
            </div>
        `);
        
        // Add to dashboard if space available
        const dashboard = document.querySelector('.dashboard-grid');
        if (dashboard && this.activeWidgets.length < 4) {
            dashboard.appendChild(statsWidget);
            
            this.registerWidget({
                id: 'stats-widget',
                type: 'stats',
                element: statsWidget,
                update: this.updateStatsWidget.bind(this),
                interval: 60000 // Update every minute
            });
        }
    }

    createClockWidget() {
        const clockWidget = this.createWidget('clock', 'Clock', `
            <div class="widget clock-widget" id="clock-widget">
                <h3><i class="fas fa-clock"></i> Current Time</h3>
                <div class="clock-display">
                    <div class="time" id="currentTime">00:00:00</div>
                    <div class="date" id="currentDate">Today</div>
                </div>
                <div class="timezone" id="timezone">UTC</div>
            </div>
        `);
        
        this.registerWidget({
            id: 'clock-widget',
            type: 'clock',
            element: clockWidget,
            update: this.updateClockWidget.bind(this),
            interval: 1000 // Update every second
        });
    }

    createStreaksWidget() {
        const streaksWidget = this.createWidget('streaks', 'Streaks', `
            <div class="widget streaks-widget" id="streaks-widget">
                <h3><i class="fas fa-fire"></i> Streaks</h3>
                <div class="streaks-display">
                    <div class="streak-item">
                        <span class="streak-number" id="currentStreak">0</span>
                        <span class="streak-label">Current</span>
                    </div>
                    <div class="streak-item">
                        <span class="streak-number" id="longestStreak">0</span>
                        <span class="streak-label">Longest</span>
                    </div>
                </div>
                <div class="streak-calendar" id="streakCalendar">
                    <!-- Mini calendar showing streak days -->
                </div>
            </div>
        `);
        
        this.registerWidget({
            id: 'streaks-widget',
            type: 'streaks',
            element: streaksWidget,
            update: this.updateStreaksWidget.bind(this),
            interval: 300000 // Update every 5 minutes
        });
    }

    createWidget(type, title, content) {
        const widget = document.createElement('div');
        widget.innerHTML = content;
        return widget.firstElementChild;
    }

    updateQuoteWidget() {
        // Handled by QuotesManager, but we can add enhancements
        const quoteWidget = document.querySelector('.quote-widget');
        if (quoteWidget) {
            const now = new Date();
            const hour = now.getHours();
            const timeOfDay = this.getTimeOfDay(now);
            const quote = this.quotesManager.getQuote(hour, timeOfDay);
            if (quote) {
                quoteWidget.querySelector('.quote-text').textContent = quote.text;
                quoteWidget.querySelector('.quote-author').textContent = quote.author;
            }
        }
    }

    updateStatsWidget() {
        const statsWidget = document.querySelector('.stats-widget');
        if (statsWidget) {
            const stats = this.quotesManager.getQuoteStats();
            if (stats) {
                statsWidget.querySelector('#totalSessions').textContent = stats.total;
                statsWidget.querySelector('#totalFocusTime').textContent = stats.focusTime;
                statsWidget.querySelector('#completedTasks').textContent = stats.completed;
            }
        }
    }

    updateClockWidget() {
        const clockWidget = document.querySelector('.clock-widget');
        if (clockWidget) {
            const now = new Date();
            clockWidget.querySelector('#currentTime').textContent = now.toLocaleTimeString();
            clockWidget.querySelector('#currentDate').textContent = now.toLocaleDateString();
        }
    
    }
}
   