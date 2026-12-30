/**
 * FocusFlow - Todo Manager
 * Handles task management with priorities, categories, and deadlines
 */

class TodoManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.taskIdCounter = 1;
        this.isAddingTask = false;
        
        // Event listeners
        this.eventListeners = {
            taskAdd: [],
            taskComplete: [],
            taskDelete: [],
            taskUpdate: [],
            filterChange: []
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.addTask = this.addTask.bind(this);
        this.toggleTask = this.toggleTask.bind(this);
        this.deleteTask = this.deleteTask.bind(this);
        this.editTask = this.editTask.bind(this);
        this.filterTasks = this.filterTasks.bind(this);
        this.renderTasks = this.renderTasks.bind(this);
    }

    init() {
        console.log('📝 Initializing Todo Manager...');
        
        // Load tasks from storage
        this.loadTasks();
        
        // Setup UI elements
        this.setupUI();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Initial render
        this.renderTasks();
        
        console.log('✅ Todo Manager initialized');
    }

    setupUI() {
        this.elements = {
            // Task input section
            addTaskBtn: document.getElementById('addTaskBtn'),
            taskInputSection: document.getElementById('taskInputSection'),
            taskInput: document.getElementById('taskInput'),
            taskCategory: document.getElementById('taskCategory'),
            taskPriority: document.getElementById('taskPriority'),
            taskDeadline: document.getElementById('taskDeadline'),
            saveTaskBtn: document.getElementById('saveTaskBtn'),
            cancelTaskBtn: document.getElementById('cancelTaskBtn'),
            
            // Task list and filters
            taskList: document.getElementById('taskList'),
            filterBtns: document.querySelectorAll('.filter-btn')
        };
    }

    setupEventListeners() {
        // Add task button
        if (this.elements.addTaskBtn) {
            this.elements.addTaskBtn.addEventListener('click', () => this.showAddTaskForm());
        }
        
        // Task input form
        if (this.elements.saveTaskBtn) {
            this.elements.saveTaskBtn.addEventListener('click', () => this.saveTask());
        }
        
        if (this.elements.cancelTaskBtn) {
            this.elements.cancelTaskBtn.addEventListener('click', () => this.hideAddTaskForm());
        }
        
        if (this.elements.taskInput) {
            this.elements.taskInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.saveTask();
                }
            });
        }
        
        // Filter buttons
        this.elements.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filter = e.target.dataset.filter;
                this.setFilter(filter);
            });
        });
        
        // Auto-save on input changes
        if (this.elements.taskCategory) {
            this.elements.taskCategory.addEventListener('change', () => this.saveTasks());
        }
        
        if (this.elements.taskPriority) {
            this.elements.taskPriority.addEventListener('change', () => this.saveTasks());
        }
    }

    // Task Management
    addTask(taskData) {
        const task = {
            id: this.taskIdCounter++,
            text: taskData.text.trim(),
            category: taskData.category || 'general',
            priority: taskData.priority || 'medium',
            deadline: taskData.deadline || null,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };
        
        if (!task.text) {
            this.showError('Task text cannot be empty');
            return null;
        }
        
        this.tasks.unshift(task); // Add to beginning
        this.saveTasks();
        this.renderTasks();
        
        // Emit event
        this.emit('taskAdd', task);
        
        console.log('Added task:', task);
        return task;
    }

    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().toISOString() : null;
        
        this.saveTasks();
        this.renderTasks();
        
        // Emit event
        if (task.completed) {
            this.emit('taskComplete', task);
        }
        
        console.log(`Toggled task ${taskId}:`, task.completed ? 'completed' : 'pending');
        return task;
    }

    deleteTask(taskId) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;
        
        const task = this.tasks[taskIndex];
        this.tasks.splice(taskIndex, 1);
        
        this.saveTasks();
        this.renderTasks();
        
        // Emit event
        this.emit('taskDelete', task);
        
        console.log('Deleted task:', task);
        return task;
    }

    editTask(taskId, updates) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        // Update task properties
        Object.assign(task, updates);
        task.updatedAt = new Date().toISOString();
        
        this.saveTasks();
        this.renderTasks();
        
        // Emit event
        this.emit('taskUpdate', task);
        
        console.log('Updated task:', task);
        return task;
    }

    // UI Management
    showAddTaskForm() {
        if (this.isAddingTask) return;
        
        this.isAddingTask = true;
        
        if (this.elements.taskInputSection) {
            this.elements.taskInputSection.style.display = 'block';
            this.elements.taskInputSection.classList.add('slide-in-up');
        }
        
        if (this.elements.taskInput) {
            this.elements.taskInput.focus();
        }
        
        // Change add button text
        if (this.elements.addTaskBtn) {
            this.elements.addTaskBtn.innerHTML = '<i class="fas fa-times"></i> Cancel';
            this.elements.addTaskBtn.onclick = () => this.hideAddTaskForm();
        }
    }

    hideAddTaskForm() {
        this.isAddingTask = false;
        
        if (this.elements.taskInputSection) {
            this.elements.taskInputSection.style.display = 'none';
            this.elements.taskInputSection.classList.remove('slide-in-up');
        }
        
        // Reset form
        this.resetTaskForm();
        
        // Reset add button
        if (this.elements.addTaskBtn) {
            this.elements.addTaskBtn.innerHTML = '<i class="fas fa-plus"></i> Add Task';
            this.elements.addTaskBtn.onclick = () => this.showAddTaskForm();
        }
    }

    resetTaskForm() {
        if (this.elements.taskInput) this.elements.taskInput.value = '';
        if (this.elements.taskCategory) this.elements.taskCategory.value = 'general';
        if (this.elements.taskPriority) this.elements.taskPriority.value = 'medium';
        if (this.elements.taskDeadline) this.elements.taskDeadline.value = '';
    }

    saveTask() {
        const taskData = {
            text: this.elements.taskInput?.value || '',
            category: this.elements.taskCategory?.value || 'general',
            priority: this.elements.taskPriority?.value || 'medium',
            deadline: this.elements.taskDeadline?.value || null
        };
        
        const task = this.addTask(taskData);
        
        if (task) {
            this.hideAddTaskForm();
            this.showSuccess('Task added successfully! 🎉');
        }
    }

    // Filtering and Display
    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update filter button states
        this.elements.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.renderTasks();
        
        // Emit event
        this.emit('filterChange', filter);
        
        console.log('Filter changed to:', filter);
    }

    filterTasks() {
        let filteredTasks = [...this.tasks];
        
        switch (this.currentFilter) {
            case 'pending':
                filteredTasks = filteredTasks.filter(task => !task.completed);
                break;
            case 'completed':
                filteredTasks = filteredTasks.filter(task => task.completed);
                break;
            case 'today':
                const today = new Date().toDateString();
                filteredTasks = filteredTasks.filter(task => {
                    if (!task.deadline) return false;
                    const taskDate = new Date(task.deadline).toDateString();
                    return taskDate === today;
                });
                break;
            case 'all':
            default:
                // Show all tasks
                break;
        }
        
        // Sort by priority and creation date
        filteredTasks.sort((a, b) => {
            // First by completion status
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1;
            }
            
            // Then by priority
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
            if (priorityDiff !== 0) return priorityDiff;
            
            // Finally by creation date (newest first)
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
        
        return filteredTasks;
    }

    renderTasks() {
        if (!this.elements.taskList) return;
        
        const filteredTasks = this.filterTasks();
        
        if (filteredTasks.length === 0) {
            this.renderEmptyState();
            return;
        }
        
        this.elements.taskList.innerHTML = filteredTasks
            .map(task => this.renderTaskItem(task))
            .join('');
        
        // Add event listeners to task items
        this.attachTaskEventListeners();
    }

    renderTaskItem(task) {
        const isOverdue = this.isTaskOverdue(task);
        const isToday = this.isTaskToday(task);
        
        return `
            <div class="task-item ${task.completed ? 'completed' : ''} ${task.priority}-priority" data-task-id="${task.id}">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                
                <div class="task-content">
                    <div class="task-text">${this.escapeHtml(task.text)}</div>
                    <div class="task-meta">
                        <span class="task-category ${task.category}">${task.category}</span>
                        ${task.deadline ? `
                            <span class="task-deadline ${isOverdue ? 'overdue' : isToday ? 'today' : ''}">
                                <i class="fas fa-calendar"></i>
                                ${this.formatDate(task.deadline)}
                            </span>
                        ` : ''}
                    </div>
                </div>
                
                <div class="task-actions">
                    <button class="task-action-btn edit" title="Edit task">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="task-action-btn delete" title="Delete task">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    renderEmptyState() {
        const emptyMessages = {
            all: 'No tasks yet. Add your first task to get started! 🚀',
            pending: 'All tasks completed! Great job! 🎉',
            completed: 'No completed tasks yet. Keep working! 💪',
            today: 'No tasks due today. You\'re all caught up! ✨'
        };
        
        this.elements.taskList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-tasks"></i>
                </div>
                <div class="empty-state-title">
                    ${this.currentFilter === 'all' ? 'Ready to Focus?' : 'All Clear!'}
                </div>
                <div class="empty-state-message">
                    ${emptyMessages[this.currentFilter] || emptyMessages.all}
                </div>
            </div>
        `;
    }

    attachTaskEventListeners() {
        // Checkbox toggles
        document.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const taskId = parseInt(e.target.closest('.task-item').dataset.taskId);
                this.toggleTask(taskId);
            });
        });
        
        // Edit buttons
        document.querySelectorAll('.task-action-btn.edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = parseInt(e.target.closest('.task-item').dataset.taskId);
                this.showEditDialog(taskId);
            });
        });
        
        // Delete buttons
        document.querySelectorAll('.task-action-btn.delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = parseInt(e.target.closest('.task-item').dataset.taskId);
                this.confirmDeleteTask(taskId);
            });
        });
        
        // Task item click (for future features like task details)
        document.querySelectorAll('.task-item').forEach(item => {
            item.addEventListener('click', (e) => {
                // Ignore clicks on buttons and checkboxes
                if (e.target.closest('button') || e.target.closest('input')) return;
                
                // Future: show task details or quick edit
                const taskId = parseInt(item.dataset.taskId);
                console.log('Task clicked:', taskId);
            });
        });
    }

    // Dialog and Modal Functions
    showEditDialog(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        const newText = prompt('Edit task:', task.text);
        if (newText !== null && newText.trim() !== '') {
            this.editTask(taskId, { text: newText.trim() });
            this.showSuccess('Task updated successfully!');
        }
    }

    confirmDeleteTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        if (confirm(`Are you sure you want to delete "${task.text}"?`)) {
            this.deleteTask(taskId);
            this.showSuccess('Task deleted successfully!');
        }
    }

    // Utility Functions
    isTaskOverdue(task) {
        if (!task.deadline || task.completed) return false;
        return new Date(task.deadline) < new Date().setHours(0, 0, 0, 0);
    }

    isTaskToday(task) {
        if (!task.deadline) return false;
        const today = new Date().toDateString();
        return new Date(task.deadline).toDateString() === today;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === tomorrow.toDateString()) {
            return 'Tomorrow';
        } else {
            return date.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric',
                year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
            });
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Notification Methods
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
            // Fallback to console
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Data Persistence
    saveTasks() {
        try {
            localStorage.setItem('focusflow-tasks', JSON.stringify(this.tasks));
            localStorage.setItem('focusflow-task-counter', this.taskIdCounter.toString());
        } catch (error) {
            console.error('Failed to save tasks:', error);
            this.showError('Failed to save tasks');
        }
    }

    loadTasks() {
        try {
            const savedTasks = localStorage.getItem('focusflow-tasks');
            const savedCounter = localStorage.getItem('focusflow-task-counter');
            
            if (savedTasks) {
                this.tasks = JSON.parse(savedTasks);
            }
            
            if (savedCounter) {
                this.taskIdCounter = parseInt(savedCounter) || 1;
            }
            
            console.log(`Loaded ${this.tasks.length} tasks`);
        } catch (error) {
            console.error('Failed to load tasks:', error);
            this.tasks = [];
            this.taskIdCounter = 1;
        }
    }

    // Statistics and Analytics
    getTaskStats() {
        const stats = {
            total: this.tasks.length,
            completed: this.tasks.filter(t => t.completed).length,
            pending: this.tasks.filter(t => !t.completed).length,
            overdue: this.tasks.filter(t => this.isTaskOverdue(t)).length,
            dueToday: this.tasks.filter(t => this.isTaskToday(t)).length
        };
        
        stats.completionRate = stats.total > 0 ? (stats.completed / stats.total * 100).toFixed(1) : 0;
        
        return stats;
    }

    getTasksByCategory() {
        const categories = {};
        
        this.tasks.forEach(task => {
            if (!categories[task.category]) {
                categories[task.category] = {
                    total: 0,
                    completed: 0,
                    pending: 0
                };
            }
            
            categories[task.category].total++;
            if (task.completed) {
                categories[task.category].completed++;
            } else {
                categories[task.category].pending++;
            }
        });
        
        return categories;
    }

    getTasksByPriority() {
        const priorities = { high: 0, medium: 0, low: 0 };
        
        this.tasks.forEach(task => {
            if (!task.completed) {
                priorities[task.priority]++;
            }
        });
        
        return priorities;
    }

    getCompletedTasksToday() {
        const today = new Date().toDateString();
        return this.tasks.filter(task => {
            if (!task.completed || !task.completedAt) return false;
            return new Date(task.completedAt).toDateString() === today;
        }).length;
    }

    getTotalCompletedTasks() {
        return this.tasks.filter(t => t.completed).length;
    }

    getWeeklyProgress() {
        const weeklyData = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateString = date.toDateString();
            
            const dayTasks = this.tasks.filter(task => {
                if (!task.completedAt) return false;
                return new Date(task.completedAt).toDateString() === dateString;
            });
            
            weeklyData.push({
                date: dateString,
                day: date.toLocaleDateString('en-US', { weekday: 'short' }),
                completed: dayTasks.length
            });
        }
        
        return weeklyData;
    }

    // Import/Export Functionality
    exportTasks() {
        const exportData = {
            tasks: this.tasks,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `focusflow-tasks-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        this.showSuccess('Tasks exported successfully!');
    }

    importTasks(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const importData = JSON.parse(e.target.result);
                
                if (importData.tasks && Array.isArray(importData.tasks)) {
                    // Merge or replace tasks
                    const shouldReplace = confirm('Replace existing tasks or merge with current tasks?\n\nOK = Replace\nCancel = Merge');
                    
                    if (shouldReplace) {
                        this.tasks = importData.tasks;
                    } else {
                        // Merge tasks, updating IDs to avoid conflicts
                        const maxId = Math.max(...this.tasks.map(t => t.id), 0);
                        const newTasks = importData.tasks.map((task, index) => ({
                            ...task,
                            id: maxId + index + 1
                        }));
                        this.tasks = [...this.tasks, ...newTasks];
                    }
                    
                    // Update counter
                    this.taskIdCounter = Math.max(...this.tasks.map(t => t.id)) + 1;
                    
                    this.saveTasks();
                    this.renderTasks();
                    this.showSuccess('Tasks imported successfully!');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                console.error('Import error:', error);
                this.showError('Failed to import tasks. Please check the file format.');
            }
        };
        
        reader.readAsText(file);
    }

    // Search and Filter Functions
    searchTasks(query) {
        if (!query.trim()) {
            this.renderTasks();
            return;
        }
        
        const searchTerms = query.toLowerCase().split(' ');
        const filteredTasks = this.tasks.filter(task => {
            const searchText = `${task.text} ${task.category}`.toLowerCase();
            return searchTerms.every(term => searchText.includes(term));
        });
        
        this.renderFilteredTasks(filteredTasks);
    }

    renderFilteredTasks(tasks) {
        if (!this.elements.taskList) return;
        
        if (tasks.length === 0) {
            this.elements.taskList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-search"></i>
                    </div>
                    <div class="empty-state-title">No matches found</div>
                    <div class="empty-state-message">Try different search terms</div>
                </div>
            `;
            return;
        }
        
        this.elements.taskList.innerHTML = tasks
            .map(task => this.renderTaskItem(task))
            .join('');
        
        this.attachTaskEventListeners();
    }

    // Bulk Operations
    markAllComplete() {
        const pendingTasks = this.tasks.filter(t => !t.completed);
        
        if (pendingTasks.length === 0) {
            this.showNotification('No pending tasks to complete', 'info');
            return;
        }
        
        if (confirm(`Mark all ${pendingTasks.length} pending tasks as complete?`)) {
            pendingTasks.forEach(task => {
                task.completed = true;
                task.completedAt = new Date().toISOString();
            });
            
            this.saveTasks();
            this.renderTasks();
            this.showSuccess(`Marked ${pendingTasks.length} tasks as complete! 🎉`);
        }
    }

    deleteCompleted() {
        const completedTasks = this.tasks.filter(t => t.completed);
        
        if (completedTasks.length === 0) {
            this.showNotification('No completed tasks to delete', 'info');
            return;
        }
        
        if (confirm(`Delete all ${completedTasks.length} completed tasks?`)) {
            this.tasks = this.tasks.filter(t => !t.completed);
            this.saveTasks();
            this.renderTasks();
            this.showSuccess(`Deleted ${completedTasks.length} completed tasks!`);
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
    getTasks(filter = null) {
        if (!filter) return [...this.tasks];
        
        switch (filter) {
            case 'completed':
                return this.tasks.filter(t => t.completed);
            case 'pending':
                return this.tasks.filter(t => !t.completed);
            case 'overdue':
                return this.tasks.filter(t => this.isTaskOverdue(t));
            case 'today':
                return this.tasks.filter(t => this.isTaskToday(t));
            default:
                return [...this.tasks];
        }
    }

    getTask(taskId) {
        return this.tasks.find(t => t.id === taskId);
    }

    updateTask(taskId, updates) {
        return this.editTask(taskId, updates);
    }

    createTask(taskData) {
        return this.addTask(taskData);
    }

    removeTask(taskId) {
        return this.deleteTask(taskId);
    }

    // Cleanup
    destroy() {
        this.eventListeners = {};
        console.log('Todo Manager destroyed');
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TodoManager;
} 
