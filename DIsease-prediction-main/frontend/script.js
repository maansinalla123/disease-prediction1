// ============================================
// AI SYMPTOM CHECKER - INTERACTIVE JAVASCRIPT
// ============================================

// Configuration
const API_URL = 'http://localhost:8000/api';

// State Management
const state = {
    symptoms: [],
    selectedSymptoms: new Set(),
    currentStep: 1,
    prediction: null
};

// DOM Elements
const elements = {
    symptomsGrid: document.getElementById('symptomsGrid'),
    selectedTags: document.getElementById('selectedTags'),
    selectedCount: document.getElementById('selectedCount'),
    searchInput: document.getElementById('searchInput'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    resetBtn: document.getElementById('resetBtn'),
    symptomSection: document.getElementById('symptomSection'),
    resultsSection: document.getElementById('resultsSection'),
    predictionResults: document.getElementById('predictionResults')
};

// ============================================
// UTILITY FUNCTIONS
// ============================================
function formatSymptomName(symptom) {
    // Replace underscores with spaces and capitalize each word
    return symptom
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase())
        .trim();
}

function formatDiseaseName(disease) {
    // Format disease names nicely
    return disease
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase())
        .replace(/\s+/g, ' ')
        .trim();
}

// ============================================
// INITIALIZATION
// ============================================
async function init() {
    try {
        await loadSymptoms();
        setupEventListeners();
        console.log('✓ App initialized successfully');
    } catch (error) {
        console.error('Initialization error:', error);
        showError('Failed to initialize app. Please check if the API server is running.');
    }
}

// ============================================
// LOAD SYMPTOMS FROM API
// ============================================
async function loadSymptoms() {
    try {
        const response = await fetch(`${API_URL}/symptoms`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        state.symptoms = data.symptoms;
        
        renderSymptoms(state.symptoms);
        
    } catch (error) {
        console.error('Error loading symptoms:', error);
        
        // Fallback to demo symptoms if API is not available
        state.symptoms = [
            "Fever", "Cough", "Headache", "Fatigue", "Shortness of Breath",
            "Sore Throat", "Body Aches", "Nausea", "Vomiting", "Diarrhea",
            "Chest Pain", "Dizziness", "Loss of Taste", "Loss of Smell", "Chills"
        ];
        
        renderSymptoms(state.symptoms);
        
        showNotification('Using demo symptoms. Start the API server for full functionality.', 'warning');
    }
}

// ============================================
// RENDER SYMPTOMS GRID
// ============================================
function renderSymptoms(symptoms) {
    elements.symptomsGrid.innerHTML = '';
    
    if (symptoms.length === 0) {
        elements.symptomsGrid.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No symptoms found</p>';
        return;
    }
    
    symptoms.forEach((symptom, index) => {
        const card = document.createElement('div');
        card.className = 'symptom-card';
        card.dataset.symptom = symptom;
        
        // Add stagger animation delay
        card.style.animation = `fadeInUp 0.5s ease-out ${index * 0.03}s both`;
        
        // Check if already selected
        if (state.selectedSymptoms.has(symptom)) {
            card.classList.add('selected');
        }
        
        // Format symptom name
        const displayName = formatSymptomName(symptom);
        
        card.innerHTML = `<span>${displayName}</span>`;
        
        card.addEventListener('click', () => toggleSymptom(symptom));
        
        elements.symptomsGrid.appendChild(card);
    });
}

// ============================================
// TOGGLE SYMPTOM SELECTION
// ============================================
function toggleSymptom(symptom) {
    if (state.selectedSymptoms.has(symptom)) {
        state.selectedSymptoms.delete(symptom);
    } else {
        state.selectedSymptoms.add(symptom);
    }
    
    updateSelectedSymptoms();
    updateSymptomCards();
    updateAnalyzeButton();
}

// ============================================
// UPDATE SELECTED SYMPTOMS DISPLAY
// ============================================
function updateSelectedSymptoms() {
    const count = state.selectedSymptoms.size;
    elements.selectedCount.textContent = count;
    
    if (count === 0) {
        elements.selectedTags.innerHTML = '<p style="color: var(--text-muted); font-size: 0.875rem;">No symptoms selected yet</p>';
        return;
    }
    
    elements.selectedTags.innerHTML = '';
    
    state.selectedSymptoms.forEach(symptom => {
        const displayName = formatSymptomName(symptom);
        const tag = document.createElement('div');
        tag.className = 'symptom-tag';
        tag.innerHTML = `
            ${displayName}
            <button onclick="removeSymptom('${symptom}')" aria-label="Remove ${symptom}">×</button>
        `;
        elements.selectedTags.appendChild(tag);
    });
}

// ============================================
// REMOVE SYMPTOM
// ============================================
function removeSymptom(symptom) {
    state.selectedSymptoms.delete(symptom);
    updateSelectedSymptoms();
    updateSymptomCards();
    updateAnalyzeButton();
}

// ============================================
// UPDATE SYMPTOM CARDS
// ============================================
function updateSymptomCards() {
    const cards = document.querySelectorAll('.symptom-card');
    cards.forEach(card => {
        const symptom = card.dataset.symptom;
        if (state.selectedSymptoms.has(symptom)) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });
}

// ============================================
// UPDATE ANALYZE BUTTON
// ============================================
function updateAnalyzeButton() {
    elements.analyzeBtn.disabled = state.selectedSymptoms.size === 0;
}

// ============================================
// SEARCH SYMPTOMS
// ============================================
function searchSymptoms(query) {
    const filtered = state.symptoms.filter(symptom =>
        symptom.toLowerCase().includes(query.toLowerCase())
    );
    renderSymptoms(filtered);
}

// ============================================
// ANALYZE SYMPTOMS
// ============================================
async function analyzeSymptoms() {
    if (state.selectedSymptoms.size === 0) return;
    
    // Update UI to show loading
    elements.analyzeBtn.innerHTML = `
        <div class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></div>
        <span>Analyzing...</span>
    `;
    elements.analyzeBtn.disabled = true;
    
    // Update progress steps
    updateProgressStep(2);
    
    try {
        const response = await fetch(`${API_URL}/predict`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                symptoms: Array.from(state.selectedSymptoms)
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            state.prediction = data;
            
            // Simulate processing delay for better UX
            setTimeout(() => {
                showResults(data);
                updateProgressStep(3);
            }, 1000);
        } else {
            throw new Error(data.error || 'Prediction failed');
        }
        
    } catch (error) {
        console.error('Analysis error:', error);
        showError('Failed to analyze symptoms. Please check if the API server is running.');
        
        // Reset button
        elements.analyzeBtn.innerHTML = `
            <span>Analyze Symptoms</span>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M4 10H16M16 10L12 6M16 10L12 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        `;
        elements.analyzeBtn.disabled = false;
        updateProgressStep(1);
    }
}

// ============================================
// SHOW RESULTS
// ============================================
function showResults(predictionData) {
    // Hide symptom section
    elements.symptomSection.style.display = 'none';
    
    // Show results section
    elements.resultsSection.classList.remove('hidden');
    
    // Render predictions
    elements.predictionResults.innerHTML = '';
    
    if (predictionData && predictionData.predictions && predictionData.predictions.length > 0) {
        predictionData.predictions.forEach((pred, index) => {
            const card = createPredictionCard(pred, index);
            elements.predictionResults.appendChild(card);
        });
    } else {
        elements.predictionResults.innerHTML = '<p style="color: var(--text-muted);">No predictions available</p>';
    }
    
    // Scroll to results
    elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================
// CREATE PREDICTION CARD
// ============================================
function createPredictionCard(prediction, index) {
    const card = document.createElement('div');
    card.className = 'prediction-card';
    
    if (index === 0) {
        card.classList.add('primary');
    }
    
    const ranks = ['Primary Diagnosis', 'Secondary Possibility', 'Tertiary Possibility', 'Fourth Possibility', 'Fifth Possibility'];
    const rank = ranks[index] || `#${index + 1} Possibility`;
    
    // Format disease name
    const diseaseName = formatDiseaseName(prediction.disease);
    
    // Convert probability to percentage
    const confidencePercent = (prediction.probability * 100).toFixed(1);
    
    // Confidence level description
    let confidenceLevel = 'Low';
    if (confidencePercent >= 80) confidenceLevel = 'Very High';
    else if (confidencePercent >= 60) confidenceLevel = 'High';
    else if (confidencePercent >= 40) confidenceLevel = 'Moderate';
    
    card.innerHTML = `
        <div class="prediction-rank">${rank}</div>
        <h4 class="prediction-disease">${diseaseName}</h4>
        <div class="confidence-bar">
            <div class="confidence-label">
                <span>Confidence Level: ${confidenceLevel}</span>
                <span class="confidence-value">${confidencePercent}%</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: 0%" data-width="${confidencePercent}%"></div>
            </div>
        </div>
    `;
    
    // Animate progress bar after render
    setTimeout(() => {
        const progressFill = card.querySelector('.progress-fill');
        progressFill.style.width = progressFill.dataset.width;
    }, 100 + (index * 200));
    
    return card;
}

// ============================================
// RESET / NEW ANALYSIS
// ============================================
function resetAnalysis() {
    // Clear state
    state.selectedSymptoms.clear();
    state.prediction = null;
    
    // Reset UI
    updateSelectedSymptoms();
    updateSymptomCards();
    updateAnalyzeButton();
    
    // Reset button
    elements.analyzeBtn.innerHTML = `
        <span>Analyze Symptoms</span>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M4 10H16M16 10L12 6M16 10L12 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;
    
    // Show symptom section, hide results
    elements.symptomSection.style.display = 'block';
    elements.resultsSection.classList.add('hidden');
    
    // Reset progress steps
    updateProgressStep(1);
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================
// UPDATE PROGRESS STEP
// ============================================
function updateProgressStep(step) {
    state.currentStep = step;
    
    const steps = document.querySelectorAll('.step');
    steps.forEach((stepEl, index) => {
        if (index < step) {
            stepEl.classList.add('active');
        } else {
            stepEl.classList.remove('active');
        }
    });
}

// ============================================
// SHOW ERROR MESSAGE
// ============================================
function showError(message) {
    showNotification(message, 'error');
}

// ============================================
// SHOW NOTIFICATION
// ============================================
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'error' ? 'rgba(245, 87, 108, 0.9)' : 'rgba(79, 172, 254, 0.9)'};
        color: white;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(20px);
        z-index: 1000;
        animation: slideInRight 0.3s ease-out;
        max-width: 400px;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// Add CSS for notification animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(100px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100px);
        }
    }
`;
document.head.appendChild(style);

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
    // Search input
    elements.searchInput.addEventListener('input', (e) => {
        searchSymptoms(e.target.value);
    });
    
    // Analyze button
    elements.analyzeBtn.addEventListener('click', analyzeSymptoms);
    
    // Reset button
    elements.resetBtn.addEventListener('click', resetAnalysis);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Enter to analyze (if button is enabled)
        if (e.key === 'Enter' && !elements.analyzeBtn.disabled && elements.symptomSection.style.display !== 'none') {
            analyzeSymptoms();
        }
        
        // Escape to reset
        if (e.key === 'Escape' && elements.resultsSection.classList.contains('hidden') === false) {
            resetAnalysis();
        }
    });
}

// ============================================
// INITIALIZE APP ON DOM LOAD
// ============================================
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Make removeSymptom available globally for inline onclick
window.removeSymptom = removeSymptom;

// Log initialization
console.log(`
╔════════════════════════════════════════╗
║   AI SYMPTOM CHECKER                   ║
║   Frontend Application Loaded          ║
╚════════════════════════════════════════╝

API Endpoint: ${API_URL}
Status: Ready
`);
