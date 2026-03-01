// ============================================================
// User Management Module (Admin only)
// ============================================================

const Users = {
    data: [],

    init() {
        document.getElementById('add-user-btn').addEventListener('click', () => this.showForm());
        document.getElementById('user-cancel-btn').addEventListener('click', () => this.hideForm());
        document.getElementById('user-form').addEventListener('submit', (e) => this.handleAddUser(e));
    },

    showForm() {
        document.getElementById('user-form-container').classList.add('visible');
    },

    hideForm() {
        document.getElementById('user-form-container').classList.remove('visible');
        document.getElementById('user-form').reset();
    },

    async load() {
        if (!Auth.isAdmin()) return;

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Error loading users:', error);
            return;
        }

        this.data = data || [];
        this.render();
    },

    async handleAddUser(e) {
        e.preventDefault();

        const name = document.getElementById('user-name').value.trim();
        const email = document.getElementById('user-email-input').value.trim();
        const password = document.getElementById('user-password').value;
        const role = document.getElementById('user-role').value;

        // Use Supabase Auth admin API to create user
        // Note: This requires the service role key or an Edge Function
        // For client-side, we sign up the user and set their role
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: name, role: role }
            }
        });

        if (error) {
            alert('Error creating user: ' + error.message);
            return;
        }

        // Update role in profiles if user was created
        if (data.user) {
            await supabase
                .from('profiles')
                .update({ role: role, full_name: name })
                .eq('id', data.user.id);
        }

        this.hideForm();
        alert('User created. They will need to confirm their email to sign in.');
        await this.load();
    },

    async updateRole(userId, newRole) {
        if (userId === Auth.currentUser.id) {
            alert('You cannot change your own role.');
            return;
        }

        const { error } = await supabase
            .from('profiles')
            .update({ role: newRole })
            .eq('id', userId);

        if (error) {
            alert('Error updating role: ' + error.message);
            return;
        }

        await this.load();
    },

    async resetUserPassword(userId, email) {
        if (!confirm(`Send password reset email to ${email}?`)) return;

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + window.location.pathname
        });

        if (error) {
            alert('Error sending reset email: ' + error.message);
            return;
        }

        alert('Password reset email sent to ' + email);
    },

    async removeUser(userId, email) {
        if (userId === Auth.currentUser.id) {
            alert('You cannot remove yourself.');
            return;
        }

        if (!confirm(`Remove user ${email}? This will delete their profile but their auth account will remain.`)) return;

        const { error } = await supabase
            .from('profiles')
            .delete()
            .eq('id', userId);

        if (error) {
            alert('Error removing user: ' + error.message);
            return;
        }

        await this.load();
    },

    render() {
        const tbody = document.getElementById('users-tbody');

        if (this.data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No users found</td></tr>';
            return;
        }

        tbody.innerHTML = this.data.map(user => {
            const isCurrentUser = user.id === Auth.currentUser.id;
            const joined = new Date(user.created_at).toLocaleDateString('en-AU', {
                day: '2-digit', month: 'short', year: 'numeric'
            });

            return `
                <tr>
                    <td>${Bills.escapeHtml(user.full_name || '-')}${isCurrentUser ? ' (you)' : ''}</td>
                    <td>${Bills.escapeHtml(user.email)}</td>
                    <td>
                        <select class="category-select" onchange="Users.updateRole('${user.id}', this.value)" ${isCurrentUser ? 'disabled' : ''}>
                            <option value="standard" ${user.role === 'standard' ? 'selected' : ''}>Standard</option>
                            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                        </select>
                    </td>
                    <td>${joined}</td>
                    <td>
                        ${!isCurrentUser ? `
                            <button class="btn-icon" onclick="Users.resetUserPassword('${user.id}', '${Bills.escapeHtml(user.email)}')" title="Reset password">&#128274;</button>
                            <button class="btn-icon" onclick="Users.removeUser('${user.id}', '${Bills.escapeHtml(user.email)}')" title="Remove user">&times;</button>
                        ` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }
};
