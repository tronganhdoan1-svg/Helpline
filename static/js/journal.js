const ENTRIES_KEY = 'helpline-journal-entries';
const DRAFT_KEY = 'helpline-journal-draft';

const entryForm = document.getElementById('entryForm');
const todayDate = document.getElementById('todayDate');
const saveStatus = document.getElementById('saveStatus');
const promptText = document.getElementById('promptText');
const promptBtn = document.getElementById('promptBtn');
const entryTitle = document.getElementById('entryTitle');
const entryBody = document.getElementById('entryBody');
const wordCount = document.getElementById('wordCount');
const clearBtn = document.getElementById('clearBtn');
const entryCount = document.getElementById('entryCount');
const entrySearch = document.getElementById('entrySearch');
const entryList = document.getElementById('entryList');
const entriesEmpty = document.getElementById('entriesEmpty');
const storageNote = document.getElementById('storageNote');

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

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        return false;
    }
}

function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch (error) {
    }
}

let entries = readStorage(ENTRIES_KEY, []);

function saveEntries() {
    if (!writeStorage(ENTRIES_KEY, entries)) {
        storageNote.lastChild.textContent = ' Saved for this visit only.';
    }
}

function countWords(text) {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

function formatEntryDate(timestamp) {
    const date = new Date(timestamp);
    const day = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

    return `${day} · ${time}`;
}

function showStatus(message) {
    saveStatus.textContent = message;
    saveStatus.classList.add('visible');

    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => saveStatus.classList.remove('visible'), 2500);
}

function selectedMood() {
    const checked = entryForm.querySelector('input[name="mood"]:checked');
    return checked ? checked.value : '';
}

function confirmClick(button, confirmLabel, action) {
    if (button.dataset.armed === 'true') {
        action();
        return;
    }

    const originalHTML = button.innerHTML;

    button.dataset.armed = 'true';
    button.classList.add('armed');
    button.textContent = confirmLabel;

    setTimeout(() => {
        if (button.isConnected) {
            button.dataset.armed = 'false';
            button.classList.remove('armed');
            button.innerHTML = originalHTML;
        }
    }, 3000);
}

todayDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
});

function updateWordCount() {
    const words = countWords(entryBody.value);
    wordCount.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
}

function saveDraft() {
    const draft = {
        title: entryTitle.value,
        body: entryBody.value,
        mood: selectedMood()
    };

    if (writeStorage(DRAFT_KEY, draft)) {
        showStatus('Draft saved');
    }
}

function restoreDraft() {
    const draft = readStorage(DRAFT_KEY, null);

    if (!draft) {
        return;
    }

    entryTitle.value = draft.title || '';
    entryBody.value = draft.body || '';

    if (draft.mood) {
        const moodInput = entryForm.querySelector(`input[name="mood"][value="${CSS.escape(draft.mood)}"]`);
        if (moodInput) {
            moodInput.checked = true;
        }
    }

    updateWordCount();
}

function clearEditor() {
    clearTimeout(draftTimer);
    entryForm.reset();
    removeStorage(DRAFT_KEY);
    updateWordCount();
}

entryForm.addEventListener('input', () => {
    updateWordCount();

    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 600);
});

promptBtn.addEventListener('click', () => {
    promptIndex = (promptIndex + 1) % prompts.length;
    promptText.textContent = prompts[promptIndex];
});

clearBtn.addEventListener('click', () => {
    confirmClick(clearBtn, 'Clear draft?', () => {
        clearEditor();
        clearBtn.dataset.armed = 'false';
        clearBtn.classList.remove('armed');
        clearBtn.textContent = 'Clear';
        entryBody.focus();
    });
});

entryForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const body = entryBody.value.trim();

    if (!body) {
        entryBody.focus();
        return;
    }

    entries.unshift({
        id: Date.now().toString(36),
        title: entryTitle.value.trim(),
        body: body,
        mood: selectedMood(),
        createdAt: Date.now()
    });

    saveEntries();
    clearEditor();
    renderEntries();
    showStatus('Entry saved');
});

function buildEntry(entry) {
    const item = document.createElement('li');
    item.className = 'entry';

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'entry-toggle';
    toggle.setAttribute('aria-expanded', 'false');

    const top = document.createElement('span');
    top.className = 'entry-top';

    const name = document.createElement('span');
    name.className = 'entry-name';
    name.textContent = entry.title || entry.body.split('\n')[0].slice(0, 60);
    top.append(name);

    if (entry.mood) {
        const mood = document.createElement('span');
        mood.className = 'mood-tag';
        mood.textContent = entry.mood;
        top.append(mood);
    }

    const date = document.createElement('span');
    date.className = 'entry-date';
    date.textContent = formatEntryDate(entry.createdAt);

    const excerpt = document.createElement('span');
    excerpt.className = 'entry-excerpt';
    excerpt.textContent = entry.body;

    toggle.append(top, date, excerpt);

    const full = document.createElement('div');
    full.className = 'entry-full';
    full.hidden = true;

    const text = document.createElement('p');
    text.className = 'entry-text';
    text.textContent = entry.body;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.innerHTML = '<span class="icon icon-trash"></span>Delete';

    full.append(text, deleteBtn);
    item.append(toggle, full);

    toggle.addEventListener('click', () => {
        const isOpen = toggle.getAttribute('aria-expanded') === 'true';

        toggle.setAttribute('aria-expanded', String(!isOpen));
        full.hidden = isOpen;
        item.classList.toggle('open', !isOpen);
    });

    deleteBtn.addEventListener('click', () => {
        confirmClick(deleteBtn, 'Delete for good?', () => {
            entries = entries.filter((saved) => saved.id !== entry.id);
            saveEntries();
            renderEntries();
            showStatus('Entry deleted');
        });
    });

    return item;
}

function renderEntries() {
    const query = entrySearch.value.trim().toLowerCase();
    const matches = entries.filter((entry) => {
        return `${entry.title} ${entry.body} ${entry.mood}`.toLowerCase().includes(query);
    });

    entryList.replaceChildren(...matches.map(buildEntry));
    entryCount.textContent = entries.length;

    if (entries.length === 0) {
        entriesEmpty.textContent = 'Nothing here yet. Your first entry will show up here.';
        entriesEmpty.hidden = false;
    } else if (matches.length === 0) {
        entriesEmpty.textContent = 'No entries match your search.';
        entriesEmpty.hidden = false;
    } else {
        entriesEmpty.hidden = true;
    }
}

entrySearch.addEventListener('input', renderEntries);

restoreDraft();
renderEntries();
