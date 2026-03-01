// ============================================================
// Authentication Module
// ============================================================

const Auth = {
    currentUser: null,
    currentProfile: null,

    init() {
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('signup-form').addEventListener('submit', (e) => this.handleSignup(e));
        document.getElementById('reset-form').addEventListener('submit', (e) => this.handleReset(e));

        document.getElementById('show-signup').addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('auth-signup');
        });
        document.getElementById('show-login-from-signup').addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('auth-login');
        });
        document.getElementById('show-reset').addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('auth-reset');
        });
        document.getElementById('show-login-from-reset').addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('auth-login');
        });

        document.getElementById('logout-btn').addEventListener('click', () => this.handleLogout());
    },

    showPage(pageId) {
        document.getElementById('auth-login').style.display = 'none';
        document.getElementById('auth-signup').style.display = 'none';
        document.getElementById('auth-reset').style.display = 'none';
        document.getElementById(pageId).style.display = 'flex';
    },

    showAlert(id, message, type) {
        const el = document.getElementById(id);
        el.textContent = message;
        el.className = `alert alert-${type}`;
        el.style.display = 'block';
    },

    hideAlert(id) {
        document.getElementById(id).style.display = 'none';
    },

    async checkSession() {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            this.currentUser = session.user;
            await this.loadProfile();
            return true;
        }
        return false;
    },

    async loadProfile() {
        if (!this.currentUser) return;
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', this.currentUser.id)
            .single();
        this.currentProfile = data;
    },

    isAdmin() {
        return this.currentProfile && this.currentProfile.role === 'admin';
    },

    async handleLogin(e) {
        e.preventDefault();
        this.hideAlert('login-alert');

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const btn = document.getElementById('login-btn');

        btn.disabled = true;
        btn.textContent = 'Signing in...';

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) {
            this.showAlert('login-alert', error.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Sign In';
            return;
        }

        this.currentUser = data.user;
        await this.loadProfile();
        App.showApp();
    },

    async handleSignup(e) {
        e.preventDefault();
        this.hideAlert('signup-alert');

        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value;
        const btn = document.getElementById('signup-btn');

        btn.disabled = true;
        btn.textContent = 'Creating account...';

        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: name }
            }
        });

        btn.disabled = false;
        btn.textContent = 'Create Account';

        if (error) {
            this.showAlert('signup-alert', error.message, 'error');
            return;
        }

        this.showAlert('signup-success', 'Account created! Check your email to confirm, then sign in.', 'success');
        document.getElementById('signup-form').reset();
    },

    async handleReset(e) {
        e.preventDefault();
        this.hideAlert('reset-alert');

        const email = document.getElementById('reset-email').value.trim();
        const btn = document.getElementById('reset-btn');

        btn.disabled = true;
        btn.textContent = 'Sending...';

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + window.location.pathname
        });

        btn.disabled = false;
        btn.textContent = 'Send Reset Link';

        if (error) {
            this.showAlert('reset-alert', error.message, 'error');
            return;
        }

        this.showAlert('reset-success', 'Reset link sent! Check your email.', 'success');
    },

    async handleLogout() {
        await supabase.auth.signOut();
        this.currentUser = null;
        this.currentProfile = null;
        document.getElementById('app').style.display = 'none';
        this.showPage('auth-login');
    }
};
