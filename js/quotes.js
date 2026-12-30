/**
 * FocusFlow - Quotes Manager
 * Handles motivational quotes and inspirational content
 */

class QuotesManager {
    constructor() {
        this.quotes = [];
        this.categories = {
            productivity: [],
            motivation: [],
            focus: [],
            success: [],
            mindfulness: [],
            general: []
        };
        this.favorites = [];
        this.currentQuote = null;
        this.dailyQuote = null;
        
        // Built-in quotes collection
        this.defaultQuotes = [
            // Productivity & Focus
            { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney", category: "productivity" },
            { text: "Focus on being productive instead of busy.", author: "Tim Ferriss", category: "focus" },
            { text: "Concentrate all your thoughts upon the work at hand. The sun's rays do not burn until brought to a focus.", author: "Alexander Graham Bell", category: "focus" },
            { text: "The successful warrior is the average man with laser-like focus.", author: "Bruce Lee", category: "focus" },
            { text: "Productivity is never an accident. It is always the result of a commitment to excellence, intelligent planning, and focused effort.", author: "Paul J. Meyer", category: "productivity" },
            
            // Motivation & Success
            { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill", category: "motivation" },
            { text: "Don't be afraid to give up the good to go for the great.", author: "John D. Rockefeller", category: "success" },
            { text: "The only way to do great work is to love what you do.", author: "Steve Jobs", category: "motivation" },
            { text: "Success is walking from failure to failure with no loss of enthusiasm.", author: "Winston Churchill", category: "success" },
            { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt", category: "motivation" },
            
            // Mindfulness & Balance
            { text: "The present moment is the only time over which we have dominion.", author: "Thích Nhất Hạnh", category: "mindfulness" },
            { text: "Wherever you are, be there totally.", author: "Eckhart Tolle", category: "mindfulness" },
            { text: "Peace comes from within. Do not seek it without.", author: "Buddha", category: "mindfulness" },
            { text: "The quieter you become, the more you are able to hear.", author: "Rumi", category: "mindfulness" },
            { text: "In the midst of movement and chaos, keep stillness inside of you.", author: "Deepak Chopra", category: "mindfulness" },
            
            // General Wisdom
            { text: "The only impossible journey is the one you never begin.", author: "Tony Robbins", category: "general" },
            { text: "It is during our darkest moments that we must focus to see the light.", author: "Aristotle", category: "general" },
            { text: "Life is what happens to you while you're busy making other plans.", author: "John Lennon", category: "general" },
            { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb", category: "general" },
            { text: "Your limitation—it's only your imagination.", author: "Unknown", category: "motivation" },
            
            // Productivity Specific
            { text: "Time is what we want most, but what we use worst.", author: "William Penn", category: "productivity" },
            { text: "The key is not to prioritize what's on your schedule, but to schedule your priorities.", author: "Stephen Covey", category: "productivity" },
            { text: "Amateurs sit and wait for inspiration, the rest of us just get up and go to work.", author: "Stephen King", category: "productivity" },
            { text: "You don't have to be great to get started, but you have to get started to be great.", author: "Les Brown", category: "productivity" },
            { text: "The secret of getting ahead is getting started.", author: "Mark Twain", category: "productivity" },
            
            // Focus & Concentration
            { text: "It is not the mountain we conquer, but ourselves.", author: "Sir Edmund Hillary", category: "focus" },
            { text: "Where attention goes, energy flows.", author: "Tony Robbins", category: "focus" },
            { text: "The art of being wise is knowing what to overlook.", author: "William James", category: "focus" },
            { text: "You can do anything, but not everything.", author: "David Allen", category: "focus" },
            { text: "Single-tasking is the new multitasking.", author: "Unknown", category: "focus" }
        ];
        
        // Bind methods
        this.init = this.init.bind(this);
        this.getRandomQuote = this.getRandomQuote.bind(this);
        this.getDailyQuote = this.getDailyQuote.bind(this);
        this.getQuoteByCategory = this.getQuoteByCategory.bind(this);
    }

    async init() {
        console.log('💬 Initializing Quotes Manager...');
        
        // Load quotes from storage or use defaults
        await this.loadQuotes();
        
        // Load favorites
        this.loadFavorites();
        
        // Set up daily quote
        this.setDailyQuote();
        
        // Set up quote refresh button
        this.setupQuoteRefresh();
        
        console.log(`✅ Quotes Manager initialized with ${this.quotes.length} quotes`);
    }

    async loadQuotes() {
        try {
            // Try to load from external file first
            const externalQuotes = await this.loadExternalQuotes();
            
            if (externalQuotes && externalQuotes.length > 0) {
                this.quotes = [...this.defaultQuotes, ...externalQuotes];
            } else {
                this.quotes = [...this.defaultQuotes];
            }
            
            // Organize quotes by categories
            this.organizeQuotesByCategory();
            
        } catch (error) {
            console.warn('Failed to load external quotes, using defaults:', error);
            this.quotes = [...this.defaultQuotes];
            this.organizeQuotesByCategory();
        }
    }

    async loadExternalQuotes() {
        try {
            const response = await fetch('/data/quotes.json');
            if (response.ok) {
                const data = await response.json();
                return Array.isArray(data) ? data : data.quotes || [];
            }
        } catch (error) {
            console.log('External quotes file not found, using built-in quotes');
        }
        return [];
    }

    organizeQuotesByCategory() {
        // Reset categories
        Object.keys(this.categories).forEach(cat => {
            this.categories[cat] = [];
        });
        
        // Organize quotes
        this.quotes.forEach(quote => {
            const category = quote.category || 'general';
            if (this.categories[category]) {
                this.categories[category].push(quote);
            } else {
                this.categories['general'].push(quote);
            }
        });
    }

    loadFavorites() {
        try {
            const saved = localStorage.getItem('focusflow-favorite-quotes');
            this.favorites = saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('Failed to load favorite quotes:', error);
            this.favorites = [];
        }
    }

    saveFavorites() {
        try {
            localStorage.setItem('focusflow-favorite-quotes', JSON.stringify(this.favorites));
        } catch (error) {
            console.error('Failed to save favorite quotes:', error);
        }
    }

    // Quote Selection Methods
    getRandomQuote(category = null) {
        let quotePool;
        
        if (category && this.categories[category]) {
            quotePool = this.categories[category];
        } else {
            quotePool = this.quotes;
        }
        
        if (quotePool.length === 0) {
            return this.getFallbackQuote();
        }
        
        const randomIndex = Math.floor(Math.random() * quotePool.length);
        this.currentQuote = quotePool[randomIndex];
        
        return this.currentQuote;
    }

    getDailyQuote() {
        if (this.dailyQuote && this.isDailyQuoteValid()) {
            return this.dailyQuote;
        }
        
        // Generate new daily quote
        this.setDailyQuote();
        return this.dailyQuote;
    }

    setDailyQuote() {
        // Use current date as seed for consistent daily quote
        const today = new Date().toDateString();
        const seed = this.stringToSeed(today);
        
        // Use seeded random to get consistent quote for the day
        const index = this.seededRandom(seed) % this.quotes.length;
        this.dailyQuote = {
            ...this.quotes[index],
            date: today
        };
        
        // Save to storage
        try {
            localStorage.setItem('focusflow-daily-quote', JSON.stringify(this.dailyQuote));
        } catch (error) {
            console.error('Failed to save daily quote:', error);
        }
    }

    isDailyQuoteValid() {
        if (!this.dailyQuote) return false;
        
        try {
            const saved = localStorage.getItem('focusflow-daily-quote');
            if (saved) {
                const savedQuote = JSON.parse(saved);
                const today = new Date().toDateString();
                return savedQuote.date === today;
            }
        } catch (error) {
            console.error('Error checking daily quote validity:', error);
        }
        
        return false;
    }

    getQuoteByCategory(category) {
        return this.getRandomQuote(category);
    }

    getQuoteForMood(mood) {
        const moodToCategory = {
            motivated: 'motivation',
            focused: 'focus',
            productive: 'productivity',
            calm: 'mindfulness',
            inspired: 'general'
        };
        
        const category = moodToCategory[mood] || 'general';
        return this.getRandomQuote(category);
    }

    getSessionQuote(sessionType) {
        const sessionToCategory = {
            focus: 'focus',
            break: 'mindfulness',
            longBreak: 'motivation'
        };
        
        const category = sessionToCategory[sessionType] || 'productivity';
        return this.getRandomQuote(category);
    }

    getFallbackQuote() {
        return {
            text: "Every moment is a fresh beginning.",
            author: "T.S. Eliot",
            category: "general"
        };
    }

    // Favorites Management
    addToFavorites(quote) {
        const quoteId = this.getQuoteId(quote);
        
        if (!this.favorites.find(fav => this.getQuoteId(fav) === quoteId)) {
            this.favorites.push({
                ...quote,
                addedAt: new Date().toISOString()
            });
            this.saveFavorites();
            return true;
        }
        
        return false; // Already in favorites
    }

    removeFromFavorites(quote) {
        const quoteId = this.getQuoteId(quote);
        const index = this.favorites.findIndex(fav => this.getQuoteId(fav) === quoteId);
        
        if (index > -1) {
            this.favorites.splice(index, 1);
            this.saveFavorites();
            return true;
        }
        
        return false;
    }

    isFavorite(quote) {
        const quoteId = this.getQuoteId(quote);
        return this.favorites.some(fav => this.getQuoteId(fav) === quoteId);
    }

    getFavorites() {
        return [...this.favorites];
    }

    getQuoteId(quote) {
        return `${quote.text}-${quote.author}`.replace(/\s/g, '').toLowerCase();
    }

    // UI Integration
    setupQuoteRefresh() {
        const refreshBtn = document.getElementById('refreshQuote');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.refreshDisplayedQuote();
            });
        }
    }

    refreshDisplayedQuote() {
        const newQuote = this.getRandomQuote();
        this.displayQuote(newQuote);
        
        // Add refresh animation
        const quoteWidget = document.querySelector('.quote-widget blockquote');
        if (quoteWidget) {
            quoteWidget.classList.add('fade-in');
            setTimeout(() => {
                quoteWidget.classList.remove('fade-in');
            }, 300);
        }
    }

    displayQuote(quote, containerId = 'dailyQuote') {
        const container = document.getElementById(containerId);
        if (container && quote) {
            container.innerHTML = `
                <p>"${this.escapeHtml(quote.text)}"</p>
                <footer>- ${this.escapeHtml(quote.author)}</footer>
            `;
            
            // Add favorite button if needed
            this.addFavoriteButton(container, quote);
        }
    }

    addFavoriteButton(container, quote) {
        const existingBtn = container.querySelector('.favorite-btn');
        if (existingBtn) {
            existingBtn.remove();
        }
        
        const favoriteBtn = document.createElement('button');
        favoriteBtn.className = `favorite-btn ${this.isFavorite(quote) ? 'favorited' : ''}`;
        favoriteBtn.innerHTML = `<i class="fas fa-heart"></i>`;
        favoriteBtn.title = this.isFavorite(quote) ? 'Remove from favorites' : 'Add to favorites';
        
        favoriteBtn.addEventListener('click', () => {
            if (this.isFavorite(quote)) {
                this.removeFromFavorites(quote);
                favoriteBtn.classList.remove('favorited');
                favoriteBtn.title = 'Add to favorites';
            } else {
                this.addToFavorites(quote);
                favoriteBtn.classList.add('favorited');
                favoriteBtn.title = 'Remove from favorites';
            }
        });
        
        container.appendChild(favoriteBtn);
    }

    // Utility Methods
    stringToSeed(str) {
        let hash = 0;
        if (str.length === 0) return hash;
        
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        
        return Math.abs(hash);
    }

    seededRandom(seed) {
        const x = Math.sin(seed) * 10000;
        return Math.floor((x - Math.floor(x)) * this.quotes.length);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Quote Statistics
    getQuoteStats() {
        return {
            total: this.quotes.length,
            byCategory: Object.fromEntries(
                Object.entries(this.categories).map(([cat, quotes]) => [cat, quotes.length])
            ),
            favorites: this.favorites.length,
            authors: [...new Set(this.quotes.map(q => q.author))].length
        };
    }

    getMostPopularAuthors(limit = 5) {
        const authorCounts = {};
        
        this.quotes.forEach(quote => {
            authorCounts[quote.author] = (authorCounts[quote.author] || 0) + 1;
        });
        
        return Object.entries(authorCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, limit)
            .map(([author, count]) => ({ author, count }));
    }

    // Search and Filter
    searchQuotes(query) {
        const searchTerm = query.toLowerCase();
        
        return this.quotes.filter(quote => 
            quote.text.toLowerCase().includes(searchTerm) ||
            quote.author.toLowerCase().includes(searchTerm) ||
            quote.category.toLowerCase().includes(searchTerm)
        );
    }

    getQuotesByAuthor(author) {
        return this.quotes.filter(quote => 
            quote.author.toLowerCase() === author.toLowerCase()
        );
    }

    // Export/Import
    exportQuotes() {
        const exportData = {
            quotes: this.quotes,
            favorites: this.favorites,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `focusflow-quotes-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
    }

    importQuotes(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const importData = JSON.parse(e.target.result);
                    
                    if (importData.quotes && Array.isArray(importData.quotes)) {
                        // Merge with existing quotes, avoiding duplicates
                        const existingIds = this.quotes.map(q => this.getQuoteId(q));
                        const newQuotes = importData.quotes.filter(q => 
                            !existingIds.includes(this.getQuoteId(q))
                        );
                        
                        this.quotes = [...this.quotes, ...newQuotes];
                        this.organizeQuotesByCategory();
                        
                        // Import favorites if available
                        if (importData.favorites && Array.isArray(importData.favorites)) {
                            const existingFavIds = this.favorites.map(f => this.getQuoteId(f));
                            const newFavorites = importData.favorites.filter(f => 
                                !existingFavIds.includes(this.getQuoteId(f))
                            );
                            
                            this.favorites = [...this.favorites, ...newFavorites];
                            this.saveFavorites();
                        }
                        
                        console.log(`Imported ${newQuotes.length} new quotes`);
                        resolve({ imported: newQuotes.length, total: this.quotes.length });
                    } else {
                        throw new Error('Invalid quotes format');
                    }
                } catch (error) {
                    console.error('Import error:', error);
                    reject(error);
                }
            };
            
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }

    // Custom Quotes
    addCustomQuote(text, author, category = 'general') {
        const quote = {
            text: text.trim(),
            author: author.trim(),
            category: category,
            custom: true,
            addedAt: new Date().toISOString()
        };
        
        // Check for duplicates
        const quoteId = this.getQuoteId(quote);
        if (this.quotes.some(q => this.getQuoteId(q) === quoteId)) {
            return { success: false, message: 'Quote already exists' };
        }
        
        this.quotes.push(quote);
        this.organizeQuotesByCategory();
        
        // Save custom quotes
        this.saveCustomQuotes();
        
        return { success: true, quote };
    }

    getCustomQuotes() {
        return this.quotes.filter(q => q.custom);
    }

    removeCustomQuote(quote) {
        if (!quote.custom) return false;
        
        const index = this.quotes.findIndex(q => this.getQuoteId(q) === this.getQuoteId(quote));
        if (index > -1) {
            this.quotes.splice(index, 1);
            this.organizeQuotesByCategory();
            this.saveCustomQuotes();
            return true;
        }
        
        return false;
    }

    saveCustomQuotes() {
        try {
            const customQuotes = this.getCustomQuotes();
            localStorage.setItem('focusflow-custom-quotes', JSON.stringify(customQuotes));
        } catch (error) {
            console.error('Failed to save custom quotes:', error);
        }
    }

    loadCustomQuotes() {
        try {
            const saved = localStorage.getItem('focusflow-custom-quotes');
            if (saved) {
                const customQuotes = JSON.parse(saved);
                this.quotes = [...this.quotes, ...customQuotes];
                this.organizeQuotesByCategory();
            }
        } catch (error) {
            console.error('Failed to load custom quotes:', error);
        }
    }

    // Public API
    getCurrentQuote() {
        return this.currentQuote;
    }

    getCategories() {
        return Object.keys(this.categories);
    }

    getQuoteCount(category = null) {
        if (category) {
            return this.categories[category]?.length || 0;
        }
        return this.quotes.length;
    }

    // Cleanup
    destroy() {
        console.log('Quotes Manager destroyed');
    }
}

// Add CSS for quote animations and favorite button
if (!document.querySelector('#quotes-styles')) {
    const style = document.createElement('style');
    style.id = 'quotes-styles';
    style.textContent = `
        .favorite-btn {
            position: absolute;
            top: 1rem;
            right: 2.5rem;
            background: none;
            border: none;
            color: var(--text-muted);
            cursor: pointer;
            transition: var(--transition);
            padding: 0.25rem;
            border-radius: 50%;
            width: 2rem;
            height: 2rem;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .favorite-btn:hover {
            color: var(--danger);
            background: rgba(239, 68, 68, 0.1);
        }
        
        .favorite-btn.favorited {
            color: var(--danger);
        }
        
        .quote-widget blockquote.fade-in {
            animation: fadeInQuote 0.3s ease-out;
        }
        
        @keyframes fadeInQuote {
            from {
                opacity: 0;
                transform: translateY(10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = QuotesManager;
} 
