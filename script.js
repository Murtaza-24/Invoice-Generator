document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    const defaultState = {
        logo: '',
        businessName: '',
        businessDetails: '',
        clientName: '',
        clientDetails: '',
        invoiceNo: 'INV-001',
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: '',
        taxRate: 0,
        items: [{ id: Date.now(), desc: '', qty: 1, price: 0 }]
    };

    let state = JSON.parse(localStorage.getItem('invoice_state')) || { ...defaultState };

    // --- DOM Elements ---
    const inputs = document.querySelectorAll('[data-sync]');
    const logoInput = document.getElementById('logoInput');
    const itemsContainer = document.getElementById('itemsContainer');
    const addItemBtn = document.getElementById('addItemBtn');
    const printBtn = document.getElementById('printBtn');
    const newBtn = document.getElementById('newBtn');

    // Preview Elements
    const prevLogo = document.getElementById('prevLogo');
    const prevBusinessName = document.getElementById('prevBusinessName');
    const prevBusinessDetails = document.getElementById('prevBusinessDetails');
    const prevClientName = document.getElementById('prevClientName');
    const prevClientDetails = document.getElementById('prevClientDetails');
    const prevInvoiceNo = document.getElementById('prevInvoiceNo');
    const prevIssueDate = document.getElementById('prevIssueDate');
    const prevDueDate = document.getElementById('prevDueDate');
    const prevItemsBody = document.getElementById('prevItemsBody');
    const prevSubtotal = document.getElementById('prevSubtotal');
    const prevTaxRate = document.getElementById('prevTaxRate');
    const prevTaxAmount = document.getElementById('prevTaxAmount');
    const prevTotal = document.getElementById('prevTotal');

    // --- Formatters ---
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    // --- Core Logic ---
    const saveState = () => {
        localStorage.setItem('invoice_state', JSON.stringify(state));
    };

    const calculateTotals = () => {
        const subtotal = state.items.reduce((sum, item) => sum + (item.qty * item.price), 0);
        const taxAmount = subtotal * (state.taxRate / 100);
        const total = subtotal + taxAmount;
        return { subtotal, taxAmount, total };
    };

    const updatePreview = () => {
        // Logo
        if (state.logo) {
            prevLogo.src = state.logo;
            prevLogo.style.display = 'block';
            prevBusinessName.style.display = 'none'; // Hide text name if logo exists
        } else {
            prevLogo.style.display = 'none';
            prevBusinessName.style.display = 'block';
            prevBusinessName.textContent = state.businessName || 'Business Name';
        }

        // Text Fields
        prevBusinessDetails.textContent = state.businessDetails || 'Business Details';
        prevClientName.textContent = state.clientName || 'Client Name';
        prevClientDetails.textContent = state.clientDetails || 'Client Address';
        prevInvoiceNo.textContent = state.invoiceNo || 'INV-000';
        prevIssueDate.textContent = formatDate(state.issueDate);
        prevDueDate.textContent = formatDate(state.dueDate);
        prevTaxRate.textContent = state.taxRate || 0;

        // Items Table
        prevItemsBody.innerHTML = '';
        state.items.forEach(item => {
            const amount = item.qty * item.price;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="text-align: left;">${item.desc || 'Item Description'}</td>
                <td style="text-align: center;" class="qty">${item.qty}</td>
                <td style="text-align: right;" class="price">${formatCurrency(item.price)}</td>
                <td style="text-align: right;" class="amount">${formatCurrency(amount)}</td>
            `;
            prevItemsBody.appendChild(tr);
        });

        // Totals
        const { subtotal, taxAmount, total } = calculateTotals();
        prevSubtotal.textContent = formatCurrency(subtotal);
        prevTaxAmount.textContent = formatCurrency(taxAmount);
        prevTotal.textContent = formatCurrency(total);
    };

    const renderFormItems = () => {
        itemsContainer.innerHTML = '';
        state.items.forEach((item, index) => {
            const row = document.createElement('div');
            row.className = 'item-row';
            row.innerHTML = `
                <div class="form-group">
                    <label>Description</label>
                    <input type="text" placeholder="Item name" value="${item.desc}" oninput="updateItem(${item.id}, 'desc', this.value)">
                </div>
                <div class="form-group">
                    <label>Qty</label>
                    <input type="number" min="1" value="${item.qty}" oninput="updateItem(${item.id}, 'qty', this.value)">
                </div>
                <div class="form-group">
                    <label>Price</label>
                    <input type="number" min="0" step="0.01" value="${item.price}" oninput="updateItem(${item.id}, 'price', this.value)">
                </div>
                <button class="btn btn-danger" onclick="removeItem(${item.id})" aria-label="Remove Item">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                </button>
            `;
            itemsContainer.appendChild(row);
        });
    };

    const syncFormToState = () => {
        inputs.forEach(input => {
            const key = input.getAttribute('data-sync');
            if (state[key] !== undefined) {
                input.value = state[key];
            }
        });
    };

    const init = () => {
        syncFormToState();
        renderFormItems();
        updatePreview();
    };

    // --- Event Listeners ---

    // Generic Input Sync
    inputs.forEach(input => {
        input.addEventListener('input', (e) => {
            const key = e.target.getAttribute('data-sync');
            let value = e.target.value;
            if (e.target.type === 'number') value = parseFloat(value) || 0;
            state[key] = value;
            saveState();
            updatePreview();
        });
    });

    // Logo Upload
    logoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                state.logo = e.target.result;
                saveState();
                updatePreview();
            };
            reader.readAsDataURL(file);
        }
    });

    // Add Item
    addItemBtn.addEventListener('click', () => {
        state.items.push({ id: Date.now(), desc: '', qty: 1, price: 0 });
        saveState();
        renderFormItems();
        updatePreview();
    });

    // Remove Item (Global function to allow inline HTML onClick execution)
    window.removeItem = (id) => {
        // Prevent removing the last item
        if (state.items.length === 1) {
            state.items = [{ id: Date.now(), desc: '', qty: 1, price: 0 }];
        } else {
            state.items = state.items.filter(item => item.id !== id);
        }
        saveState();
        renderFormItems();
        updatePreview();
    };

    // Update Item (Global)
    window.updateItem = (id, field, value) => {
        const itemIndex = state.items.findIndex(item => item.id === id);
        if (itemIndex > -1) {
            if (field === 'qty' || field === 'price') value = parseFloat(value) || 0;
            state.items[itemIndex][field] = value;
            saveState();
            updatePreview();
        }
    };

    // Print / Download PDF
    printBtn.addEventListener('click', () => {
        window.print();
    });

    // New Invoice (Auto-increment number, clear client specific data)
    newBtn.addEventListener('click', () => {
        // Simple auto-increment logic based on current invoice string
        const currentInv = state.invoiceNo;
        let nextInv = "INV-001";
        const match = currentInv.match(/^(.*?)(\d+)$/);
        if (match) {
            const prefix = match[1];
            const numStr = match[2];
            const nextNum = parseInt(numStr, 10) + 1;
            // Pad with leading zeros based on previous length
            nextInv = prefix + nextNum.toString().padStart(numStr.length, '0');
        }

        state = {
            ...state,
            clientName: '',
            clientDetails: '',
            invoiceNo: nextInv,
            issueDate: new Date().toISOString().split('T')[0],
            dueDate: '',
            items: [{ id: Date.now(), desc: '', qty: 1, price: 0 }]
        };

        saveState();
        syncFormToState();
        renderFormItems();
        updatePreview();
    });

    // Boot the app
    init();
});