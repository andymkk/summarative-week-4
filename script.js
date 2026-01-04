document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const searchForm = document.getElementById('search-form');
    const wordInput = document.getElementById('word-input');
    const searchBtn = document.getElementById('search-btn');
    const resultsContainer = document.getElementById('results-container');
    const loadingElement = document.getElementById('loading');
    const errorElement = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const clearBtn = document.getElementById('clear-btn');
    const favoritesContainer = document.getElementById('favorites-container');
    const clearFavoritesBtn = document.getElementById('clear-favorites');
    const themeToggle = document.getElementById('theme-toggle');
    const audioElement = document.getElementById('pronunciation-audio');
    
    // API Configuration
    const API_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
    
    // State
    let favorites = JSON.parse(localStorage.getItem('wordly_favorites')) || [];
    
    // Initialize the app
    initApp();
    
    // Event Listeners
    searchForm.addEventListener('submit', handleSearch);
    clearBtn.addEventListener('click', clearResults);
    clearFavoritesBtn.addEventListener('click', clearAllFavorites);
    themeToggle.addEventListener('click', toggleTheme);
    
    // Initialize app function
    function initApp() {
        // Load saved theme
        const savedTheme = localStorage.getItem('wordly_theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        }
        
        // Load favorites
        renderFavorites();
        
        // Add event listeners to example words
        document.querySelectorAll('.example-word').forEach(button => {
            button.addEventListener('click', function() {
                wordInput.value = this.getAttribute('data-word');
                handleSearch(new Event('submit'));
            });
        });
    }
    
    // Handle search form submission
    function handleSearch(e) {
        e.preventDefault();
        
        const word = wordInput.value.trim().toLowerCase();
        
        if (!word) {
            showError('Please enter a word to search');
            return;
        }
        
        // Show loading state
        showLoading();
        
        // Fetch word data
        fetchWordData(word);
    }
    
    // Fetch word data from API
    async function fetchWordData(word) {
        try {
            const response = await fetch(`${API_URL}${word}`);
            
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error(`No definitions found for "${word}"`);
                } else {
                    throw new Error(`API error: ${response.status}`);
                }
            }
            
            const data = await response.json();
            
            // Hide loading and error
            hideLoading();
            hideError();
            
            // Display results
            displayWordData(data[0]);
            
            // Show clear button
            clearBtn.style.display = 'block';
            
        } catch (error) {
            hideLoading();
            showError(error.message);
        }
    }
    
    // Display word data in the results container
    function displayWordData(wordData) {
        const { word, phonetic, phonetics, meanings, sourceUrls } = wordData;
        
        // Get first audio URL if available
        const audioUrl = phonetics.find(p => p.audio)?.audio || '';
        
        // Check if word is in favorites
        const isFavorite = favorites.some(fav => fav.word === word);
        
        // Create word card HTML
        const wordCard = document.createElement('div');
        wordCard.className = 'word-card';
        wordCard.innerHTML = `
            <div class="word-header">
                <div class="word-title">
                    <h3>${word}</h3>
                    ${phonetic ? `<span class="phonetic">/${phonetic}/</span>` : ''}
                </div>
                <div class="word-actions">
                    <button class="action-btn favorite ${isFavorite ? 'active' : ''}" 
                            data-word="${word}" 
                            data-phonetic="${phonetic || ''}"
                            aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}">
                        <i class="fas fa-star"></i>
                    </button>
                    ${audioUrl ? `
                    <button class="action-btn audio-btn" 
                            data-audio="${audioUrl}"
                            aria-label="Play pronunciation">
                        <i class="fas fa-volume-up"></i>
                    </button>` : ''}
                </div>
            </div>
            <div class="word-details">
                ${meanings.map(meaning => `
                    <div class="meaning">
                        <div class="part-of-speech">
                            <i class="fas fa-tag"></i>
                            ${meaning.partOfSpeech}
                        </div>
                        <ol class="definition-list">
                            ${meaning.definitions.slice(0, 5).map((def, index) => `
                                <li class="definition-item">
                                    <p class="definition-text">${index + 1}. ${def.definition}</p>
                                    ${def.example ? `<p class="example">Example: "${def.example}"</p>` : ''}
                                </li>
                            `).join('')}
                        </ol>
                        ${meaning.synonyms && meaning.synonyms.length > 0 ? `
                            <div class="synonyms">
                                <span>Synonyms:</span>
                                ${meaning.synonyms.slice(0, 8).map(synonym => `
                                    <button class="synonym-tag" data-word="${synonym}">${synonym}</button>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                `).join('')}
                ${sourceUrls && sourceUrls.length > 0 ? `
                    <div class="source">
                        <p><i class="fas fa-external-link-alt"></i> Source: <a href="${sourceUrls[0]}" target="_blank">${sourceUrls[0]}</a></p>
                    </div>
                ` : ''}
            </div>
        `;
        
        // Clear previous results and add new card
        resultsContainer.innerHTML = '';
        resultsContainer.appendChild(wordCard);
        
        // Add event listeners to buttons in the word card
        addWordCardEventListeners(wordCard, word, phonetic);
    }
    
    // Add event listeners to buttons in a word card
    function addWordCardEventListeners(wordCard, word, phonetic) {
        // Favorite button
        const favoriteBtn = wordCard.querySelector('.favorite');
        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', function() {
                toggleFavorite(word, phonetic);
                this.classList.toggle('active');
                this.setAttribute('aria-label', 
                    this.classList.contains('active') ? 'Remove from favorites' : 'Add to favorites');
            });
        }
        
        // Audio button
        const audioBtn = wordCard.querySelector('.audio-btn');
        if (audioBtn) {
            audioBtn.addEventListener('click', function() {
                const audioUrl = this.getAttribute('data-audio');
                playPronunciation(audioUrl);
            });
        }
        
        // Synonym buttons
        const synonymButtons = wordCard.querySelectorAll('.synonym-tag');
        synonymButtons.forEach(button => {
            button.addEventListener('click', function() {
                const synonymWord = this.getAttribute('data-word');
                wordInput.value = synonymWord;
                handleSearch(new Event('submit'));
            });
        });
    }
    
    // Toggle word in favorites
    function toggleFavorite(word, phonetic) {
        const index = favorites.findIndex(fav => fav.word === word);
        
        if (index === -1) {
            // Add to favorites
            favorites.push({ word, phonetic, date: new Date().toISOString() });
        } else {
            // Remove from favorites
            favorites.splice(index, 1);
        }
        
        // Save to localStorage
        localStorage.setItem('wordly_favorites', JSON.stringify(favorites));
        
        // Update favorites display
        renderFavorites();
    }
    
    // Render favorites list
    function renderFavorites() {
        if (favorites.length === 0) {
            favoritesContainer.innerHTML = '<p class="empty-favorites">No saved words yet. Click the star icon on any word to save it here.</p>';
            clearFavoritesBtn.style.display = 'none';
            return;
        }
        
        clearFavoritesBtn.style.display = 'block';
        
        // Sort by most recent first
        const sortedFavorites = [...favorites].sort((a, b) => new Date(b.date) - new Date(a.date));
        
        favoritesContainer.innerHTML = sortedFavorites.map(fav => `
            <div class="favorite-word-card">
                <div class="favorite-word-info">
                    <h4>${fav.word}</h4>
                    ${fav.phonetic ? `<p>/${fav.phonetic}/</p>` : ''}
                </div>
                <div class="favorite-word-actions">
                    <button class="action-btn search-favorite" data-word="${fav.word}" aria-label="Search this word">
                        <i class="fas fa-search"></i>
                    </button>
                    <button class="action-btn remove-favorite" data-word="${fav.word}" aria-label="Remove from favorites">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `).join('');
        
        // Add event listeners to favorite cards
        document.querySelectorAll('.search-favorite').forEach(button => {
            button.addEventListener('click', function() {
                const word = this.getAttribute('data-word');
                wordInput.value = word;
                handleSearch(new Event('submit'));
            });
        });
        
        document.querySelectorAll('.remove-favorite').forEach(button => {
            button.addEventListener('click', function() {
                const word = this.getAttribute('data-word');
                removeFavorite(word);
            });
        });
    }
    
    // Remove a word from favorites
    function removeFavorite(word) {
        favorites = favorites.filter(fav => fav.word !== word);
        localStorage.setItem('wordly_favorites', JSON.stringify(favorites));
        renderFavorites();
        
        // Also update favorite button in results if this word is displayed
        const favoriteBtn = document.querySelector(`.favorite[data-word="${word}"]`);
        if (favoriteBtn) {
            favoriteBtn.classList.remove('active');
            favoriteBtn.setAttribute('aria-label', 'Add to favorites');
        }
    }
    
    // Clear all favorites
    function clearAllFavorites() {
        if (favorites.length === 0) return;
        
        if (confirm('Are you sure you want to remove all saved words?')) {
            favorites = [];
            localStorage.setItem('wordly_favorites', JSON.stringify(favorites));
            renderFavorites();
            
            // Update all favorite buttons in results
            document.querySelectorAll('.favorite.active').forEach(btn => {
                btn.classList.remove('active');
                btn.setAttribute('aria-label', 'Add to favorites');
            });
        }
    }
    
    // Play pronunciation audio
    function playPronunciation(audioUrl) {
        if (!audioUrl) return;
        
        audioElement.src = audioUrl;
        audioElement.play().catch(e => {
            console.error('Error playing audio:', e);
            showError('Could not play audio pronunciation');
        });
    }
    
    // Clear search results
    function clearResults() {
        resultsContainer.innerHTML = `
            <div class="welcome-message">
                <i class="fas fa-language fa-3x"></i>
                <h3>Welcome to Wordly Dictionary</h3>
                <p>Enter a word in the search box above to get definitions, pronunciation, synonyms, and more!</p>
                <div class="word-examples">
                    <button class="example-word" data-word="serendipity">serendipity</button>
                    <button class="example-word" data-word="eloquent">eloquent</button>
                    <button class="example-word" data-word="ephemeral">ephemeral</button>
                </div>
            </div>
        `;
        
        clearBtn.style.display = 'none';
        hideError();
        
        // Re-add event listeners to example words
        document.querySelectorAll('.example-word').forEach(button => {
            button.addEventListener('click', function() {
                wordInput.value = this.getAttribute('data-word');
                handleSearch(new Event('submit'));
            });
        });
    }
    
    // Toggle dark/light theme
    function toggleTheme() {
        document.body.classList.toggle('dark-theme');
        
        if (document.body.classList.contains('dark-theme')) {
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
            localStorage.setItem('wordly_theme', 'dark');
        } else {
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
            localStorage.setItem('wordly_theme', 'light');
        }
    }
    
    // Show loading state
    function showLoading() {
        loadingElement.style.display = 'block';
        errorElement.style.display = 'none';
    }
    
    // Hide loading state
    function hideLoading() {
        loadingElement.style.display = 'none';
    }
    
    // Show error message
    function showError(message) {
        errorText.textContent = message;
        errorElement.style.display = 'flex';
        resultsContainer.innerHTML = '';
        clearBtn.style.display = 'block';
    }
    
    // Hide error message
    function hideError() {
        errorElement.style.display = 'none';
    }
});