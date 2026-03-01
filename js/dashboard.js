// ============================================================
// Dashboard Module
// ============================================================

const Dashboard = {
    init() {
        const now = new Date();
        const monthName = now.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
        document.getElementById('dash-month').textContent = monthName;
    },

    async load() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const monthStart = new Date(year, month, 1).toISOString().split('T')[0];
        const monthEnd = new Date(year, month + 1, 0).toISOString().split('T')[0];

        // Load unpaid bills for this month
        const { data: unpaidBills } = await supabase
            .from('bills')
            .select('*')
            .eq('user_id', Auth.currentUser.id)
            .eq('category', 'unpaid')
            .gte('due_date', monthStart)
            .lte('due_date', monthEnd)
            .order('due_date', { ascending: true });

        // Load overdue bills (any date)
        const { data: overdueBills } = await supabase
            .from('bills')
            .select('*')
            .eq('user_id', Auth.currentUser.id)
            .eq('category', 'overdue')
            .order('due_date', { ascending: true });

        // Load unpaid income for this month
        const { data: unpaidIncome } = await supabase
            .from('income')
            .select('*')
            .eq('user_id', Auth.currentUser.id)
            .eq('category', 'unpaid')
            .gte('due_date', monthStart)
            .lte('due_date', monthEnd)
            .order('due_date', { ascending: true });

        // Load all optionals
        const { data: optionals } = await supabase
            .from('optionals')
            .select('*')
            .eq('user_id', Auth.currentUser.id);

        const bills = [...(unpaidBills || []), ...(overdueBills || [])];
        const incomeList = unpaidIncome || [];
        const optList = optionals || [];

        // Calculate totals
        const totalUnpaidBills = bills.reduce((s, b) => s + parseFloat(b.amount), 0);
        const totalUnpaidIncome = incomeList.reduce((s, i) => s + parseFloat(i.amount), 0);
        const surplus = totalUnpaidIncome - totalUnpaidBills;
        const totalOptionals = optList.reduce((s, o) => s + parseFloat(o.amount), 0);

        // Update cards
        document.getElementById('dash-unpaid-bills').textContent = '$' + totalUnpaidBills.toFixed(2);
        document.getElementById('dash-unpaid-bills-count').textContent = bills.length + ' bill' + (bills.length !== 1 ? 's' : '');

        document.getElementById('dash-unpaid-income').textContent = '$' + totalUnpaidIncome.toFixed(2);
        document.getElementById('dash-unpaid-income-count').textContent = incomeList.length + ' entr' + (incomeList.length !== 1 ? 'ies' : 'y');

        const surplusEl = document.getElementById('dash-surplus');
        surplusEl.textContent = (surplus >= 0 ? '+' : '') + '$' + surplus.toFixed(2);
        surplusEl.className = 'dash-value ' + (surplus > 0 ? 'positive' : surplus < 0 ? 'negative' : 'neutral');

        document.getElementById('dash-optionals').textContent = '$' + totalOptionals.toFixed(2);
        document.getElementById('dash-optionals-count').textContent = optList.length + ' item' + (optList.length !== 1 ? 's' : '');

        // Update bills list
        const billsList = document.getElementById('dash-bills-list');
        if (bills.length === 0) {
            billsList.innerHTML = '<li class="empty-state">No unpaid bills this month</li>';
        } else {
            billsList.innerHTML = bills.map(b => `
                <li>
                    <span>
                        <span class="item-name">${Bills.escapeHtml(b.payee)}</span>
                        <span class="item-date">${Bills.formatDate(b.due_date)}</span>
                        ${b.category === 'overdue' ? '<span class="badge badge-overdue" style="margin-left:6px">overdue</span>' : ''}
                    </span>
                    <span class="item-amount expense">-$${parseFloat(b.amount).toFixed(2)}</span>
                </li>
            `).join('');
        }

        // Update income list
        const incomeListEl = document.getElementById('dash-income-list');
        if (incomeList.length === 0) {
            incomeListEl.innerHTML = '<li class="empty-state">No unpaid income this month</li>';
        } else {
            incomeListEl.innerHTML = incomeList.map(i => `
                <li>
                    <span>
                        <span class="item-name">${Bills.escapeHtml(i.payer)}</span>
                        <span class="item-date">${Bills.formatDate(i.due_date)}</span>
                    </span>
                    <span class="item-amount income">+$${parseFloat(i.amount).toFixed(2)}</span>
                </li>
            `).join('');
        }
    }
};
