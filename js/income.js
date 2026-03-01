// ============================================================
// Income Module
// ============================================================

const Income = {
    data: [],

    init() {
        document.getElementById('add-income-btn').addEventListener('click', () => this.showForm());
        document.getElementById('income-cancel-btn').addEventListener('click', () => this.hideForm());
        document.getElementById('income-form').addEventListener('submit', (e) => this.handleSave(e));
        document.getElementById('income-recurring').addEventListener('change', (e) => {
            const group = document.getElementById('income-frequency-group');
            group.classList.toggle('visible', e.target.value === 'true');
        });
    },

    showForm(income) {
        const container = document.getElementById('income-form-container');
        const title = document.getElementById('income-form-title');

        if (income) {
            title.textContent = 'Edit Income';
            document.getElementById('income-edit-id').value = income.id;
            document.getElementById('income-payer').value = income.payer;
            document.getElementById('income-amount').value = income.amount;
            document.getElementById('income-due-date').value = income.due_date;
            document.getElementById('income-category').value = income.category;
            document.getElementById('income-recurring').value = income.recurring ? 'true' : 'false';
            document.getElementById('income-frequency').value = income.frequency || 'monthly';
            document.getElementById('income-description').value = income.description || '';
            document.getElementById('income-comments').value = income.comments || '';
            document.getElementById('income-frequency-group').classList.toggle('visible', income.recurring);
        } else {
            title.textContent = 'Add New Income';
            document.getElementById('income-form').reset();
            document.getElementById('income-edit-id').value = '';
            document.getElementById('income-frequency-group').classList.remove('visible');
        }

        container.classList.add('visible');
    },

    hideForm() {
        document.getElementById('income-form-container').classList.remove('visible');
        document.getElementById('income-form').reset();
        document.getElementById('income-edit-id').value = '';
    },

    async handleSave(e) {
        e.preventDefault();
        const editId = document.getElementById('income-edit-id').value;
        const isRecurring = document.getElementById('income-recurring').value === 'true';

        const incomeData = {
            user_id: Auth.currentUser.id,
            payer: document.getElementById('income-payer').value.trim(),
            amount: parseFloat(document.getElementById('income-amount').value),
            due_date: document.getElementById('income-due-date').value,
            category: document.getElementById('income-category').value,
            recurring: isRecurring,
            frequency: isRecurring ? document.getElementById('income-frequency').value : null,
            description: document.getElementById('income-description').value.trim(),
            comments: document.getElementById('income-comments').value.trim()
        };

        let error;
        if (editId) {
            ({ error } = await supabase.from('income').update(incomeData).eq('id', editId));
        } else {
            ({ error } = await supabase.from('income').insert(incomeData));
        }

        if (error) {
            alert('Error saving income: ' + error.message);
            return;
        }

        this.hideForm();
        await this.load();
        Dashboard.load();
    },

    async load() {
        const { data, error } = await supabase
            .from('income')
            .select('*')
            .eq('user_id', Auth.currentUser.id)
            .order('due_date', { ascending: true });

        if (error) {
            console.error('Error loading income:', error);
            return;
        }

        this.data = data || [];
        this.render();
    },

    async updateCategory(id, newCategory) {
        const income = this.data.find(i => i.id === id);
        if (!income) return;

        const { error } = await supabase.from('income').update({ category: newCategory }).eq('id', id);
        if (error) {
            alert('Error updating category: ' + error.message);
            return;
        }

        // If recurring income marked as paid, create next occurrence
        if (newCategory === 'paid' && income.recurring && income.frequency) {
            const nextDate = Bills.calculateNextDate(income.due_date, income.frequency);
            const newIncome = {
                user_id: income.user_id,
                payer: income.payer,
                description: income.description,
                amount: income.amount,
                due_date: nextDate,
                recurring: true,
                frequency: income.frequency,
                category: 'unpaid',
                comments: income.comments,
                notes: income.notes
            };
            await supabase.from('income').insert(newIncome);
        }

        await this.load();
        Dashboard.load();
    },

    async deleteIncome(id) {
        if (!confirm('Delete this income entry?')) return;
        const { error } = await supabase.from('income').delete().eq('id', id);
        if (error) {
            alert('Error deleting income: ' + error.message);
            return;
        }
        await this.load();
        Dashboard.load();
    },

    render() {
        const tbody = document.getElementById('income-tbody');

        if (this.data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No income added yet</td></tr>';
            this.updateTotals();
            return;
        }

        tbody.innerHTML = this.data.map(inc => `
            <tr data-id="${inc.id}" onclick="Modal.open('income', '${inc.id}')">
                <td>${Bills.escapeHtml(inc.payer)}</td>
                <td>${Bills.escapeHtml(inc.description || '-')}</td>
                <td>$${parseFloat(inc.amount).toFixed(2)}</td>
                <td>${Bills.formatDate(inc.due_date)}</td>
                <td onclick="event.stopPropagation()">
                    <select class="category-select" onchange="Income.updateCategory('${inc.id}', this.value)" style="color: var(--${inc.category})">
                        <option value="unpaid" ${inc.category === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                        <option value="paid" ${inc.category === 'paid' ? 'selected' : ''}>Paid</option>
                    </select>
                </td>
                <td>${inc.recurring ? `<span class="badge badge-recurring">${inc.frequency}</span>` : '-'}</td>
                <td onclick="event.stopPropagation()">
                    <button class="btn-icon" onclick="Income.showForm(Income.data.find(i=>i.id==='${inc.id}'))" title="Edit">&#9998;</button>
                    <button class="btn-icon" onclick="Income.deleteIncome('${inc.id}')" title="Delete">&times;</button>
                </td>
            </tr>
        `).join('');

        this.updateTotals();
    },

    updateTotals() {
        const totals = { unpaid: 0, paid: 0 };
        this.data.forEach(inc => {
            totals[inc.category] = (totals[inc.category] || 0) + parseFloat(inc.amount);
        });
        document.getElementById('income-total-unpaid').textContent = '$' + totals.unpaid.toFixed(2);
        document.getElementById('income-total-paid').textContent = '$' + totals.paid.toFixed(2);
    }
};
