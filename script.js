/**
 * ═══════════════════════════════════════════════════════════
 * Multi-Business Invoice Generator — Main Application Script
 * ═══════════════════════════════════════════════════════════
 *
 * Modular, ES6+ JavaScript powering the invoice generator
 * for Sasham Catering Service and Shamama's Delight.
 *
 * Architecture:
 *   - BusinessConfig: centralised business data registry
 *   - InvoiceApp: main application controller
 *   - ExportManager: PDF / Image / Print export handling
 *   - UIHelpers: toast, loading, formatting utilities
 */

'use strict';

/* ═══════════════════════════════════════════════════════
   BUSINESS CONFIGURATION REGISTRY
   ═══════════════════════════════════════════════════════
   Add new businesses here to scale the app. */

const BusinessConfig = {
    sasham: {
        id: 'sasham',
        name: 'Sasham Catering Service',
        shortName: 'Sasham',
        tagline: 'Premium Catering for Every Occasion',
        logo: 'assets/sasham-logo.png',
        address: 'Ipokia, Ogun State, Nigeria',
        phone: '+234 703 809 6929',
        email: 'sashamcateringservice398@gmail.com',
        social: {
            instagram: '@sashamcateringservice.001',
        },
        themeClass: 'theme-sasham',
        invoicePrefix: 'SAS',
        hasFullLogoText: true,
    },
    shamamas: {
        id: 'shamamas',
        name: "Shamama's Delight",
        shortName: "Shamama's Delight",
        tagline: 'Delighting Your Taste Buds, Every Time.',
        logo: 'assets/shamamas-delight-logo.png',
        address: 'Abeokuta, Ogun State, Nigeria',
        phone: '08142075681',
        email: '',
        social: {
            facebook: 'SHAMAMASDELIGHT',
            whatsapp: '08142075681',
        },
        themeClass: 'theme-shamamas',
        invoicePrefix: 'SHD',
    },
};

/* ═══════════════════════════════════════════════════════
   UI HELPERS
   ═══════════════════════════════════════════════════════ */

const UIHelpers = {
    /**
     * Format a number as Nigerian Naira currency string.
     * @param {number} amount
     * @returns {string}
     */
    formatCurrency(amount) {
        return `₦${Number(amount || 0).toLocaleString('en-NG', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    },

    /**
     * Format a date string (YYYY-MM-DD) to a readable format.
     * @param {string} dateStr
     * @returns {string}
     */
    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    },

    /**
     * Show a toast notification.
     * @param {string} message
     * @param {'success'|'error'} type
     */
    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        const icon = type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-circle-fill';
        toast.innerHTML = `<i class="bi ${icon}"></i><span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-out');
            toast.addEventListener('animationend', () => toast.remove());
        }, 3500);
    },

    /**
     * Show / hide the loading overlay.
     * @param {boolean} show
     * @param {string} [text]
     */
    setLoading(show, text = 'Generating your invoice…') {
        const overlay = document.getElementById('loadingOverlay');
        const loadingText = document.getElementById('loadingText');
        loadingText.textContent = text;
        overlay.classList.toggle('hidden', !show);
    },

    /**
     * Get today's date as YYYY-MM-DD.
     * @returns {string}
     */
    todayISO() {
        const d = new Date();
        return d.toISOString().split('T')[0];
    },
};

/* ═══════════════════════════════════════════════════════
   EXPORT MANAGER
   ═══════════════════════════════════════════════════════ */

const ExportManager = {
    /**
     * Capture the invoice element as a canvas.
     * @returns {Promise<HTMLCanvasElement>}
     */
    async _captureCanvas() {
        const paper = document.getElementById('invoicePaper');
        return html2canvas(paper, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#ffffff',
            logging: false,
        });
    },

    /**
     * Download invoice as a PNG image.
     * @param {string} invoiceNumber
     */
    async downloadImage(invoiceNumber) {
        UIHelpers.setLoading(true, 'Creating image…');
        try {
            const canvas = await this._captureCanvas();
            const link = document.createElement('a');
            link.download = `${invoiceNumber || 'invoice'}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            UIHelpers.showToast('Image downloaded successfully!');
        } catch (err) {
            console.error('Image export failed:', err);
            UIHelpers.showToast('Image export failed. Please try again.', 'error');
        } finally {
            UIHelpers.setLoading(false);
        }
    },

    /**
     * Download invoice as a PDF.
     * @param {string} invoiceNumber
     */
    async downloadPDF(invoiceNumber) {
        UIHelpers.setLoading(true, 'Creating PDF…');
        try {
            const canvas = await this._captureCanvas();
            const imgData = canvas.toDataURL('image/png');

            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const imgWidth = pageWidth - 20;    // 10mm margin each side
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            // If invoice is taller than one page, scale to fit
            if (imgHeight > pageHeight - 20) {
                const scaledHeight = pageHeight - 20;
                const scaledWidth = (canvas.width * scaledHeight) / canvas.height;
                const xOffset = (pageWidth - scaledWidth) / 2;
                pdf.addImage(imgData, 'PNG', xOffset, 10, scaledWidth, scaledHeight);
            } else {
                pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
            }

            pdf.save(`${invoiceNumber || 'invoice'}.pdf`);
            UIHelpers.showToast('PDF downloaded successfully!');
        } catch (err) {
            console.error('PDF export failed:', err);
            UIHelpers.showToast('PDF export failed. Please try again.', 'error');
        } finally {
            UIHelpers.setLoading(false);
        }
    },

    /**
     * Open the browser print dialog.
     */
    printInvoice() {
        window.print();
    },
};

/* ═══════════════════════════════════════════════════════
   MAIN APPLICATION CONTROLLER
   ═══════════════════════════════════════════════════════ */

const InvoiceApp = {
    /** Currently active business config */
    activeBusiness: null,

    /** Auto-incrementing invoice counter (per session) */
    invoiceCounter: 1,

    /** Item row unique ID counter */
    itemIdCounter: 0,

    /** Uploaded signature Data URL */
    signatureDataUrl: null,

    /* ──────────────────────────────────────────────
       INITIALISATION
    ────────────────────────────────────────────── */
    init() {
        this._cacheDOM();
        this._bindWelcomeEvents();
        this._bindFormEvents();
        this._bindSignatureEvents();
        this._bindExportEvents();

        // Set today's date
        this.dom.invoiceDate.value = UIHelpers.todayISO();
    },

    /** Cache frequently accessed DOM elements. */
    _cacheDOM() {
        this.dom = {
            // Screens
            welcomeScreen: document.getElementById('welcomeScreen'),
            appMain: document.getElementById('appMain'),

            // Header
            headerLogo: document.getElementById('headerLogo'),
            headerBusinessName: document.getElementById('headerBusinessName'),

            // Form fields
            customerName: document.getElementById('customerName'),
            customerPhone: document.getElementById('customerPhone'),
            customerAddress: document.getElementById('customerAddress'),
            invoiceNumber: document.getElementById('invoiceNumber'),
            invoiceDate: document.getElementById('invoiceDate'),
            dueDate: document.getElementById('dueDate'),
            workmanship: document.getElementById('workmanship'),
            discount: document.getElementById('discount'),
            deliveryFee: document.getElementById('deliveryFee'),
            taxRate: document.getElementById('taxRate'),
            invoiceNotes: document.getElementById('invoiceNotes'),

            // Signature
            signatureInput: document.getElementById('signatureInput'),
            signaturePlaceholder: document.getElementById('signaturePlaceholder'),
            signaturePreviewWrap: document.getElementById('signaturePreviewWrap'),
            signaturePreviewImg: document.getElementById('signaturePreviewImg'),
            btnRemoveSignature: document.getElementById('btnRemoveSignature'),

            // Items
            itemsBody: document.getElementById('itemsBody'),

            // Invoice preview
            invLogo: document.getElementById('invLogo'),
            invBusinessName: document.getElementById('invBusinessName'),
            invTagline: document.getElementById('invTagline'),
            invContactInfo: document.getElementById('invContactInfo'),
            invHeader: document.getElementById('invHeader'),
            invCustomerName: document.getElementById('invCustomerName'),
            invCustomerPhone: document.getElementById('invCustomerPhone'),
            invCustomerAddress: document.getElementById('invCustomerAddress'),
            invNumber: document.getElementById('invNumber'),
            invDate: document.getElementById('invDate'),
            invDueDate: document.getElementById('invDueDate'),
            invDueDateRow: document.getElementById('invDueDateRow'),
            invItemsBody: document.getElementById('invItemsBody'),
            invSubtotal: document.getElementById('invSubtotal'),
            invWorkmanshipRow: document.getElementById('invWorkmanshipRow'),
            invWorkmanship: document.getElementById('invWorkmanship'),
            invDiscountRow: document.getElementById('invDiscountRow'),
            invDiscount: document.getElementById('invDiscount'),
            invDeliveryRow: document.getElementById('invDeliveryRow'),
            invDelivery: document.getElementById('invDelivery'),
            invTaxRow: document.getElementById('invTaxRow'),
            invTaxPercent: document.getElementById('invTaxPercent'),
            invTax: document.getElementById('invTax'),
            invGrandTotal: document.getElementById('invGrandTotal'),
            invNotesSection: document.getElementById('invNotesSection'),
            invNotes: document.getElementById('invNotes'),
            invSignatureImgWrap: document.getElementById('invSignatureImgWrap'),
            invSignatureImg: document.getElementById('invSignatureImg'),
            invWatermark: document.getElementById('invWatermark'),
        };
    },

    /* ──────────────────────────────────────────────
       WELCOME SCREEN EVENTS
    ────────────────────────────────────────────── */
    _bindWelcomeEvents() {
        document.getElementById('btnSasham').addEventListener('click', () => {
            this.selectBusiness('sasham');
        });

        document.getElementById('btnShamamas').addEventListener('click', () => {
            this.selectBusiness('shamamas');
        });

        document.getElementById('btnBack').addEventListener('click', () => {
            this._showWelcomeScreen();
        });

        document.getElementById('btnNewInvoice').addEventListener('click', () => {
            this._resetForm();
        });
    },

    /**
     * Select a business and transition to the main app.
     * @param {string} businessId - key in BusinessConfig
     */
    selectBusiness(businessId) {
        const biz = BusinessConfig[businessId];
        if (!biz) return;

        this.activeBusiness = biz;

        // Apply theme class to the invoice paper
        const paper = document.getElementById('invoicePaper');
        paper.className = 'invoice-paper ' + biz.themeClass;

        // Header
        this.dom.headerLogo.src = biz.logo;
        this.dom.headerLogo.alt = biz.name;
        this.dom.headerBusinessName.textContent = biz.shortName;

        // Invoice branding
        this.dom.invLogo.src = biz.logo;
        this.dom.invLogo.alt = biz.name;
        
        if (biz.hasFullLogoText) {
            this.dom.invBusinessName.style.display = 'none';
        } else {
            this.dom.invBusinessName.style.display = 'block';
            this.dom.invBusinessName.textContent = biz.name;
        }
        
        this.dom.invTagline.textContent = biz.tagline;

        // Contact info right under header branding
        this._buildContactInfo(biz);

        // Watermark footer
        this.dom.invWatermark.textContent = `${biz.name} — ${biz.address}`;

        // Auto-generate invoice number
        this._generateInvoiceNumber();

        // Add initial item row
        if (this.dom.itemsBody.children.length === 0) {
            this.addItemRow();
        }

        // Transition
        this.dom.welcomeScreen.classList.add('hidden');
        this.dom.appMain.classList.remove('hidden');

        // Initial preview update
        this._updatePreview();
    },

    /** Show the welcome screen again (go back). */
    _showWelcomeScreen() {
        this.dom.appMain.classList.add('hidden');
        this.dom.welcomeScreen.classList.remove('hidden');
    },

    /**
     * Build the contact info inside the top invoice header.
     * @param {Object} biz
     */
    _buildContactInfo(biz) {
        let html = '';

        if (biz.phone) {
            html += `<span class="inv-contact-item"><i class="bi bi-telephone-fill"></i> ${biz.phone}</span>`;
        }
        if (biz.email) {
            html += `<span class="inv-contact-item"><i class="bi bi-envelope-fill"></i> ${biz.email}</span>`;
        }
        if (biz.address) {
            html += `<span class="inv-contact-item"><i class="bi bi-geo-alt-fill"></i> ${biz.address}</span>`;
        }
        if (biz.social) {
            if (biz.social.instagram) {
                html += `<span class="inv-contact-item"><i class="bi bi-instagram"></i> ${biz.social.instagram}</span>`;
            }
            if (biz.social.facebook) {
                html += `<span class="inv-contact-item"><i class="bi bi-facebook"></i> ${biz.social.facebook}</span>`;
            }
            if (biz.social.whatsapp) {
                html += `<span class="inv-contact-item"><i class="bi bi-whatsapp"></i> ${biz.social.whatsapp}</span>`;
            }
        }

        this.dom.invContactInfo.innerHTML = html;
    },

    /* ──────────────────────────────────────────────
       INVOICE NUMBER GENERATION
    ────────────────────────────────────────────── */
    _generateInvoiceNumber() {
        const prefix = this.activeBusiness?.invoicePrefix || 'INV';
        const num = String(this.invoiceCounter).padStart(4, '0');
        const invoiceNum = `${prefix}-${num}`;
        this.dom.invoiceNumber.value = invoiceNum;
        this.invoiceCounter++;
    },

    /* ──────────────────────────────────────────────
       SIGNATURE UPLOAD HANDLER
    ────────────────────────────────────────────── */
    _bindSignatureEvents() {
        const input = this.dom.signatureInput;
        const removeBtn = this.dom.btnRemoveSignature;

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (evt) => {
                    this.signatureDataUrl = evt.target.result;
                    this.dom.signaturePreviewImg.src = this.signatureDataUrl;
                    this.dom.signaturePlaceholder.classList.add('hidden');
                    this.dom.signaturePreviewWrap.classList.remove('hidden');
                    this._updatePreview();
                };
                reader.readAsDataURL(file);
            }
        });

        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.signatureDataUrl = null;
            input.value = '';
            this.dom.signaturePreviewImg.src = '';
            this.dom.signaturePreviewWrap.classList.add('hidden');
            this.dom.signaturePlaceholder.classList.remove('hidden');
            this._updatePreview();
        });
    },

    /* ──────────────────────────────────────────────
       FORM EVENTS
    ────────────────────────────────────────────── */
    _bindFormEvents() {
        // All text / number inputs trigger preview update
        const formInputs = [
            'customerName', 'customerPhone', 'customerAddress',
            'invoiceNumber', 'invoiceDate', 'dueDate',
            'workmanship', 'discount', 'deliveryFee', 'taxRate', 'invoiceNotes',
        ];

        formInputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => this._updatePreview());
            }
        });

        // Add item button
        document.getElementById('btnAddItem').addEventListener('click', () => {
            this.addItemRow();
        });
    },

    /* ──────────────────────────────────────────────
       ITEM ROWS
    ────────────────────────────────────────────── */

    /**
     * Add a new item row to the items table.
     */
    addItemRow() {
        const rowId = ++this.itemIdCounter;
        const tr = document.createElement('tr');
        tr.className = 'item-row';
        tr.dataset.rowId = rowId;

        tr.innerHTML = `
            <td>
                <input type="text" class="item-desc" placeholder="Item description" data-row="${rowId}">
            </td>
            <td>
                <input type="number" class="item-qty" placeholder="1" min="0" step="any" data-row="${rowId}">
            </td>
            <td>
                <input type="number" class="item-price" placeholder="0" min="0" step="any" data-row="${rowId}">
            </td>
            <td>
                <div class="item-total-display" data-total-row="${rowId}">₦0.00</div>
            </td>
            <td>
                <button class="btn-remove-item" data-remove-row="${rowId}" title="Remove item">
                    <i class="bi bi-trash3"></i>
                </button>
            </td>
        `;

        this.dom.itemsBody.appendChild(tr);

        // Bind events for this row's inputs
        tr.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', () => {
                this._updateRowTotal(rowId);
                this._updatePreview();
            });
        });

        // Remove button
        tr.querySelector('.btn-remove-item').addEventListener('click', () => {
            this.removeItemRow(rowId);
        });

        // Focus on the description input
        tr.querySelector('.item-desc').focus();
    },

    /**
     * Remove an item row with animation.
     * @param {number} rowId
     */
    removeItemRow(rowId) {
        const row = this.dom.itemsBody.querySelector(`tr[data-row-id="${rowId}"]`);
        if (!row) return;

        // Don't allow removing the last row
        if (this.dom.itemsBody.children.length <= 1) {
            UIHelpers.showToast('You need at least one item row.', 'error');
            return;
        }

        row.classList.add('removing');
        row.addEventListener('animationend', () => {
            row.remove();
            this._updatePreview();
        });
    },

    /**
     * Update the total display for a specific row.
     * @param {number} rowId
     */
    _updateRowTotal(rowId) {
        const row = this.dom.itemsBody.querySelector(`tr[data-row-id="${rowId}"]`);
        if (!row) return;

        const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const total = qty * price;

        row.querySelector(`[data-total-row="${rowId}"]`).textContent = UIHelpers.formatCurrency(total);
    },

    /**
     * Collect all item data from the form.
     * @returns {Array<{desc: string, qty: number, price: number, total: number}>}
     */
    _getItemsData() {
        const items = [];
        const rows = this.dom.itemsBody.querySelectorAll('.item-row');

        rows.forEach(row => {
            const desc = row.querySelector('.item-desc').value.trim();
            const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
            const price = parseFloat(row.querySelector('.item-price').value) || 0;
            const total = qty * price;

            items.push({ desc, qty, price, total });
        });

        return items;
    },

    /* ──────────────────────────────────────────────
       LIVE PREVIEW UPDATE
    ────────────────────────────────────────────── */
    _updatePreview() {
        // ── Customer Info ──
        const custName = this.dom.customerName.value.trim();
        this.dom.invCustomerName.textContent = custName || '—';
        this.dom.invCustomerPhone.textContent = this.dom.customerPhone.value.trim();
        this.dom.invCustomerAddress.textContent = this.dom.customerAddress.value.trim();

        // ── Invoice Meta ──
        this.dom.invNumber.textContent = this.dom.invoiceNumber.value || 'INV-0001';
        this.dom.invDate.textContent = UIHelpers.formatDate(this.dom.invoiceDate.value) || '—';

        const dueDateVal = this.dom.dueDate.value;
        if (dueDateVal) {
            this.dom.invDueDateRow.style.display = 'flex';
            this.dom.invDueDate.textContent = UIHelpers.formatDate(dueDateVal);
        } else {
            this.dom.invDueDateRow.style.display = 'none';
        }

        // ── Items Table ──
        const items = this._getItemsData();
        this._renderPreviewItems(items);

        // ── Calculations ──
        const itemsSubtotal = items.reduce((sum, item) => sum + item.total, 0);
        const workmanship = parseFloat(this.dom.workmanship.value) || 0;
        const discount = parseFloat(this.dom.discount.value) || 0;
        const deliveryFee = parseFloat(this.dom.deliveryFee.value) || 0;
        const taxRate = parseFloat(this.dom.taxRate.value) || 0;

        const subtotal = itemsSubtotal;
        const afterWorkmanshipAndDelivery = subtotal + workmanship + deliveryFee - discount;
        const taxAmount = (taxRate / 100) * afterWorkmanshipAndDelivery;
        const grandTotal = afterWorkmanshipAndDelivery + taxAmount;

        this.dom.invSubtotal.textContent = UIHelpers.formatCurrency(subtotal);

        // Show/hide optional calculation rows
        if (workmanship > 0) {
            this.dom.invWorkmanshipRow.style.display = 'flex';
            this.dom.invWorkmanship.textContent = UIHelpers.formatCurrency(workmanship);
        } else {
            this.dom.invWorkmanshipRow.style.display = 'none';
        }

        if (discount > 0) {
            this.dom.invDiscountRow.style.display = 'flex';
            this.dom.invDiscount.textContent = `−${UIHelpers.formatCurrency(discount)}`;
        } else {
            this.dom.invDiscountRow.style.display = 'none';
        }

        if (deliveryFee > 0) {
            this.dom.invDeliveryRow.style.display = 'flex';
            this.dom.invDelivery.textContent = UIHelpers.formatCurrency(deliveryFee);
        } else {
            this.dom.invDeliveryRow.style.display = 'none';
        }

        if (taxRate > 0) {
            this.dom.invTaxRow.style.display = 'flex';
            this.dom.invTaxPercent.textContent = taxRate;
            this.dom.invTax.textContent = UIHelpers.formatCurrency(taxAmount);
        } else {
            this.dom.invTaxRow.style.display = 'none';
        }

        this.dom.invGrandTotal.textContent = UIHelpers.formatCurrency(grandTotal);

        // ── Signature Image ──
        if (this.signatureDataUrl) {
            this.dom.invSignatureImg.src = this.signatureDataUrl;
            this.dom.invSignatureImgWrap.style.display = 'flex';
        } else {
            this.dom.invSignatureImgWrap.style.display = 'none';
        }

        // ── Notes ──
        const notes = this.dom.invoiceNotes.value.trim();
        if (notes) {
            this.dom.invNotesSection.style.display = 'block';
            this.dom.invNotes.textContent = notes;
        } else {
            this.dom.invNotesSection.style.display = 'none';
        }
    },

    /**
     * Render items into the invoice preview table.
     * @param {Array} items
     */
    _renderPreviewItems(items) {
        const validItems = items.filter(i => i.desc || i.qty || i.price);

        if (validItems.length === 0) {
            this.dom.invItemsBody.innerHTML = `
                <tr class="inv-item-empty">
                    <td colspan="5">No items added yet</td>
                </tr>`;
            return;
        }

        this.dom.invItemsBody.innerHTML = validItems.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${item.desc || '—'}</td>
                <td>${item.qty || 0}</td>
                <td>${UIHelpers.formatCurrency(item.price)}</td>
                <td>${UIHelpers.formatCurrency(item.total)}</td>
            </tr>
        `).join('');
    },

    /* ──────────────────────────────────────────────
       FORM RESET
    ────────────────────────────────────────────── */
    _resetForm() {
        // Clear customer info
        this.dom.customerName.value = '';
        this.dom.customerPhone.value = '';
        this.dom.customerAddress.value = '';

        // Reset dates
        this.dom.invoiceDate.value = UIHelpers.todayISO();
        this.dom.dueDate.value = '';

        // Reset extras
        if (this.dom.workmanship) this.dom.workmanship.value = '';
        this.dom.discount.value = '';
        this.dom.deliveryFee.value = '';
        this.dom.taxRate.value = '';
        this.dom.invoiceNotes.value = '';

        // Reset signature
        this.signatureDataUrl = null;
        this.dom.signatureInput.value = '';
        this.dom.signaturePreviewImg.src = '';
        this.dom.signaturePreviewWrap.classList.add('hidden');
        this.dom.signaturePlaceholder.classList.remove('hidden');

        // Clear items and add one fresh row
        this.dom.itemsBody.innerHTML = '';
        this.addItemRow();

        // New invoice number
        this._generateInvoiceNumber();

        // Update preview
        this._updatePreview();

        UIHelpers.showToast('New invoice created!');
    },

    /* ──────────────────────────────────────────────
       EXPORT EVENTS
    ────────────────────────────────────────────── */
    _bindExportEvents() {
        const getInvNum = () => this.dom.invoiceNumber.value || 'invoice';

        // Desktop buttons
        document.getElementById('btnPdf').addEventListener('click', () => {
            ExportManager.downloadPDF(getInvNum());
        });
        document.getElementById('btnImg').addEventListener('click', () => {
            ExportManager.downloadImage(getInvNum());
        });
        document.getElementById('btnPrint').addEventListener('click', () => {
            ExportManager.printInvoice();
        });

        // Mobile buttons
        document.getElementById('btnPdfMobile').addEventListener('click', () => {
            ExportManager.downloadPDF(getInvNum());
        });
        document.getElementById('btnImgMobile').addEventListener('click', () => {
            ExportManager.downloadImage(getInvNum());
        });
        document.getElementById('btnPrintMobile').addEventListener('click', () => {
            ExportManager.printInvoice();
        });
    },
};

/* ═══════════════════════════════════════════════════════
   BOOT
   ═══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
    InvoiceApp.init();
});
