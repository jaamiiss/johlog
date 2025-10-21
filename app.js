// Job Hunt Log - Application JavaScript
// ======================================

// Constants
const CONSTANTS = {
    ITEMS_PER_PAGE: 15,
    TOAST_DURATION: 4000,
    STATUS_ORDER: { 'none': 0, 'Applied': 1, 'Interview': 2, 'Rejected': 3, 'Offer': 4, 'Accepted': 5 },
    API_ENDPOINTS: {
        JOBS: '/api/jobs',
        JOB_BY_ID: (id) => `/api/jobs/${id}`
    },
    SELECTORS: {
        JOBS_LIST: '#jobs-list',
        EMPTY_STATE: '#empty-state',
        TABLE_LOADING: '#table-loading',
        FORM_CONTAINER: '#form-container',
        SEARCH_INPUT: '#search-input',
        PAGINATION_INFO: '#pagination-info',
        SIMPLE_PAGINATION: '#simple-pagination',
        PREV_PAGE: '#prev-page',
        NEXT_PAGE: '#next-page',
        TOTAL_COUNT: '#total-count',
        INTERVIEW_COUNT: '#interview-count',
        OFFER_COUNT: '#offer-count',
        TOAST_CONTAINER: '#toast-container'
    }
};

// SVG Icons Constants
const ICONS = {
    FAVORITE_FILLED: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"></polygon></svg>',
    FAVORITE_OUTLINE: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"></polygon></svg>',
    URL_BUTTON: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15,3 21,3 21,9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>',
    EDIT_BUTTON: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    DELETE_BUTTON: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"></polyline><path d="m19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>',
    SPINNER: '<span class="spinner spinner-sm"></span>'
};

// Global Variables
let currentSort = { column: null, direction: 'asc' };
let allJobs = [];
let filteredJobs = [];
let currentPage = 1;
let totalPages = 1;

// Prevent redeclaration errors with HTMX
if (typeof window.itemsPerPage === 'undefined') {
    window.itemsPerPage = CONSTANTS.ITEMS_PER_PAGE;
}
const itemsPerPage = window.itemsPerPage;

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    loadJobs();
    initializeDarkMode();
    initializeKeyboardShortcuts();
    checkDemoMode();
});

// Check if running in demo mode
async function checkDemoMode() {
    try {
        const response = await fetch('/api/demo-status');
        const data = await response.json();
        
        if (data.demoMode) {
            const demoIndicator = document.getElementById('demo-indicator');
            if (demoIndicator) {
                demoIndicator.style.display = 'flex';
            }
            
            // Show demo toast
            showToast('info', 'Demo Mode', data.message);
        }
    } catch (error) {
        console.log('Demo mode check failed:', error);
    }
}

// ======================================
// DARK MODE FUNCTIONS
// ======================================

function initializeDarkMode() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateDarkModeIcons(savedTheme);
}

function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Add active state for animation
    const toggleButton = document.querySelector('.dark-mode-toggle');
    if (toggleButton) {
        toggleButton.classList.add('active');
        
        // Remove active state after animation
        setTimeout(() => {
            toggleButton.classList.remove('active');
        }, 2000);
    }
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateDarkModeIcons(newTheme);
    
    showToast('success', 'Theme Changed', `Switched to ${newTheme} mode`);
}

function updateDarkModeIcons(theme) {
    const sunIcon = document.querySelector('.sun-icon');
    const moonIcon = document.querySelector('.moon-icon');
    
    if (theme === 'dark') {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
    } else {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
    }
}

// ======================================
// KEYBOARD SHORTCUTS
// ======================================

function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', function(event) {
        // Ctrl+D for dark mode toggle
        if (event.ctrlKey && event.key === 'd') {
            event.preventDefault();
            toggleDarkMode();
        }
        
        // Ctrl+N for new job
        if (event.ctrlKey && event.key === 'n') {
            event.preventDefault();
            document.querySelector('button[hx-get="/job-form"]').click();
        }
        
        // Escape to close forms (only if not pressing control keys)
        if (event.key === 'Escape' && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const formContainer = document.getElementById('form-container');
            if (formContainer.innerHTML.trim() !== '') {
                formContainer.innerHTML = '';
                showToast('info', 'Cancelled', 'Form closed');
            }
        }
        
        // Ctrl+R for refresh
        if (event.ctrlKey && event.key === 'r') {
            event.preventDefault();
            loadJobs();
        }
    });
}

// ======================================
// TOAST NOTIFICATIONS
// ======================================

function showToast(type, title, message, duration = 4000) {
    const container = document.getElementById('toast-container');
    const toastId = 'toast-' + Date.now();
    
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = `toast ${type}`;
    
    const icon = getToastIcon(type);
    
    toast.innerHTML = `
        <button class="toast-close" onclick="hideToast('${toastId}')">&times;</button>
        <div class="toast-header">
            <div class="toast-icon" style="color: ${getToastColor(type)}">
                ${icon}
            </div>
            <div class="toast-title">${title}</div>
        </div>
        <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Auto hide
    setTimeout(() => hideToast(toastId), duration);
}

function hideToast(toastId) {
    const toast = document.getElementById(toastId);
    if (toast) {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }
}

function getToastIcon(type) {
    const icons = {
        success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"></polyline></svg>',
        error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
        warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>'
    };
    return icons[type] || icons.info;
}

function getToastColor(type) {
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        info: '#3b82f6',
        warning: '#f59e0b'
    };
    return colors[type] || colors.info;
}

// ======================================
// UTILITY FUNCTIONS
// ======================================

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Convert formatted date back to YYYY-MM-DD for input fields
function parseFormattedDate(formattedDate) {
    if (!formattedDate || formattedDate === 'N/A') return '';
    
    try {
        const date = new Date(formattedDate);
        if (isNaN(date.getTime())) return '';
        
        // Return in YYYY-MM-DD format for HTML date input
        return date.toISOString().split('T')[0];
    } catch (error) {
        console.warn('Error parsing date:', formattedDate, error);
        return '';
    }
}

function sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    return input.trim().replace(/[<>]/g, '');
}

function validateJobData(jobData) {
    const errors = [];
    
    if (!jobData.company || jobData.company.trim().length === 0) {
        errors.push('Company name is required');
    }
    
    if (!jobData.position || jobData.position.trim().length === 0) {
        errors.push('Position is required');
    }
    
    if (jobData.company && jobData.company.length > 100) {
        errors.push('Company name is too long (max 100 characters)');
    }
    
    if (jobData.position && jobData.position.length > 100) {
        errors.push('Position is too long (max 100 characters)');
    }
    
    if (jobData.jobUrl && !isValidUrl(jobData.jobUrl)) {
        errors.push('Please enter a valid URL');
    }
    
    return errors;
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function handleError(error, context = 'Operation') {
    console.error(`Error in ${context}:`, error);
    const message = error.message || 'An unexpected error occurred';
    showToast('error', `${context} Failed`, message);
}

// ======================================
// SEARCH & FILTERING
// ======================================

function handleSearch() {
    const searchInput = document.querySelector(CONSTANTS.SELECTORS.SEARCH_INPUT);
    const searchTerm = sanitizeInput(searchInput.value).toLowerCase();
    
    if (searchTerm === '') {
        filteredJobs = [...allJobs];
    } else {
        filteredJobs = allJobs.filter(job => 
            job.company.toLowerCase().includes(searchTerm) ||
            job.position.toLowerCase().includes(searchTerm) ||
            job.status.toLowerCase().includes(searchTerm) ||
            (job.platform && job.platform.toLowerCase().includes(searchTerm)) ||
            (job.notes && job.notes.toLowerCase().includes(searchTerm))
        );
    }
    
    currentPage = 1; // Reset to first page
    updatePagination();
    renderCurrentPage();
}

function clearSearch() {
    const searchInput = document.querySelector(CONSTANTS.SELECTORS.SEARCH_INPUT);
    searchInput.value = '';
    handleSearch();
}

// ======================================
// PAGINATION
// ======================================

function updatePagination() {
    totalPages = Math.ceil(filteredJobs.length / itemsPerPage);
    const simplePagination = document.querySelector(CONSTANTS.SELECTORS.SIMPLE_PAGINATION);
    const paginationInfo = document.querySelector(CONSTANTS.SELECTORS.PAGINATION_INFO);
    
    if (totalPages <= 1) {
        simplePagination.style.display = 'none';
    } else {
        simplePagination.style.display = 'flex';
    }
    
    // Update pagination info
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, filteredJobs.length);
    if (paginationInfo) {
        paginationInfo.textContent = `Showing ${startItem}-${endItem} of ${filteredJobs.length} jobs`;
    }
    
    // Update pagination buttons
    const prevButton = document.querySelector(CONSTANTS.SELECTORS.PREV_PAGE);
    const nextButton = document.querySelector(CONSTANTS.SELECTORS.NEXT_PAGE);
    if (prevButton) prevButton.disabled = currentPage === 1;
    if (nextButton) nextButton.disabled = currentPage === totalPages;
}

function goToPage(page) {
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        updatePagination();
        renderCurrentPage();
    }
}

function renderCurrentPage() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const jobsToShow = filteredJobs.slice(startIndex, endIndex);
    
    renderJobs(jobsToShow);
}

// ======================================
// SORTING
// ======================================

function applySort(column, direction) {
    // Update header classes
    document.querySelectorAll('th.sortable').forEach(th => {
        th.classList.remove('asc', 'desc');
    });
    
    const clickedHeader = document.querySelector(`th[onclick="sortTable('${column}')"]`);
    if (clickedHeader) {
        clickedHeader.classList.add(direction);
    }

    // Sort the jobs array
    allJobs.sort((a, b) => {
        let aVal = a[column];
        let bVal = b[column];

        // Handle different data types
        if (column === 'dateApplied') {
            aVal = aVal ? new Date(aVal).getTime() : 0;
            bVal = bVal ? new Date(bVal).getTime() : 0;
        } else if (column === 'status') {
            // Custom status order
            aVal = CONSTANTS.STATUS_ORDER[aVal] || 0;
            bVal = CONSTANTS.STATUS_ORDER[bVal] || 0;
        } else if (column === 'favorite') {
            // Boolean comparison - favorites first (true = 1, false = 0)
            aVal = aVal ? 1 : 0;
            bVal = bVal ? 1 : 0;
        } else {
            // String comparison
            aVal = (aVal || '').toString().toLowerCase();
            bVal = (bVal || '').toString().toLowerCase();
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    // Update filtered jobs and re-render with pagination
    filteredJobs = [...allJobs];
    updatePagination();
    renderCurrentPage();
}

function sortTable(column) {
    // Toggle direction if same column, otherwise start with asc
    if (currentSort.column === column) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.direction = 'asc';
    }
    currentSort.column = column;

    // Apply the sort
    applySort(column, currentSort.direction);
}

// ======================================
// JOB MANAGEMENT
// ======================================

function loadJobs() {
    const refreshButton = document.querySelector('button[onclick="loadJobs()"]');
    const tableLoading = document.querySelector(CONSTANTS.SELECTORS.TABLE_LOADING);
    
    // Show loading states
    if (refreshButton) {
        refreshButton.classList.add('loading');
        refreshButton.disabled = true;
    }
    if (tableLoading) {
        tableLoading.style.display = 'flex';
    }
    
    fetch(CONSTANTS.API_ENDPOINTS.JOBS)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(jobs => {
            // Store jobs for sorting
            allJobs = jobs;
            filteredJobs = [...jobs]; // Initialize filtered jobs
            
            // Apply current sort if any (without toggling direction)
            if (currentSort.column) {
                applySort(currentSort.column, currentSort.direction);
            } else {
                // Default sort: favorites first, then by creation date
                applySort('favorite', 'desc');
            }
            
            // Update pagination and render
            updatePagination();
            renderCurrentPage();
            updateStats(jobs);
            
            // Hide loading states
            if (refreshButton) {
                refreshButton.classList.remove('loading');
                refreshButton.disabled = false;
            }
            if (tableLoading) {
                tableLoading.style.display = 'none';
            }
        })
        .catch(error => {
            handleError(error, 'Loading Jobs');
            
            // Hide loading states on error
            if (refreshButton) {
                refreshButton.classList.remove('loading');
                refreshButton.disabled = false;
            }
            if (tableLoading) {
                tableLoading.style.display = 'none';
            }
        });
}

function renderJobs(jobs) {
    const jobsList = document.querySelector(CONSTANTS.SELECTORS.JOBS_LIST);
    const emptyState = document.querySelector(CONSTANTS.SELECTORS.EMPTY_STATE);
    
    if (jobs.length === 0) {
        if (jobsList) jobsList.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
    } else {
        if (emptyState) emptyState.style.display = 'none';
        if (jobsList) {
            jobsList.innerHTML = jobs.map(job => `
                <tr role="row">
                    <td role="cell">${sanitizeInput(job.company)}</td>
                    <td role="cell">${sanitizeInput(job.position)}</td>
                    <td role="cell"><span class="status-badge status-${job.status.toLowerCase()}">${sanitizeInput(job.status)}</span></td>
                    <td role="cell">${sanitizeInput(job.platform || '')}</td>
                    <td role="cell">${sanitizeInput(job.notes || '')}</td>
                    <td role="cell">${formatDate(job.dateApplied)}</td>
                    <td role="cell">
                        <button onclick="toggleFavorite(${job.id}, ${job.favorite})" class="favorite-btn" title="${job.favorite ? 'Remove from favorites' : 'Add to favorites'}" aria-label="${job.favorite ? 'Remove from favorites' : 'Add to favorites'}">
                            ${job.favorite ? ICONS.FAVORITE_FILLED : ICONS.FAVORITE_OUTLINE}
                        </button>
                    </td>
                    <td role="cell">
                        ${job.jobUrl ? 
                            `<button onclick="window.open('${sanitizeInput(job.jobUrl)}', '_blank')" class="url-btn" title="View Job URL" aria-label="View job URL">
                                ${ICONS.URL_BUTTON}
                            </button>` : ''
                        }
                        <button onclick="editJob(${job.id})" class="edit-btn" title="Edit Job" aria-label="Edit job">
                            ${ICONS.EDIT_BUTTON}
                        </button>
                        <button onclick="deleteJob(${job.id})" class="delete-btn" title="Delete Job" aria-label="Delete job">
                            ${ICONS.DELETE_BUTTON}
                        </button>
                    </td>
                </tr>
            `).join('');
        }
    }
    
    updateStats(jobs);
}

function toggleFavorite(jobId, currentFavorite) {
    const button = document.querySelector(`button[onclick="toggleFavorite(${jobId}, ${currentFavorite})"]`);
    const originalContent = button.innerHTML;
    
    button.classList.add('loading');
    button.innerHTML = '<span class="spinner spinner-sm"></span>';
    
    fetch(`/api/jobs/${jobId}/favorite`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            favorite: !currentFavorite
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(() => {
        const action = !currentFavorite ? 'added to' : 'removed from';
        showToast('success', 'Favorite Updated', `Job ${action} favorites`);
        loadJobs();
    })
    .catch(error => {
        console.error('Error toggling favorite:', error);
        showToast('error', 'Update Failed', 'Failed to update favorite status');
        button.classList.remove('loading');
        button.innerHTML = originalContent;
    });
}

function deleteJob(jobId) {
    // Find the job details for confirmation
    const job = allJobs.find(j => j.id === jobId);
    const jobName = job ? `${job.company} - ${job.position}` : 'this job';
    
    // Show confirmation dialog
    if (!confirm(`Are you sure you want to delete "${jobName}"?\n\nThis action cannot be undone.`)) {
        return;
    }
    
    const button = document.querySelector(`button[onclick="deleteJob(${jobId})"]`);
    const originalContent = button.innerHTML;
    
    button.innerHTML = '<span class="spinner spinner-sm"></span>';
    button.disabled = true;
    
    fetch(`/api/jobs/${jobId}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        showToast('success', 'Job Deleted', `"${jobName}" has been permanently deleted.`);
        loadJobs();
    })
    .catch(error => {
        console.error('Error deleting job:', error);
        showToast('error', 'Delete Failed', `Failed to delete "${jobName}". Please try again.`);
        button.innerHTML = originalContent;
        button.disabled = false;
    });
}

function editJob(jobId) {
    // Get job data from the current table
    const row = document.querySelector(`button[onclick="editJob(${jobId})"]`).closest('tr');
    const cells = row.querySelectorAll('td');
    
    // Extract job URL from the URL button's onclick attribute
    const urlButton = cells[7].querySelector('.url-btn');
    let jobUrl = '';
    if (urlButton) {
        const onclickAttr = urlButton.getAttribute('onclick');
        if (onclickAttr) {
            const urlMatch = onclickAttr.match(/window\.open\('([^']+)'/);
            if (urlMatch) {
                jobUrl = urlMatch[1];
            }
        }
    }
    
    // Extract data from table cells
    const job = {
        id: jobId,
        company: cells[0].textContent.trim(),
        position: cells[1].textContent.trim(),
        status: cells[2].querySelector('.status-badge').textContent.trim(),
        platform: cells[3].textContent.trim(),
        notes: cells[4].textContent.trim(),
        dateApplied: parseFormattedDate(cells[5].textContent.trim()),
        favorite: cells[6].querySelector('.favorite-btn svg[fill="currentColor"]') !== null,
        jobUrl: jobUrl
    };
    
    if (job) {
        // Create edit form
        const editForm = `
            <form onsubmit="updateJob(event, ${jobId})" class="job-form">
                <div class="form-group">
                    <label for="company"><strong>Company</strong></label>
                    <input type="text" id="company" name="company" value="${job.company}" placeholder="e.g., Google, Microsoft, Apple" required>
                </div>
                <div class="form-group">
                    <label for="position"><strong>Position</strong></label>
                    <input type="text" id="position" name="position" value="${job.position}" placeholder="e.g., Software Engineer, Product Manager" required>
                </div>
                <div class="form-group">
                    <label for="status"><strong>Status</strong></label>
                    <select id="status" name="status">
                        <option value="none" ${job.status === 'none' ? 'selected' : ''}>None</option>
                        <option value="Applied" ${job.status === 'Applied' ? 'selected' : ''}>Applied</option>
                        <option value="Interview" ${job.status === 'Interview' ? 'selected' : ''}>Interview</option>
                        <option value="Rejected" ${job.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                        <option value="Offer" ${job.status === 'Offer' ? 'selected' : ''}>Offer</option>
                        <option value="Accepted" ${job.status === 'Accepted' ? 'selected' : ''}>Accepted</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="dateApplied"><strong>Date Applied</strong></label>
                    <input type="date" id="dateApplied" name="dateApplied" value="${job.dateApplied}">
                </div>
                <div class="form-group">
                    <label for="jobUrl"><strong>Job URL</strong></label>
                    <input type="url" id="jobUrl" name="jobUrl" value="${job.jobUrl || ''}" placeholder="https://company.com/careers/job-123">
                </div>
                <div class="form-group">
                    <label for="platform"><strong>Platform</strong></label>
                    <select id="platform" name="platform">
                        <option value="">Select Platform</option>
                        <option value="LinkedIn" ${job.platform === 'LinkedIn' ? 'selected' : ''}>LinkedIn</option>
                        <option value="Indeed" ${job.platform === 'Indeed' ? 'selected' : ''}>Indeed</option>
                        <option value="Company Website" ${job.platform === 'Company Website' ? 'selected' : ''}>Company Website</option>
                        <option value="AngelList" ${job.platform === 'AngelList' ? 'selected' : ''}>AngelList</option>
                        <option value="Glassdoor" ${job.platform === 'Glassdoor' ? 'selected' : ''}>Glassdoor</option>
                        <option value="ZipRecruiter" ${job.platform === 'ZipRecruiter' ? 'selected' : ''}>ZipRecruiter</option>
                        <option value="Dice" ${job.platform === 'Dice' ? 'selected' : ''}>Dice</option>
                        <option value="Monster" ${job.platform === 'Monster' ? 'selected' : ''}>Monster</option>
                        <option value="Other" ${job.platform === 'Other' ? 'selected' : ''}>Other</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="notes"><strong>Notes</strong></label>
                    <textarea id="notes" name="notes" rows="3" placeholder="Remote work, $120k salary, Great team culture, React/Node.js stack">${job.notes || ''}</textarea>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="favorite" name="favorite" value="true" ${job.favorite ? 'checked' : ''}> Mark as Favorite
                    </label>
                </div>
                <div class="form-group">
                    <button type="submit" class="btn btn-primary">
                        <span class="btn-text">Update Job</span>
                    </button>
                    <button type="button" onclick="loadJobs()" class="btn btn-secondary">
                        <span class="btn-text">Cancel</span>
                    </button>
                </div>
            </form>
        `;
        
        // Replace the row with the edit form
        const editRow = document.querySelector(`button[onclick="editJob(${jobId})"]`).closest('tr');
        editRow.innerHTML = `<td colspan="8">${editForm}</td>`;
    }
}

function updateJob(event, jobId) {
    event.preventDefault();
    
    const form = event.target;
    const submitButton = form.querySelector('button[type="submit"]');
    const originalContent = submitButton.innerHTML;
    
    submitButton.classList.add('loading');
    submitButton.innerHTML = ICONS.SPINNER + ' Updating...';
    
    const formData = new FormData(form);
    const jobData = {
        company: sanitizeInput(formData.get('company')),
        position: sanitizeInput(formData.get('position')),
        status: sanitizeInput(formData.get('status')),
        dateApplied: sanitizeInput(formData.get('dateApplied')),
        jobUrl: sanitizeInput(formData.get('jobUrl')),
        platform: sanitizeInput(formData.get('platform')),
        notes: sanitizeInput(formData.get('notes')),
        favorite: formData.get('favorite') === 'true'
    };
    
    // Validate job data
    const validationErrors = validateJobData(jobData);
    if (validationErrors.length > 0) {
        showToast('error', 'Validation Failed', validationErrors.join(', '));
        submitButton.classList.remove('loading');
        submitButton.innerHTML = originalContent;
        return;
    }
    
    fetch(CONSTANTS.API_ENDPOINTS.JOB_BY_ID(jobId), {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(jobData)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(() => {
        showToast('success', 'Job Updated', `${jobData.company} - ${jobData.position} has been updated successfully.`);
        loadJobs();
    })
    .catch(error => {
        handleError(error, 'Update Job');
        submitButton.classList.remove('loading');
        submitButton.innerHTML = originalContent;
    });
}

// ======================================
// STATISTICS
// ======================================

function updateStats(jobs) {
    // Use allJobs for statistics, not just current page
    const appliedCount = allJobs.filter(job => job.status === 'Applied').length;
    const interviewCount = allJobs.filter(job => job.status === 'Interview').length;
    const offerCount = allJobs.filter(job => job.status === 'Offer' || job.status === 'Accepted').length;

    const totalCountEl = document.querySelector(CONSTANTS.SELECTORS.TOTAL_COUNT);
    const interviewCountEl = document.querySelector(CONSTANTS.SELECTORS.INTERVIEW_COUNT);
    const offerCountEl = document.querySelector(CONSTANTS.SELECTORS.OFFER_COUNT);
    
    if (totalCountEl) totalCountEl.textContent = appliedCount;
    if (interviewCountEl) interviewCountEl.textContent = interviewCount;
    if (offerCountEl) offerCountEl.textContent = offerCount;
}

// ======================================
// HTMX EVENT LISTENERS
// ======================================

// Wait for DOM to be ready before adding event listeners
document.addEventListener('DOMContentLoaded', function() {
    if (document.body) {
        // Listen for HTMX requests
        document.body.addEventListener('htmx:beforeRequest', function(event) {
            const form = event.target;
            if (form.classList.contains('job-form')) {
                // Add loading state to the form
                form.classList.add('loading');
                
                // Disable submit button and show spinner
                const submitButton = form.querySelector('button[type="submit"]');
                if (submitButton) {
                    submitButton.classList.add('loading');
                    submitButton.disabled = true;
                    
                    // Store original content and show loading state
                    if (!submitButton.dataset.originalContent) {
                        submitButton.dataset.originalContent = submitButton.innerHTML;
                    }
                    submitButton.innerHTML = '<span class="spinner spinner-sm"></span> Processing...';
                }
            }
        });
        
        document.body.addEventListener('htmx:afterRequest', function(event) {
            const form = event.target;
            if (form.classList.contains('job-form')) {
                // Remove loading state from the form
                form.classList.remove('loading');
                
                // Re-enable submit button
                const submitButton = form.querySelector('button[type="submit"]');
                if (submitButton) {
                    submitButton.classList.remove('loading');
                    submitButton.disabled = false;
                    
                    // Restore original content
                    if (submitButton.dataset.originalContent) {
                        submitButton.innerHTML = submitButton.dataset.originalContent;
                    }
                }
            }
            
            if (event.detail.xhr.status === 201 && event.detail.pathInfo.requestPath.includes('/api/jobs')) {
                // Clear form after successful job creation
                const formContainer = document.querySelector(CONSTANTS.SELECTORS.FORM_CONTAINER);
                if (formContainer) formContainer.innerHTML = '';
                loadJobs();
                showToast('success', 'Job Added', 'New job application has been added successfully.');
            } else if (event.detail.xhr.status === 200) {
                // Reload jobs after successful operations
                setTimeout(loadJobs, 100);
            } else if (event.detail.xhr.status >= 400) {
                showToast('error', 'Operation Failed', 'Failed to perform operation. Please try again.');
            }
        });
        
        // Listen for HTMX errors
        document.body.addEventListener('htmx:responseError', function(event) {
            const form = event.target;
            if (form.classList.contains('job-form')) {
                // Remove loading state on error
                form.classList.remove('loading');
                
                const submitButton = form.querySelector('button[type="submit"]');
                if (submitButton) {
                    submitButton.classList.remove('loading');
                    submitButton.disabled = false;
                    
                    // Restore original content
                    if (submitButton.dataset.originalContent) {
                        submitButton.innerHTML = submitButton.dataset.originalContent;
                    }
                }
                
                showToast('error', 'Submission Failed', 'There was an error submitting the form. Please try again.');
            }
        });
    }
});

// ======================================
// FORM UTILITIES
// ======================================

function clearJobForm() {
    const form = document.querySelector('.job-form');
    if (!form) return;
    
    // Clear all input fields
    const inputs = form.querySelectorAll('input[type="text"], input[type="url"], input[type="date"], textarea');
    inputs.forEach(input => {
        input.value = '';
    });
    
    // Reset select boxes to first option
    const selects = form.querySelectorAll('select');
    selects.forEach(select => {
        select.selectedIndex = 0;
    });
    
    // Uncheck checkbox
    const checkbox = form.querySelector('input[type="checkbox"]');
    if (checkbox) {
        checkbox.checked = false;
    }
    
    // Show success message
    showToast('success', 'Form Cleared', 'All fields have been reset');
}
