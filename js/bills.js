// ============================================================
// Bills Module
// ============================================================

const Bills = {
    data: [],

    init() {
        document.getElementById('add-bill-btn').addEventListener('click', () => this.showForm());
        document.getElementById('bill-cancel-btn').addEventListener('click', () => this.hideForm());
        document.getElementById('bill-form').addEventListener('submit', (e) => this.handleSave(e));
        document.getElementById('bill-recurring').addEventListener('change', (e) => {
            const group = document.getElementById('bill-frequency-group');
            group.classList.toggle('visible', e.target.value === 'true');
        });
    },

    showForm(bill) {
        const container = document.getElementById('bill-form-container');
        const title = document.getElementById('bill-form-title');

        if (bill) {
            title.textContent = 'Edit Bill';
            document.getElementById('bill-edit-id').value = bill.id;
            document.getElementById('bill-payee').value = bill.payee;
            document.getElementById('bill-amount').value = bill.amount;
            document.getElementById('bill-due-date').value = bill.due_date;
            document.getElementById('bill-priority').value = bill.priority;
            document.getElementById('bill-type').value = bill.bill_type;
            document.getElementById('bill-category').value = bill.category;
            document.getElementById('bill-recurring').value = bill.recurring ? 'true' : 'false';
            document.getElementById('bill-frequency').value = bill.frequency || 'monthly';
            document.getElementById('bill-description').value = bill.description || '';
            document.getElementById('bill-comments').value = bill.comments || '';
            document.getElementById('bill-frequency-group').classList.toggle('visible', bill.recurring);
        } else {
            title.textContent = 'Add New Bill';
            document.getElementById('bill-form').reset();
            document.getElementById('bill-edit-id').value = '';
            document.getElementById('bill-frequency-group').classList.remove('visible');
        }

        container.classList.add('visible');
    },

    hideForm() {
        document.getElementById('bill-form-container').classList.remove('visible');
        document.getElementById('bill-form').reset();
        document.getElementById('bill-edit-id').value = '';
    },

    async handleSave(e) {
        e.preventDefault();
        const editId = document.getElementById('bill-edit-id').value;
        const isRecurring = document.getElementById('bill-recurring').value === 'true';

        const billData = {
            user_id: Auth.currentUser.id,
            payee: document.getElementById('bill-payee').value.trim(),
            amount: parseFloat(document.getElementById('bill-amount').value),
            due_date: document.getElementById('bill-due-date').value,
            priority: document.getElementById('bill-priority').value,
            bill_type: document.getElementById('bill-type').value,
            category: document.getElementById('bill-category').value,
            recurring: isRecurring,
            frequency: isRecurring ? document.getElementById('bill-frequency').value : null,
            description: document.getElementById('bill-description').value.trim(),
            comments: document.getElementById('bill-comments').value.trim()
        };

        let error;
        if (editId) {
            ({ error } = await supabase.from('bills').update(billData).eq('id', editId));
        } else {
            ({ error } = await supabase.from('bills').insert(billData));
        }

        if (error) {
            alert('Error saving bill: ' + error.message);
            return;
        }

        this.hideForm();
        await this.load();
        Dashboard.load();
    },

    async load() {
        const { data, error } = await supabase
            .from('bills')
            .select('*')
            .eq('user_id', Auth.currentUser.id)
            .order('due_date', { ascending: true });

        if (error) {
            console.error('Error loading bills:', error);
            return;
        }

        this.data = this.sortBills(data || []);
        this.render();
    },

    sortBills(bills) {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return bills.sort((a, b) => {
            const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
            if (pDiff !== 0) return pDiff;
            return new Date(a.due_date) - new Date(b.due_date);
        });
    },

    async updateCategory(id, newCategory) {
        const bill = this.data.find(b => b.id === id);
        if (!bill) return;

        const oldCategory = bill.category;
        const { error } = await supabase.from('bills').update({ category: newCategory }).eq('id', id);
        if (error) {
            alert('Error updating category: ' + error.message);
            return;
        }

        // If recurring bill marked as paid, create next occurrence
        if (newCategory === 'paid' && bill.recurring && bill.frequency) {
            const nextDate = this.calculateNextDate(bill.due_date, bill.frequency);
            const newBill = {
                user_id: bill.user_id,
                payee: bill.payee,
                description: bill.description,
                amount: bill.amount,
                due_date: nextDate,
                recurring: true,
                frequency: bill.frequency,
                category: 'unpaid',
                priority: bill.priority,
                bill_type: bill.bill_type,
                comments: bill.comments,
                notes: bill.notes
            };
            await supabase.from('bills').insert(newBill);
        }

        await this.load();
        Dashboard.load();
    },

    calculateNextDate(dateStr, frequency) {
        const date = new Date(dateStr);
        switch (frequency) {
            case 'daily': date.setDate(date.getDate() + 1); break;
            case 'weekly': date.setDate(date.getDate() + 7); break;
            case 'fortnightly': date.setDate(date.getDate() + 14); break;
            case 'monthly': date.setMonth(date.getMonth() + 1); break;
            case '3-monthly': date.setMonth(date.getMonth() + 3); break;
            case '6-monthly': date.setMonth(date.getMonth() + 6); break;
            case '12-monthly': date.setFullYear(date.getFullYear() + 1); break;
        }
        return date.toISOString().split('T')[0];
    },

    async deleteBill(id) {
        if (!confirm('Delete this bill?')) return;
        const { error } = await supabase.from('bills').delete().eq('id', id);
        if (error) {
            alert('Error deleting bill: ' + error.message);
            return;
        }
        await this.load();
        Dashboard.load();
    },

    render() {
        const tbody = document.getElementById('bills-tbody');

        if (this.data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No bills added yet</td></tr>';
            this.updateTotals();
            return;
        }

        tbody.innerHTML = this.data.map(bill => `
            <tr data-id="${bill.id}" onclick="Modal.open('bills', '${bill.id}')">
                <td>${this.escapeHtml(bill.payee)}</td>
                <td>${this.escapeHtml(bill.description || '-')}</td>
                <td>$${parseFloat(bill.amount).toFixed(2)}</td>
                <td>${this.formatDate(bill.due_date)}</td>
                <td><span class="badge badge-${bill.priority}">${bill.priority}</span></td>
                <td><span class="badge badge-${bill.bill_type}">${bill.bill_type}</span></td>
                <td onclick="event.stopPropagation()">
                    <select class="category-select" onchange="Bills.updateCategory('${bill.id}', this.value)" style="color: var(--${bill.category})">
                        <option value="unpaid" ${bill.category === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                        <option value="paid" ${bill.category === 'paid' ? 'selected' : ''}>Paid</option>
                        <option value="overdue" ${bill.category === 'overdue' ? 'selected' : ''}>Overdue</option>
                    </select>
                </td>
                <td>${bill.recurring ? `<span class="badge badge-recurring">${bill.frequency}</span>` : '-'}</td>
                <td onclick="event.stopPropagation()">
                    <button class="btn-icon" onclick="Bills.showForm(Bills.data.find(b=>b.id==='${bill.id}'))" title="Edit">&#9998;</button>
                    <button class="btn-icon" onclick="Bills.deleteBill('${bill.id}')" title="Delete">&times;</button>
                </td>
            </tr>
        `).join('');

        this.updateTotals();
    },

    updateTotals() {
        const totals = { unpaid: 0, paid: 0, overdue: 0 };
        this.data.forEach(bill => {
            totals[bill.category] = (totals[bill.category] || 0) + parseFloat(bill.amount);
        });
        document.getElementById('bills-total-unpaid').textContent = '$' + totals.unpaid.toFixed(2);
        document.getElementById('bills-total-paid').textContent = '$' + totals.paid.toFixed(2);
        document.getElementById('bills-total-overdue').textContent = '$' + totals.overdue.toFixed(2);
    },

    formatDate(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' });
    },

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
};
