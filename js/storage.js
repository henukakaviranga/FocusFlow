/**
 * FocusFlow - Storage Manager
 * Handles data persistence, backup, and sync
 */

class StorageManager {
    constructor() {
        this.storageKey = 'focusflow-data';
        this.isAvailable = this.checkStorageAvailability();
        this.data = {};
        this.eventListeners = {
            dataChange: [],
            error: []
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.get = this.get.bind(this);
        this.set = this.set.bind(this);
        this.remove = this.remove.bind(this);
        this.clear = this.clear.bind(this);
        this.backup = this.backup.bind(this);
        this.restore = this.restore.bind(this);
    }

    async init() {
        console.log('💾 Initializing Storage Manager...');
        
        if (!this.isAvailable) {
            console.warn('LocalStorage not available, using memory storage');
        }
        
        // Load existing data
        await this.loadData();
        
        // Setup storage event listener for cross-tab sync
        this.setupStorageListener();
        
        // Setup periodic backup
        this.setupAutoBackup();
        
        console.log('✅ Storage Manager initialized');
    }

    checkStorageAvailability() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            console.warn('LocalStorage not available:', error);
            return false;
        }
    }

    async loadData() {
        try {
            if (this.isAvailable) {
                const stored = localStorage.getItem(this.storageKey);
                if (stored) {
                    this.data = JSON.parse(stored);
                }
            }
            
            // Ensure default structure
            this.data = {
                settings: {},
                tasks: [],
                sessions: [],
                quotes: {},
                stats: {},
                ...this.data
            };
            
        } catch (error) {
            console.error('Failed to load data:', error);
            this.data = this.getDefaultData();
            this.emit('error', { type: 'load', error });
        }
    }

    getDefaultData() {
        return {
            settings: {
                theme: 'light',
                soundNotifications: true,
                browserNotifications: false,
                dailySessionGoal: 5,
                dailyTaskGoal: 5
            },
            tasks: [],
            sessions: [],
            quotes: {
                lastUpdated: null,
                favorites: []
            },
            stats: {
                totalSessions: 0,
                totalFocusTime: 0,
                totalTasks: 0,
                streaks: {
                    current: 0,
                    longest: 0,
                    lastSessionDate: null
                }
            }
        };
    }

    // Core Storage Methods
    get(key, defaultValue = null) {
        try {
            const keys = key.split('.');
            let value = this.data;
            
            for (const k of keys) {
                if (value && typeof value === 'object' && k in value) {
                    value = value[k];
                } else {
                    return defaultValue;
                }
            }
            
            return value;
        } catch (error) {
            console.error('Error getting data:', error);
            return defaultValue;
        }
    }

    set(key, value) {
        try {
            const keys = key.split('.');
            const lastKey = keys.pop();
            let target = this.data;
            
            // Navigate to the parent object
            for (const k of keys) {
                if (!(k in target) || typeof target[k] !== 'object') {
                    target[k] = {};
                }
                target = target[k];
            }
            
            // Set the value
            target[lastKey] = value;
            
            // Save to storage
            this.saveData();
            
            // Emit change event
            this.emit('dataChange', { key, value, action: 'set' });
            
            return true;
        } catch (error) {
            console.error('Error setting data:', error);
            this.emit('error', { type: 'set', error, key, value });
            return false;
        }
    }

    remove(key) {
        try {
            const keys = key.split('.');
            const lastKey = keys.pop();
            let target = this.data;
            
            // Navigate to the parent object
            for (const k of keys) {
                if (!(k in target) || typeof target[k] !== 'object') {
                    return false; // Path doesn't exist
                }
                target = target[k];
            }
            
            // Remove the key
            if (lastKey in target) {
                delete target[lastKey];
                this.saveData();
                this.emit('dataChange', { key, action: 'remove' });
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error removing data:', error);
            this.emit('error', { type: 'remove', error, key });
            return false;
        }
    }

    clear() {
        try {
            this.data = this.getDefaultData();
            this.saveData();
            this.emit('dataChange', { action: 'clear' });
            return true;
        } catch (error) {
            console.error('Error clearing data:', error);
            this.emit('error', { type: 'clear', error });
            return false;
        }
    }

    saveData() {
        try {
            if (this.isAvailable) {
                localStorage.setItem(this.storageKey, JSON.stringify(this.data));
            }
            return true;
        } catch (error) {
            console.error('Failed to save data:', error);
            this.emit('error', { type: 'save', error });
            return false;
        }
    }

    // Advanced Methods
    append(key, value) {
        const existing = this.get(key, []);
        if (Array.isArray(existing)) {
            existing.push(value);
            return this.set(key, existing);
        }
        return false;
    }

    prepend(key, value) {
        const existing = this.get(key, []);
        if (Array.isArray(existing)) {
            existing.unshift(value);
            return this.set(key, existing);
        }
        return false;
    }

    increment(key, amount = 1) {
        const existing = this.get(key, 0);
        if (typeof existing === 'number') {
            return this.set(key, existing + amount);
        }
        return false;
    }

    toggle(key) {
        const existing = this.get(key, false);
        if (typeof existing === 'boolean') {
            return this.set(key, !existing);
        }
        return false;
    }

    // Batch Operations
    setBatch(updates) {
        try {
            const results = {};
            Object.entries(updates).forEach(([key, value]) => {
                results[key] = this.set(key, value);
            });
            return results;
        } catch (error) {
            console.error('Error in batch set:', error);
            return {};
        }
    }

    getBatch(keys) {
        try {
            const results = {};
            keys.forEach(key => {
                results[key] = this.get(key);
            });
            return results;
        } catch (error) {
            console.error('Error in batch get:', error);
            return {};
        }
    }

    // Backup and Restore
    backup() {
        try {
            const backupData = {
                data: this.data,
                timestamp: new Date().toISOString(),
                version: '1.0',
                app: 'FocusFlow'
            };
            
            const dataStr = JSON.stringify(backupData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `focusflow-backup-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            
            console.log('Backup created successfully');
            return true;
        } catch (error) {
            console.error('Failed to create backup:', error);
            this.emit('error', { type: 'backup', error });
            return false;
        }
    }

    restore(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const backupData = JSON.parse(e.target.result);
                    
                    if (backupData.app !== 'FocusFlow') {
                        throw new Error('Invalid backup file - not a FocusFlow backup');
                    }
                    
                    if (backupData.data) {
                        this.data = backupData.data;
                        this.saveData();
                        this.emit('dataChange', { action: 'restore' });
                        console.log('Data restored successfully');
                        resolve(true);
                    } else {
                        throw new Error('Invalid backup format');
                    }
                } catch (error) {
                    console.error('Failed to restore backup:', error);
                    this.emit('error', { type: 'restore', error });
                    reject(error);
                }
            };
            
            reader.onerror = () => {
                const error = new Error('Failed to read backup file');
                console.error(error);
                this.emit('error', { type: 'restore', error });
                reject(error);
            };
            
            reader.readAsText(file);
        });
    }

    // Statistics and Analytics
    getStorageInfo() {
        try {
            if (!this.isAvailable) {
                return { available: false };
            }
            
            const dataSize = new Blob([JSON.stringify(this.data)]).size;
            const totalUsed = new Blob([localStorage.getItem(this.storageKey) || '']).size;
            
            return {
                available: true,
                dataSize,
                totalUsed,
                keysCount: Object.keys(this.data).length,
                lastModified: this.get('_metadata.lastModified'),
                version: this.get('_metadata.version', '1.0')
            };
        } catch (error) {
            console.error('Error getting storage info:', error);
            return { available: false, error };
        }
    }

    cleanupOldData(daysToKeep = 30) {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
            
            // Clean old sessions
            const sessions = this.get('sessions', []);
            const filteredSessions = sessions.filter(session => {
                return new Date(session.timestamp) > cutoffDate;
            });
            
            if (filteredSessions.length !== sessions.length) {
                this.set('sessions', filteredSessions);
                console.log(`Cleaned up ${sessions.length - filteredSessions.length} old sessions`);
            }
            
            // Clean old stats entries (if any)
            const stats = this.get('stats', {});
            if (stats.daily) {
                const filteredDaily = {};
                Object.entries(stats.daily).forEach(([date, data]) => {
                    if (new Date(date) > cutoffDate) {
                        filteredDaily[date] = data;
                    }
                });
                
                this.set('stats.daily', filteredDaily);
            }
            
            return true;
        } catch (error) {
            console.error('Error cleaning up old data:', error);
            return false;
        }
    }

    // Cross-tab Synchronization
    setupStorageListener() {
        if (!this.isAvailable) return;
        
        window.addEventListener('storage', (e) => {
            if (e.key === this.storageKey && e.newValue) {
                try {
                    this.data = JSON.parse(e.newValue);
                    this.emit('dataChange', { action: 'sync', external: true });
                    console.log('Data synchronized from another tab');
                } catch (error) {
                    console.error('Error syncing data from storage event:', error);
                }
            }
        });
    }

    // Auto-backup
    setupAutoBackup() {
        const lastBackup = this.get('_metadata.lastBackup');
        const backupInterval = 7 * 24 * 60 * 60 * 1000; // 7 days
        
        if (!lastBackup || (Date.now() - new Date(lastBackup).getTime()) > backupInterval) {
            // Don't auto-backup immediately, just schedule for next time
            this.set('_metadata.nextBackupDue', true);
        }
    }

    performAutoBackup() {
        if (this.get('_metadata.nextBackupDue')) {
            this.backup();
            this.set('_metadata.lastBackup', new Date().toISOString());
            this.set('_metadata.nextBackupDue', false);
        }
    }

    // Migration and Versioning
    migrate() {
        const currentVersion = this.get('_metadata.version', '1.0');
        
        // Future migrations can be added here
        switch (currentVersion) {
            case '1.0':
                // Already current version
                break;
            default:
                console.log('Unknown version, using current structure');
        }
        
        this.set('_metadata.version', '1.0');
        this.set('_metadata.lastModified', new Date().toISOString());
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
    getAllData() {
        return JSON.parse(JSON.stringify(this.data));
    }

    importData(data) {
        try {
            this.data = { ...this.getDefaultData(), ...data };
            this.saveData();
            this.emit('dataChange', { action: 'import' });
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    exportData() {
        return this.getAllData();
    }

    // Utility Methods
    size() {
        try {
            return new Blob([JSON.stringify(this.data)]).size;
        } catch (error) {
            return 0;
        }
    }

    isEmpty() {
        return Object.keys(this.data).length === 0;
    }

    hasKey(key) {
        return this.get(key) !== null;
    }

    // Cleanup
    destroy() {
        this.eventListeners = {};
        console.log('Storage Manager destroyed');
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StorageManager;
} 
