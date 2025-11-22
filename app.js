// ========================================
// Content Studio - Production Tracker
// ========================================

// Task Templates
const YOUTUBE_TASKS = [
    'Music Creation',
    'Download Songs',
    'Mixing Tracks',
    'Creating Thumbnail',
    'Creating Video',
    'Upload to Youtube',
    'Publish'
];

const BOOK_TASKS = [
    'Outlining',
    'Writing',
    'Editing',
    'Write Book Blurb',
    'Create Cover',
    'Create Audiobook',
    'Create Audiobook Cover',
    'Upload to Booksprout',
    'Publish to KDP',
    'Publish Audiobook'
];

// Default YouTube Channels
const DEFAULT_CHANNELS = [
    { id: 'deep-house-1', name: 'Deep House #1', colorClass: 'channel-deep-house-1' },
    { id: 'deep-house-2', name: 'Deep House #2', colorClass: 'channel-deep-house-2' },
    { id: 'melodic-progressive', name: 'Melodic Progressive House', colorClass: 'channel-melodic' },
    { id: 'thai-love-songs', name: 'Thai Love Songs', colorClass: 'channel-thai' }
];

// State
let state = {
    channels: [],
    books: [],
    mixes: [],
    currentProject: null
};

// DOM Elements
const youtubeNav = document.getElementById('youtube-nav');
const booksNav = document.getElementById('books-nav');
const taskList = document.getElementById('task-list');
const taskListContainer = document.getElementById('task-list-container');
const welcomeState = document.getElementById('welcome-state');
const currentProjectTitle = document.getElementById('current-project-title');
const currentProjectType = document.getElementById('current-project-type');
const progressRing = document.getElementById('progress-ring');
const totalProjects = document.getElementById('total-projects');
const completedTasks = document.getElementById('completed-tasks');

// Modal Elements - Books
const modalOverlay = document.getElementById('modal-overlay');
const bookTitleInput = document.getElementById('book-title');
const modalClose = document.getElementById('modal-close');
const modalCancel = document.getElementById('modal-cancel');
const modalSave = document.getElementById('modal-save');
const addBookBtn = document.getElementById('add-book-btn');

// Modal Elements - Mixes
const mixModalOverlay = document.getElementById('mix-modal-overlay');
const mixTitleInput = document.getElementById('mix-title');
const mixChannelSelect = document.getElementById('mix-channel');
const mixModalClose = document.getElementById('mix-modal-close');
const mixModalCancel = document.getElementById('mix-modal-cancel');
const mixModalSave = document.getElementById('mix-modal-save');

// Initialize
function init() {
    loadState();
    renderNavigation();
    updateStats();
    setupEventListeners();
}

// Load state from localStorage
function loadState() {
    const savedState = localStorage.getItem('contentStudioState');
    if (savedState) {
        state = JSON.parse(savedState);
    } else {
        // Initialize with default channels
        state.channels = DEFAULT_CHANNELS.map(channel => ({
            ...channel,
            mixes: []
        }));
        saveState();
    }
}

// Save state to localStorage
function saveState() {
    localStorage.setItem('contentStudioState', JSON.stringify(state));
}

// Render Navigation
function renderNavigation() {
    // Render YouTube Channels
    youtubeNav.innerHTML = state.channels.map(channel => {
        const totalMixes = channel.mixes?.length || 0;
        return `
            <li class="nav-item">
                <div class="nav-link" data-type="channel" data-id="${channel.id}">
                    <span class="nav-indicator ${channel.colorClass}"></span>
                    <span class="nav-label">${channel.name}</span>
                    <span class="nav-count">${totalMixes}</span>
                </div>
            </li>
        `;
    }).join('');

    // Add "Add Mix" button after channels
    youtubeNav.innerHTML += `
        <li class="nav-item">
            <button class="add-btn" id="add-mix-btn">
                <span class="add-icon">+</span>
                Add New Mix
            </button>
        </li>
    `;

    // Re-attach mix button listener
    document.getElementById('add-mix-btn')?.addEventListener('click', openMixModal);

    // Render Books
    booksNav.innerHTML = state.books.map(book => `
        <li class="nav-item">
            <div class="nav-link" data-type="book" data-id="${book.id}">
                <span class="nav-indicator channel-book"></span>
                <span class="nav-label">${book.name}</span>
                <button class="delete-btn" data-delete-book="${book.id}" title="Delete book">×</button>
            </div>
        </li>
    `).join('');

    // Add click listeners
    document.querySelectorAll('.nav-link[data-type="channel"]').forEach(link => {
        link.addEventListener('click', () => selectChannel(link.dataset.id));
    });

    document.querySelectorAll('.nav-link[data-type="book"]').forEach(link => {
        link.addEventListener('click', (e) => {
            if (!e.target.classList.contains('delete-btn')) {
                selectBook(link.dataset.id);
            }
        });
    });

    // Add delete listeners for books
    document.querySelectorAll('[data-delete-book]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteBook(btn.dataset.deleteBook);
        });
    });
}

// Select Channel (shows mixes list)
function selectChannel(channelId) {
    const channel = state.channels.find(c => c.id === channelId);
    if (!channel) return;

    state.currentProject = { type: 'channel', id: channelId };

    // Update active state
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    document.querySelector(`.nav-link[data-id="${channelId}"]`)?.classList.add('active');

    // Update header
    currentProjectTitle.textContent = channel.name;
    currentProjectType.textContent = 'YouTube Channel';

    // Show mixes for this channel
    renderChannelMixes(channel);

    welcomeState.style.display = 'none';
    taskListContainer.style.display = 'block';

    updateProgress(channel);
    saveState();
}

// Render channel mixes
function renderChannelMixes(channel) {
    if (!channel.mixes || channel.mixes.length === 0) {
        taskList.innerHTML = `
            <div class="welcome-state" style="padding: 40px;">
                <p>No mixes yet for this channel. Click "Add New Mix" to create one!</p>
            </div>
        `;
        return;
    }

    taskList.innerHTML = channel.mixes.map(mix => {
        const completedCount = mix.tasks.filter(t => t.completed).length;
        const totalCount = mix.tasks.length;
        const percentage = Math.round((completedCount / totalCount) * 100);

        return `
            <div class="task-item mix-item" data-mix-id="${mix.id}" style="cursor: pointer;">
                <div class="task-content">
                    <div class="task-info">
                        <span class="task-label">${mix.name}</span>
                        <span class="task-number">${completedCount}/${totalCount} tasks completed</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="task-status ${percentage === 100 ? 'completed' : 'pending'}">
                            ${percentage === 100 ? 'Complete' : percentage + '%'}
                        </span>
                        <button class="delete-btn" data-delete-mix="${mix.id}" style="opacity: 1;">×</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Add click listeners for mixes
    document.querySelectorAll('.mix-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('delete-btn')) {
                selectMix(item.dataset.mixId);
            }
        });
    });

    // Add delete listeners for mixes
    document.querySelectorAll('[data-delete-mix]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteMix(btn.dataset.deleteMix);
        });
    });
}

// Select Mix (shows tasks)
function selectMix(mixId) {
    let mix = null;
    let channel = null;

    for (const ch of state.channels) {
        const found = ch.mixes?.find(m => m.id === mixId);
        if (found) {
            mix = found;
            channel = ch;
            break;
        }
    }

    if (!mix) return;

    state.currentProject = { type: 'mix', id: mixId, channelId: channel.id };

    // Update header
    currentProjectTitle.textContent = mix.name;
    currentProjectType.textContent = channel.name;

    // Render tasks
    renderTasks(mix);
    updateProgress(mix);
    saveState();
}

// Select Book
function selectBook(bookId) {
    const book = state.books.find(b => b.id === bookId);
    if (!book) return;

    state.currentProject = { type: 'book', id: bookId };

    // Update active state
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    document.querySelector(`.nav-link[data-id="${bookId}"]`)?.classList.add('active');

    // Update header
    currentProjectTitle.textContent = book.name;
    currentProjectType.textContent = 'Book Project';

    // Render tasks
    renderTasks(book);

    welcomeState.style.display = 'none';
    taskListContainer.style.display = 'block';

    updateProgress(book);
    saveState();
}

// Render Tasks
function renderTasks(project) {
    taskList.innerHTML = project.tasks.map((task, index) => `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <label class="task-checkbox">
                <input type="checkbox" ${task.completed ? 'checked' : ''} data-task-index="${index}">
                <span class="checkmark"></span>
            </label>
            <div class="task-content">
                <div class="task-info">
                    <span class="task-number">Step ${index + 1}</span>
                    <span class="task-label">${task.name}</span>
                </div>
                <span class="task-status ${task.completed ? 'completed' : 'pending'}">
                    ${task.completed ? 'Complete' : 'Pending'}
                </span>
            </div>
        </div>
    `).join('');

    // Add back button for mixes
    if (state.currentProject?.type === 'mix') {
        taskList.innerHTML = `
            <button class="btn btn-secondary" id="back-to-channel" style="margin-bottom: 16px;">
                ← Back to Channel
            </button>
        ` + taskList.innerHTML;

        document.getElementById('back-to-channel')?.addEventListener('click', () => {
            selectChannel(state.currentProject.channelId);
        });
    }

    // Add checkbox listeners
    document.querySelectorAll('.task-checkbox input').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            toggleTask(parseInt(e.target.dataset.taskIndex));
        });
    });
}

// Toggle Task
function toggleTask(taskIndex) {
    const { type, id, channelId } = state.currentProject;

    let project;
    if (type === 'book') {
        project = state.books.find(b => b.id === id);
    } else if (type === 'mix') {
        const channel = state.channels.find(c => c.id === channelId);
        project = channel?.mixes?.find(m => m.id === id);
    }

    if (project && project.tasks[taskIndex]) {
        project.tasks[taskIndex].completed = !project.tasks[taskIndex].completed;
        saveState();
        renderTasks(project);
        updateProgress(project);
        updateStats();
    }
}

// Update Progress Ring
function updateProgress(project) {
    let completedCount, totalCount;

    if (project.mixes) {
        // It's a channel - calculate aggregate progress
        completedCount = project.mixes.reduce((sum, mix) =>
            sum + mix.tasks.filter(t => t.completed).length, 0);
        totalCount = project.mixes.reduce((sum, mix) =>
            sum + mix.tasks.length, 0);
    } else {
        // It's a mix or book
        completedCount = project.tasks.filter(t => t.completed).length;
        totalCount = project.tasks.length;
    }

    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const progressBar = progressRing.querySelector('.progress-bar');
    const progressText = progressRing.querySelector('.progress-text');

    progressBar.style.strokeDasharray = `${percentage}, 100`;
    progressText.textContent = `${percentage}%`;

    // Change color based on completion
    if (percentage === 100) {
        progressBar.style.stroke = '#10b981';
    } else {
        progressBar.style.stroke = '#6366f1';
    }
}

// Update Stats
function updateStats() {
    const totalMixes = state.channels.reduce((sum, ch) => sum + (ch.mixes?.length || 0), 0);
    const total = totalMixes + state.books.length;

    let completed = 0;

    // Count completed mixes
    state.channels.forEach(channel => {
        channel.mixes?.forEach(mix => {
            if (mix.tasks.every(t => t.completed)) {
                completed++;
            }
        });
    });

    // Count completed books
    state.books.forEach(book => {
        if (book.tasks.every(t => t.completed)) {
            completed++;
        }
    });

    totalProjects.textContent = total;
    completedTasks.textContent = completed;
}

// Add Book
function addBook(name) {
    const book = {
        id: 'book-' + Date.now(),
        name: name,
        tasks: BOOK_TASKS.map(task => ({ name: task, completed: false }))
    };

    state.books.push(book);
    saveState();
    renderNavigation();
    updateStats();
    selectBook(book.id);
}

// Delete Book
function deleteBook(bookId) {
    if (!confirm('Are you sure you want to delete this book project?')) return;

    state.books = state.books.filter(b => b.id !== bookId);

    if (state.currentProject?.id === bookId) {
        state.currentProject = null;
        welcomeState.style.display = 'flex';
        taskListContainer.style.display = 'none';
        currentProjectTitle.textContent = 'Select a Project';
        currentProjectType.textContent = '';
    }

    saveState();
    renderNavigation();
    updateStats();
}

// Add Mix
function addMix(name, channelId) {
    const channel = state.channels.find(c => c.id === channelId);
    if (!channel) return;

    if (!channel.mixes) {
        channel.mixes = [];
    }

    const mix = {
        id: 'mix-' + Date.now(),
        name: name,
        tasks: YOUTUBE_TASKS.map(task => ({ name: task, completed: false }))
    };

    channel.mixes.push(mix);
    saveState();
    renderNavigation();
    updateStats();
    selectChannel(channelId);
}

// Delete Mix
function deleteMix(mixId) {
    if (!confirm('Are you sure you want to delete this mix?')) return;

    for (const channel of state.channels) {
        if (channel.mixes) {
            const index = channel.mixes.findIndex(m => m.id === mixId);
            if (index > -1) {
                channel.mixes.splice(index, 1);

                if (state.currentProject?.id === mixId) {
                    selectChannel(channel.id);
                } else if (state.currentProject?.type === 'channel') {
                    renderChannelMixes(channel);
                }
                break;
            }
        }
    }

    saveState();
    renderNavigation();
    updateStats();
}

// Modal Functions - Book
function openBookModal() {
    modalOverlay.classList.add('active');
    bookTitleInput.value = '';
    bookTitleInput.focus();
}

function closeBookModal() {
    modalOverlay.classList.remove('active');
}

// Modal Functions - Mix
function openMixModal() {
    mixModalOverlay.classList.add('active');
    mixTitleInput.value = '';
    mixTitleInput.focus();
}

function closeMixModal() {
    mixModalOverlay.classList.remove('active');
}

// Event Listeners
function setupEventListeners() {
    // Book Modal
    addBookBtn.addEventListener('click', openBookModal);
    modalClose.addEventListener('click', closeBookModal);
    modalCancel.addEventListener('click', closeBookModal);
    modalSave.addEventListener('click', () => {
        const name = bookTitleInput.value.trim();
        if (name) {
            addBook(name);
            closeBookModal();
        }
    });
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeBookModal();
    });

    // Mix Modal
    mixModalClose.addEventListener('click', closeMixModal);
    mixModalCancel.addEventListener('click', closeMixModal);
    mixModalSave.addEventListener('click', () => {
        const name = mixTitleInput.value.trim();
        const channelId = mixChannelSelect.value;
        if (name) {
            addMix(name, channelId);
            closeMixModal();
        }
    });
    mixModalOverlay.addEventListener('click', (e) => {
        if (e.target === mixModalOverlay) closeMixModal();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeBookModal();
            closeMixModal();
        }
        if (e.key === 'Enter' && modalOverlay.classList.contains('active')) {
            const name = bookTitleInput.value.trim();
            if (name) {
                addBook(name);
                closeBookModal();
            }
        }
        if (e.key === 'Enter' && mixModalOverlay.classList.contains('active')) {
            const name = mixTitleInput.value.trim();
            const channelId = mixChannelSelect.value;
            if (name) {
                addMix(name, channelId);
                closeMixModal();
            }
        }
    });
}

// Start the app
init();
