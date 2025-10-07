// Revision Tracker App - Main JavaScript File

class RevisionTracker {
    constructor() {
        this.revisions = this.loadFromLocalStorage();
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadTodayReminders();
        this.loadAllRevisions();
        this.updateStats();
        this.updateTabsAndTables();
    }

    bindEvents() {
        // Add topic functionality
        const addTopicBtn = document.getElementById('addTopicBtn');
        const topicInput = document.getElementById('topicInput');
        
        addTopicBtn.addEventListener('click', () => this.addTopic());
        topicInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTopic();
        });

        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
    }

    addTopic() {
        const topicInput = document.getElementById('topicInput');
        const topic = topicInput.value.trim();

        if (!topic) {
            this.showToast('Please enter a topic!', 'error');
            return;
        }

        if (topic.length > 100) {
            this.showToast('Topic name is too long!', 'error');
            return;
        }

        const studiedDate = new Date();
        
        // Create two revision reminders: +3 days and +7 days
        const revision3Days = this.createRevision(topic, studiedDate, 3);
        const revision7Days = this.createRevision(topic, studiedDate, 7);

        this.revisions.push(revision3Days, revision7Days);
        this.saveToLocalStorage();
        
        // Clear input and refresh displays
        topicInput.value = '';
        this.loadTodayReminders();
        this.loadAllRevisions();
        this.updateStats();
        this.updateTabsAndTables();
        
        this.showToast(`Added "${topic}" with revisions scheduled for Day +3 and Day +7!`);
    }

    createRevision(topic, studiedDate, daysOffset) {
        const reviseDate = new Date(studiedDate);
        reviseDate.setDate(reviseDate.getDate() + daysOffset);

        return {
            id: this.generateId(),
            topic: topic,
            studied_date: this.formatDate(studiedDate),
            revise_date: this.formatDate(reviseDate),
            status: 'Pending',
            created_at: Date.now(),
            completed_at: null
        };
    }

    loadTodayReminders() {
        const today = this.formatDate(new Date());
        const todayRevisions = this.revisions.filter(revision => 
            revision.revise_date === today && revision.status === 'Pending'
        );

        const container = document.getElementById('todayReminders');
        
        if (todayRevisions.length === 0) {
            container.innerHTML = '<p class="no-data">No revisions scheduled for today! 🎉</p>';
            return;
        }

        container.innerHTML = todayRevisions.map(revision => {
            // Find all revisions for this topic, sorted by revise_date
            const allRevs = this.revisions
                .filter(r => r.topic === revision.topic)
                .sort((a, b) => new Date(a.revise_date) - new Date(b.revise_date));
            // Find this revision's index (0-based)
            const revIndex = allRevs.findIndex(r => r.id === revision.id);
            const revLabel = revIndex === 0 ? '1st Revision' : revIndex === 1 ? '2nd Revision' : revIndex === 2 ? '3rd Revision' : `${revIndex+1}th Revision`;
            return `
                <div class="reminder-item" data-id="${revision.id}">
                    <div class="reminder-content">
                        <div class="reminder-topic">${revision.topic}</div>
                        <div class="reminder-date">Studied on ${this.formatDateDisplay(revision.studied_date)}</div>
                        <div class="reminder-rev-label" style="color:#7c3aed;font-weight:600;">${revLabel}</div>
                    </div>
                    <button class="btn btn-success" onclick="revisionTracker.markAsDone('${revision.id}')">
                        ✅ Mark Done
                    </button>
                </div>
            `;
        }).join('');
    }

    markAsDone(revisionId) {
        const revision = this.revisions.find(r => r.id === revisionId);
        if (!revision) return;

        revision.status = 'Done';
        revision.completed_at = Date.now();
        
        this.saveToLocalStorage();
        this.loadTodayReminders();
        this.loadAllRevisions();
        this.updateStats();
        this.updateTabsAndTables();
        
        this.showToast(`Great job! Marked "${revision.topic}" as completed! 🎉`);
    }

    loadAllRevisions() {
        this.populateTable('allRevisionsTable', this.revisions, 'all');
    }

    updateTabsAndTables() {
        const pendingRevisions = this.revisions.filter(r => r.status === 'Pending');
        const completedRevisions = this.revisions.filter(r => r.status === 'Done');

        this.populateTable('pendingRevisionsTable', pendingRevisions, 'pending');
        this.populateTable('doneRevisionsTable', completedRevisions, 'done');
    }

    populateTable(tableId, data, type) {
        const table = document.getElementById(tableId);
        const tbody = table.querySelector('tbody');
        const noDataId = `noData${type.charAt(0).toUpperCase() + type.slice(1)}`;
        const noDataElement = document.getElementById(noDataId);

        if (data.length === 0) {
            table.style.display = 'none';
            if (noDataElement) noDataElement.style.display = 'block';
            return;
        }

        table.style.display = 'table';
        if (noDataElement) noDataElement.style.display = 'none';

        tbody.innerHTML = data.map(revision => {
            if (type === 'pending') {
                const daysLeft = this.calculateDaysLeft(revision.revise_date);
                const daysLeftClass = daysLeft <= 0 ? 'urgent' : daysLeft <= 2 ? 'soon' : 'normal';
                const daysLeftText = daysLeft < 0 ? `${Math.abs(daysLeft)} days overdue` : 
                                   daysLeft === 0 ? 'Today' : `${daysLeft} days`;

                return `
                    <tr>
                        <td>${revision.topic}</td>
                        <td>${this.formatDateDisplay(revision.studied_date)}</td>
                        <td>${this.formatDateDisplay(revision.revise_date)}</td>
                        <td><span class="days-left ${daysLeftClass}">${daysLeftText}</span></td>
                        <td>
                            <button class="btn btn-success" onclick="revisionTracker.markAsDone('${revision.id}')">
                                ✅ Done
                            </button>
                        </td>
                    </tr>
                `;
            } else if (type === 'done') {
                return `
                    <tr>
                        <td>${revision.topic}</td>
                        <td>${this.formatDateDisplay(revision.studied_date)}</td>
                        <td>${this.formatDateDisplay(revision.revise_date)}</td>
                        <td>${this.formatDateDisplay(new Date(revision.completed_at))}</td>
                    </tr>
                `;
            } else {
                // All revisions
                const statusClass = revision.status === 'Done' ? 'status-done' : 
                                  this.calculateDaysLeft(revision.revise_date) < 0 ? 'status-overdue' : 'status-pending';
                
                return `
                    <tr>
                        <td>${revision.topic}</td>
                        <td>${this.formatDateDisplay(revision.studied_date)}</td>
                        <td>${this.formatDateDisplay(revision.revise_date)}</td>
                        <td><span class="status-badge ${statusClass}">${revision.status}</span></td>
                        <td>
                            ${revision.status === 'Pending' ? 
                                `<button class="btn btn-success" onclick="revisionTracker.markAsDone('${revision.id}')">✅ Done</button>` : 
                                '✅ Completed'
                            }
                        </td>
                    </tr>
                `;
            }
        }).join('');
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');
    }

    updateStats() {
        const uniqueTopics = new Set(this.revisions.map(r => r.topic)).size;
        const completedRevisions = this.revisions.filter(r => r.status === 'Done').length;
        const pendingRevisions = this.revisions.filter(r => r.status === 'Pending').length;
        const streak = this.calculateStudyStreak();

        document.getElementById('totalTopics').textContent = uniqueTopics;
        document.getElementById('completedRevisions').textContent = completedRevisions;
        document.getElementById('pendingRevisions').textContent = pendingRevisions;
        document.getElementById('streakDays').textContent = streak;
    }

    calculateStudyStreak() {
        if (this.revisions.length === 0) return 0;

        // Get unique studied dates and sort them
        const studiedDates = [...new Set(this.revisions.map(r => r.studied_date))].sort();
        
        let streak = 0;
        const today = new Date();
        let currentDate = new Date(today);
        
        // Check consecutive days backwards from today
        while (currentDate >= new Date(studiedDates[0])) {
            const dateStr = this.formatDate(currentDate);
            if (studiedDates.includes(dateStr)) {
                streak++;
            } else if (streak > 0) {
                // Break streak if we find a gap (but only after we've started counting)
                break;
            }
            currentDate.setDate(currentDate.getDate() - 1);
        }

        return streak;
    }

    calculateDaysLeft(reviseDate) {
        const today = new Date();
        const targetDate = new Date(reviseDate);
        
        // Reset time to compare only dates
        today.setHours(0, 0, 0, 0);
        targetDate.setHours(0, 0, 0, 0);
        
        const diffTime = targetDate - today;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    formatDate(date) {
        // Return YYYY-MM-DD using local time, not UTC
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    formatDateDisplay(dateStr) {
        const date = new Date(dateStr);
        const options = { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        };
        return date.toLocaleDateString('en-US', options);
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        
        // Trigger reflow to ensure the transition works
        toast.offsetHeight;
        
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    loadFromLocalStorage() {
        try {
            const data = localStorage.getItem('revisionTracker');
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Error loading data from localStorage:', error);
            return [];
        }
    }

    saveToLocalStorage() {
        try {
            localStorage.setItem('revisionTracker', JSON.stringify(this.revisions));
        } catch (error) {
            console.error('Error saving data to localStorage:', error);
            this.showToast('Error saving data!', 'error');
        }
    }

    // Utility method to clear all data (for development/testing)
    clearAllData() {
        if (confirm('Are you sure you want to clear all data? This cannot be undone!')) {
            localStorage.removeItem('revisionTracker');
            this.revisions = [];
            this.init();
            this.showToast('All data cleared!');
        }
    }

    // Export data as JSON (useful for backup)
    exportData() {
        const dataStr = JSON.stringify(this.revisions, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `revision-tracker-backup-${this.formatDate(new Date())}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showToast('Data exported successfully!');
    }

    // Import data from JSON file
    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                if (Array.isArray(importedData)) {
                    this.revisions = importedData;
                    this.saveToLocalStorage();
                    this.init();
                    this.showToast('Data imported successfully!');
                } else {
                    throw new Error('Invalid data format');
                }
            } catch (error) {
                this.showToast('Error importing data!', 'error');
                console.error('Import error:', error);
            }
        };
        reader.readAsText(file);
    }
}

// Initialize the app when DOM is loaded
let revisionTracker;
document.addEventListener('DOMContentLoaded', () => {
    revisionTracker = new RevisionTracker();
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to quickly add topic
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        revisionTracker.addTopic();
    }
    
    // Ctrl/Cmd + 1, 2, 3 for tab switching
    if ((e.ctrlKey || e.metaKey) && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault();
        const tabs = ['all', 'pending', 'done'];
        revisionTracker.switchTab(tabs[parseInt(e.key) - 1]);
    }
});