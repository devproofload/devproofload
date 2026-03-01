// ============================================================
// Main Application Controller
// ============================================================

const App = {
    async init() {
        // Initialize all modules
        Auth.init();
        Bills.init();
        Income.init();
        Optionals.init();
        Dashboard.init();
        Users.init();
        Modal.init();

        // Set up tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });

        // Check for existing session
        const hasSession = await Auth.checkSession();
        if (hasSession) {
            this.showApp();
        }

        // Listen for auth state changes (handles password reset flow)
        supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'PASSWORD_RECOVERY') {
                const newPassword = prompt('Enter your new password (min 6 characters):');
                if (newPassword && newPassword.length >= 6) {
                    const { error } = await supabase.auth.updateUser({ password: newPassword });
                    if (error) {
                        alert('Error updating password: ' + error.message);
                    } else {
                        alert('Password updated successfully!');
                    }
                }
            }

            if (event === 'SIGNED_IN' && !Auth.currentUser) {
                Auth.currentUser = session.user;
                await Auth.loadProfile();
                App.showApp();
            }

            if (event === 'SIGNED_OUT') {
                document.getElementById('app').style.display = 'none';
                Auth.showPage('auth-login');
            }
        });
    },

    showApp() {
        // Hide auth pages
        document.getElementById('auth-login').style.display = 'none';
        document.getElementById('auth-signup').style.display = 'none';
        document.getElementById('auth-reset').style.display = 'none';

        // Show app
        document.getElementById('app').style.display = 'block';

        // Set user email in header
        document.getElementById('user-email').textContent = Auth.currentUser.email;

        // Show/hide admin tab
        document.getElementById('users-tab').style.display = Auth.isAdmin() ? '' : 'none';

        // Load all data
        this.loadAllData();
    },

    async loadAllData() {
        await Promise.all([
            Bills.load(),
            Income.load(),
            Optionals.load(),
            Dashboard.load()
        ]);

        if (Auth.isAdmin()) {
            Users.load();
        }
    },

    switchTab(tabName) {
        // Update nav tabs
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        document.querySelector(`.nav-tab[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');

        // Refresh data when switching to dashboard
        if (tabName === 'dashboard') {
            Dashboard.load();
        }
    }
};

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
