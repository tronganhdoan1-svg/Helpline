// Journal page (templates/journal.html).
// Entries are saved in the database by the form (POST /process-journal).
// This script only helps while writing: today's date, writing prompts,
// a word count, and an unsent draft kept in this browser until it is saved.

const DRAFT_KEY = 'helpline-journal-draft';

const entryForm = document.getElementById('entryForm');
const todayDate = document.getElementById('todayDate');
const saveStatus = document.getElementById('saveStatus');
const promptText = document.getElementById('promptText');
const promptBtn = document.getElementById('promptBtn');
const entryBody = document.getElementById('entryBody');
const wordCount = document.getElementById('wordCount');
const clearBtn = document.getElementById('clearBtn');

const prompts = [
    "What's taking up the most space in your mind right now?",
    'What do you wish someone understood about today?',
    "What's one small thing that went okay?",
    'If this feeling could talk, what would it say?',
    'What do you need more of this week, and less of?',
    'What would you tell a friend who felt the way you do?',
    "What are you carrying that isn't yours to carry?"
];

let promptIndex = 0;
let draftTimer = null;
let statusTimer = null;

function showStatus(message) {
    saveStatus.textContent = message;
    saveStatus.classList.add('visible');

    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => saveStatus.classList.remove('visible'), 2500);
}

function updateWordCount() {
    const words = entryBody.value.trim().split(/\s+/).filter(Boolean).length;
    wordCount.textContent = `${words} ${words === 1 ? 'word' : 'words'} · up to 5000 characters`;
}

function saveDraft() {
    try {
        localStorage.setItem(DRAFT_KEY, entryBody.value);
        showStatus('Draft kept in this browser');
    } catch (error) {
        // Private browsing can block storage; the draft just isn't kept.
    }
}

function removeDraft() {
    try {
        localStorage.removeItem(DRAFT_KEY);
    } catch (error) {}
}

if (entryForm) {
    todayDate.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
    });

    try {
        entryBody.value = localStorage.getItem(DRAFT_KEY) || '';
    } catch (error) {}
    updateWordCount();

    entryBody.addEventListener('input', () => {
        updateWordCount();
        clearTimeout(draftTimer);
        draftTimer = setTimeout(saveDraft, 600);
    });

    promptBtn.addEventListener('click', () => {
        promptIndex = (promptIndex + 1) % prompts.length;
        promptText.textContent = prompts[promptIndex];
    });

    // First click asks "Clear draft?", a second click within 3 seconds clears it
    clearBtn.addEventListener('click', () => {
        if (clearBtn.dataset.armed === 'true') {
            clearTimeout(draftTimer);
            entryBody.value = '';
            removeDraft();
            updateWordCount();
            clearBtn.dataset.armed = 'false';
            clearBtn.classList.remove('armed');
            clearBtn.textContent = 'Clear';
            entryBody.focus();
            return;
        }

        clearBtn.dataset.armed = 'true';
        clearBtn.classList.add('armed');
        clearBtn.textContent = 'Clear draft?';
        setTimeout(() => {
            clearBtn.dataset.armed = 'false';
            clearBtn.classList.remove('armed');
            clearBtn.textContent = 'Clear';
        }, 3000);
    });

    // The entry is going to the server now, so the draft is no longer needed
    entryForm.addEventListener('submit', () => {
        clearTimeout(draftTimer);
        removeDraft();
    });
}
