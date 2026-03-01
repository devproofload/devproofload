// ============================================================
// Optionals Module
// ============================================================

const Optionals = {
    data: [],

    init() {
        document.getElementById('add-optional-btn').addEventListener('click', () => this.showForm());
        document.getElementById('optional-cancel-btn').addEventListener('click', () => this.hideForm());
        document.getElementById('optional-form').addEventListener('submit', (e) => this.handleSave(e));
    },

    showForm(item) {
        const container = document.getElementById('optional-form-container');
        const title = document.getElementById('optional-form-title');

        if (item) {
            title.textContent = 'Edit Item';
            document.getElementById('optional-edit-id').value = item.id;
            document.getElementById('optional-company').value = item.company;
            document.getElementById('optional-amount').value = item.amount;
            document.getElementById('optional-description').value = item.description || '';
            document.getElementById('optional-comments').value = item.comments || '';
        } else {
            title.textContent = 'Add New Item';
            document.getElementById('optional-form').reset();
            document.getElementById('optional-edit-id').value = '';
        }

        container.classList.add('visible');
    },

    hideForm() {
        document.getElementById('optional-form-container').classList.remove('visible');
        document.getElementById('optional-form').reset();
        document.getElementById('optional-edit-id').value = '';
    },

    async handleSave(e) {
        e.preventDefault();
        const editId = document.getElementById('optional-edit-id').value;

        const itemData = {
            user_id: Auth.currentUser.id,
            company: document.getElementById('optional-company').value.trim(),
            amount: parseFloat(document.getElementById('optional-amount').value),
            description: document.getElementById('optional-description').value.trim(),
            comments: document.getElementById('optional-comments').value.trim()
        };

        let error;
        if (editId) {
            ({ error } = await supabase.from('optionals').update(itemData).eq('id', editId));
        } else {
            ({ error } = await supabase.from('optionals').insert(itemData));
        }

        if (error) {
            alert('Error saving item: ' + error.message);
            return;
        }

        this.hideForm();
        await this.load();
        Dashboard.load();
    },

    async load() {
        const { data, error } = await supabase
            .from('optionals')
            .select('*')
            .eq('user_id', Auth.currentUser.id)
            .order('amount', { ascending: true });

        if (error) {
            console.error('Error loading optionals:', error);
            return;
        }

        this.data = data || [];
        this.render();
    },

    async deleteOptional(id) {
        if (!confirm('Delete this item?')) return;
        const { error } = await supabase.from('optionals').delete().eq('id', id);
        if (error) {
            alert('Error deleting item: ' + error.message);
            return;
        }
        await this.load();
        Dashboard.load();
    },

    render() {
        const tbody = document.getElementById('optionals-tbody');

        if (this.data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No items added yet</td></tr>';
            this.updateTotals();
            return;
        }

        tbody.innerHTML = this.data.map(item => `
            <tr data-id="${item.id}" onclick="Modal.open('optionals', '${item.id}')">
                <td>${Bills.escapeHtml(item.company)}</td>
                <td>${Bills.escapeHtml(item.description || '-')}</td>
                <td>$${parseFloat(item.amount).toFixed(2)}</td>
                <td>${Bills.escapeHtml(item.comments || '-')}</td>
                <td onclick="event.stopPropagation()">
                    <button class="btn-icon" onclick="Optionals.showForm(Optionals.data.find(i=>i.id==='${item.id}'))" title="Edit">&#9998;</button>
                    <button class="btn-icon" onclick="Optionals.deleteOptional('${item.id}')" title="Delete">&times;</button>
                </td>
            </tr>
        `).join('');

        this.updateTotals();
    },

    updateTotals() {
        const total = this.data.reduce((sum, item) => sum + parseFloat(item.amount), 0);
        document.getElementById('optionals-total').textContent = '$' + total.toFixed(2);
    }
};
