// FutureMe Frontend Application Logic - Professional Career Mentor

// DOM Elements
const setupCard = document.getElementById('setup-card');
const loadingCard = document.getElementById('loading-card');
const dashboardContainer = document.getElementById('dashboard-container');

const startBtn = document.getElementById('start-btn');
const sendBtn = document.getElementById('send-btn');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');
const loadingText = document.getElementById('loading-text');

// Profile DOM Elements
const profileIdentityTitle = document.getElementById('profile-identity-title');
const profileMantra = document.getElementById('profile-mantra');
const profileMessage = document.getElementById('profile-message');
const profileMoves = document.getElementById('profile-moves');
const profileHabit = document.getElementById('profile-habit');
const profileWarning = document.getElementById('profile-warning');
const chatTitle = document.getElementById('chat-title');

// Action Buttons
const copyBtn = document.getElementById('copy-btn');
const resetBtn = document.getElementById('reset-btn');

// State variables
let userProfile = {
    name: '',
    age: '',
    goal: '',
    struggle: '',
    oneYearVision: '',
    tone: ''
};

let chatHistory = [];
let isGenerating = false;
let isChatting = false;

// 1. Toast Notification Helper
function showToast(message, isError = false) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${isError ? 'error' : ''}`;
    
    // Add icon based on error
    const icon = isError ? '⚠️' : '✨';
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    // Smooth transition out
    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 4000);
}

// 2. Validate Setup Form Fields
function validateForm() {
    const name = document.getElementById('username').value.trim();
    const age = document.getElementById('userage').value.trim();
    const goal = document.getElementById('usergoal').value.trim();
    const struggle = document.getElementById('userstruggle').value.trim();
    const vision = document.getElementById('uservision').value.trim();
    const tone = document.getElementById('usertone').value;

    if (!name) return { valid: false, message: 'Please enter your name.' };
    if (!age) return { valid: false, message: 'Please enter your age.' };
    if (isNaN(age) || parseInt(age) <= 0 || parseInt(age) > 120) return { valid: false, message: 'Please enter a valid age (1-120).' };
    if (!goal) return { valid: false, message: 'Please enter your dream / goal.' };
    if (!struggle) return { valid: false, message: 'Please enter your current struggle.' };
    if (!vision) return { valid: false, message: 'Please enter your one-year vision.' };
    
    return {
        valid: true,
        data: { name, age, goal, struggle, oneYearVision: vision, tone }
    };
}

// 3. Initiate Connection & Generate Profile
startBtn.addEventListener('click', async () => {
    if (isGenerating) return;

    const validation = validateForm();
    if (!validation.valid) {
        showToast(validation.message, true);
        return;
    }

    userProfile = validation.data;
    isGenerating = true;
    startBtn.disabled = true;

    // Transition to loading screen
    setupCard.classList.add('hidden');
    loadingCard.classList.remove('hidden');

    // Professional analysis phase-based loading states
    const phases = [
        { text: "Analyzing profile variables...", progress: "25%" },
        { text: "Structuring goal milestones...", progress: "50%" },
        { text: "Evaluating challenges & blockers...", progress: "75%" },
        { text: "Formulating tailored advice...", progress: "90%" }
    ];
    
    let phaseIdx = 0;
    const progressBarFill = document.getElementById('progress-bar-fill');
    if (progressBarFill) progressBarFill.style.width = '10%';

    const interval = setInterval(() => {
        if (phaseIdx < phases.length) {
            loadingText.innerText = phases[phaseIdx].text;
            if (progressBarFill) progressBarFill.style.width = phases[phaseIdx].progress;
            phaseIdx++;
        }
    }, 900);

    try {
        // API call to generate profile
        const response = await fetch('/api/generate-futureme', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userProfile)
        });

        const result = await response.json();
        
        clearInterval(interval);

        if (!response.ok || !result.success) {
            throw new Error(result.error || 'Roadmap generation failed.');
        }

        if (progressBarFill) progressBarFill.style.width = '100%';

        // Populate Dashboard UI
        populateDashboard(result.data);

        // Success transition
        setTimeout(() => {
            loadingCard.classList.add('hidden');
            dashboardContainer.classList.remove('hidden');
            showToast('Growth roadmap generated successfully.');
            isGenerating = false;
            startBtn.disabled = false;
        }, 800);

    } catch (error) {
        clearInterval(interval);
        console.error(error);
        loadingCard.classList.add('hidden');
        setupCard.classList.remove('hidden');
        showToast(error.message || 'Mentor analysis failed. Please try again.', true);
        isGenerating = false;
        startBtn.disabled = false;
    }
});

// 4. Populate Dashboard Layout with Data
function populateDashboard(data) {
    // 1. Set titles and text content
    profileIdentityTitle.innerText = data.futureIdentity || `${userProfile.name}'s Growth Profile`;
    profileMantra.innerText = data.mantra ? `"${data.mantra}"` : '"Focus on consistent execution."';
    profileMessage.innerText = data.message || '';
    profileHabit.innerText = data.habit || '';
    profileWarning.innerText = data.warning || '';
    
    // 2. Format Next Moves list
    profileMoves.innerHTML = '';
    if (Array.isArray(data.nextMoves)) {
        data.nextMoves.forEach(move => {
            const li = document.createElement('li');
            li.innerText = move;
            profileMoves.appendChild(li);
        });
    }

    // 3. Customize Chat Title
    chatTitle.innerText = `Advisor for ${userProfile.name}`;

    // 4. Clear chat history and append first system message
    chatMessages.innerHTML = '';
    chatHistory = [];
    
    // The message is the initial entry in the chat log
    appendMessage(data.message, 'future');
    
    // Record it in history
    chatHistory.push({
        role: 'futureme',
        message: data.message
    });
}

// 5. Chat Mechanics
function appendMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', sender);
    msgDiv.innerText = text;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Show/Hide typing indicator bubble
function toggleTypingIndicator(show) {
    const existing = document.getElementById('typing-indicator-bubble');
    if (show && !existing) {
        const bubble = document.createElement('div');
        bubble.id = 'typing-indicator-bubble';
        bubble.classList.add('message', 'future');
        bubble.innerHTML = `
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        chatMessages.appendChild(bubble);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    } else if (!show && existing) {
        existing.remove();
    }
}

async function handleUserSend() {
    const query = chatInput.value.trim();
    if (!query || isChatting) return;

    // Append user message to logs and history
    appendMessage(query, 'user');
    chatInput.value = '';
    
    chatHistory.push({
        role: 'user',
        message: query
    });

    isChatting = true;
    chatInput.disabled = true;
    sendBtn.disabled = true;
    
    // Show typing indicator
    toggleTypingIndicator(true);

    try {
        const response = await fetch('/api/chat-futureme', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userProfile,
                chatHistory,
                question: query
            })
        });

        const result = await response.json();
        
        toggleTypingIndicator(false);

        if (!response.ok || !result.success) {
            throw new Error(result.error || 'Connection to mentor model failed.');
        }

        // Append FutureMe's reply
        appendMessage(result.reply, 'future');
        
        // Add reply to history state
        chatHistory.push({
            role: 'futureme',
            message: result.reply
        });

    } catch (error) {
        toggleTypingIndicator(false);
        console.error(error);
        showToast(error.message || 'Mentor model failed to respond. Try again.', true);
        
        // Remove last user message from history to keep it synced on retry
        chatHistory.pop();
    } finally {
        isChatting = false;
        chatInput.disabled = false;
        sendBtn.disabled = false;
        chatInput.focus();
    }
}

// 6. Action Button Event Listeners
sendBtn.addEventListener('click', handleUserSend);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleUserSend();
});

// Reset session / start over
resetBtn.addEventListener('click', () => {
    // Clear forms and reset DOM classes
    document.getElementById('username').value = '';
    document.getElementById('userage').value = '';
    document.getElementById('usergoal').value = '';
    document.getElementById('userstruggle').value = '';
    document.getElementById('uservision').value = '';
    
    dashboardContainer.classList.add('hidden');
    setupCard.classList.remove('hidden');
    
    chatMessages.innerHTML = '';
    chatHistory = [];
    showToast('Roadmap session reset.');
});

// Copy results to clipboard
copyBtn.addEventListener('click', () => {
    try {
        const identity = profileIdentityTitle.innerText;
        const mantra = profileMantra.innerText;
        const message = profileMessage.innerText;
        const habit = profileHabit.innerText;
        const warning = profileWarning.innerText;
        
        const moves = Array.from(profileMoves.querySelectorAll('li'))
            .map((li, index) => `${index + 1}. ${li.innerText}`)
            .join('\n');

        const shareTemplate = `🔮 Growth Roadmap: ${identity} 🔮
---------------------------
Guiding Principle: ${mantra}
Key Habit: ${habit}
Risk Mitigation: ${warning}

Strategic Next Steps:
${moves}

Executive Advice:
"${message}"
---------------------------
Generated via FutureMe AI Mentor.`;

        navigator.clipboard.writeText(shareTemplate).then(() => {
            showToast('Growth roadmap copied to clipboard!');
        }).catch((err) => {
            console.error('Clipboard write failed:', err);
            // Fallback for older browsers
            const textarea = document.createElement('textarea');
            textarea.value = shareTemplate;
            textarea.style.position = 'fixed'; // Avoid scrolling to bottom
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            textarea.remove();
            showToast('Growth roadmap copied to clipboard!');
        });
    } catch (e) {
        console.error(e);
        showToast('Could not copy roadmap details.', true);
    }
});
