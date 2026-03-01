// ============================================================
// Detail Modal Module (Notes + Attachments)
// ============================================================

const Modal = {
    currentTable: null,
    currentId: null,

    init() {
        document.getElementById('modal-close').addEventListener('click', () => this.close());
        document.getElementById('modal-cancel-btn').addEventListener('click', () => this.close());
        document.getElementById('modal-save-btn').addEventListener('click', () => this.save());
        document.getElementById('modal-remove-attachment').addEventListener('click', () => this.removeAttachment());

        // Close on overlay click
        document.getElementById('detail-modal').addEventListener('click', (e) => {
            if (e.target.id === 'detail-modal') this.close();
        });

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.close();
        });
    },

    async open(table, id) {
        this.currentTable = table;
        this.currentId = id;

        // Fetch the record
        const { data, error } = await supabase
            .from(table)
            .select('*')
            .eq('id', id)
            .single();

        if (error || !data) {
            alert('Error loading record');
            return;
        }

        // Set title based on table
        let title = '';
        let info = '';
        if (table === 'bills') {
            title = data.payee;
            info = `$${parseFloat(data.amount).toFixed(2)} &middot; Due ${Bills.formatDate(data.due_date)} &middot; ${data.category}`;
        } else if (table === 'income') {
            title = data.payer;
            info = `$${parseFloat(data.amount).toFixed(2)} &middot; Due ${Bills.formatDate(data.due_date)} &middot; ${data.category}`;
        } else if (table === 'optionals') {
            title = data.company;
            info = `$${parseFloat(data.amount).toFixed(2)}`;
        }

        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-info').innerHTML = info;
        document.getElementById('modal-notes').value = data.notes || '';

        // Show current attachment if exists
        const attachmentEl = document.getElementById('modal-attachment-current');
        const attachmentLink = document.getElementById('modal-attachment-link');

        if (data.attachment_path) {
            const { data: urlData } = await supabase.storage
                .from('attachments')
                .createSignedUrl(data.attachment_path, 3600);

            if (urlData) {
                const filename = data.attachment_path.split('/').pop();
                attachmentLink.textContent = filename;
                attachmentLink.href = urlData.signedUrl;
                attachmentEl.style.display = 'flex';
            } else {
                attachmentEl.style.display = 'none';
            }
        } else {
            attachmentEl.style.display = 'none';
        }

        // Reset file input
        document.getElementById('modal-attachment-input').value = '';

        // Show modal
        document.getElementById('detail-modal').classList.add('visible');
    },

    close() {
        document.getElementById('detail-modal').classList.remove('visible');
        this.currentTable = null;
        this.currentId = null;
    },

    async save() {
        if (!this.currentTable || !this.currentId) return;

        const notes = document.getElementById('modal-notes').value.trim();
        const fileInput = document.getElementById('modal-attachment-input');
        const btn = document.getElementById('modal-save-btn');

        btn.disabled = true;
        btn.textContent = 'Saving...';

        let attachmentPath = null;

        // Upload new attachment if selected
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            const filePath = `${Auth.currentUser.id}/${this.currentTable}/${this.currentId}/${file.name}`;

            const { error: uploadError } = await supabase.storage
                .from('attachments')
                .upload(filePath, file, { upsert: true });

            if (uploadError) {
                alert('Error uploading file: ' + uploadError.message);
                btn.disabled = false;
                btn.textContent = 'Save';
                return;
            }

            attachmentPath = filePath;
        }

        // Update record
        const updateData = { notes };
        if (attachmentPath) {
            updateData.attachment_path = attachmentPath;
        }

        const { error } = await supabase
            .from(this.currentTable)
            .update(updateData)
            .eq('id', this.currentId);

        btn.disabled = false;
        btn.textContent = 'Save';

        if (error) {
            alert('Error saving: ' + error.message);
            return;
        }

        this.close();

        // Reload the relevant data
        if (this.currentTable === 'bills') await Bills.load();
        else if (this.currentTable === 'income') await Income.load();
        else if (this.currentTable === 'optionals') await Optionals.load();
    },

    async removeAttachment() {
        if (!this.currentTable || !this.currentId) return;

        const { data } = await supabase
            .from(this.currentTable)
            .select('attachment_path')
            .eq('id', this.currentId)
            .single();

        if (data && data.attachment_path) {
            await supabase.storage.from('attachments').remove([data.attachment_path]);
            await supabase
                .from(this.currentTable)
                .update({ attachment_path: '' })
                .eq('id', this.currentId);
        }

        document.getElementById('modal-attachment-current').style.display = 'none';
    }
};
