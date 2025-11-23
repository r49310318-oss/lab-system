
const app = {
    data: {},
    archives: [],
    currentView: 'dashboard',
    init() {
        try {
            this.loadData();
            this.navigate('dashboard');
        } catch (e) {
            console.error("Initialization Error:", e);
            alert("حدث خطأ أثناء تحميل البرنامج. سيتم إعادة تعيين البيانات لمحاولة الإصلاح.\n" + e.message);
            this.resetData();
            this.saveData();
            location.reload();
        }
    },
    loadData() {
        const saved = localStorage.getItem('labData');
        const savedArchives = localStorage.getItem('labArchives');
        if (saved) {
            try {
                this.data = JSON.parse(saved);
                if (!this.data) this.resetData();
            } catch (e) {
                console.error("Error parsing saved data", e);
                this.resetData();
            }
        } else {
            this.resetData();
        }
        if (savedArchives) {
            try {
                this.archives = JSON.parse(savedArchives);
                if (!Array.isArray(this.archives)) this.archives = [];
            } catch (e) {
                this.archives = [];
            }
        }
        if (!this.data.schoolInfo) {
            this.data.schoolInfo = { wilaya: '', schoolName: '', labTechName: '', year: '', address: '', phone: '' };
        }
    },
    resetData() {
        this.data = {
            schoolInfo: { wilaya: '', schoolName: '', labTechName: '', year: '', address: '', phone: '' },
            practicalWorks: [],
            dailyReports: [],
            inventoryRegister: [],
            stockCards: [],
            monthlyReports: [],
            prepRequests: []
        };
    },
    newData() {
        if (confirm('هل أنت متأكد من أنك تريد بدء بيانات جديدة؟ سيتم مسح الجداول الحالية (يمكنك حفظها في الأرشيف أولاً).')) {
            const currentSchoolInfo = { ...this.data.schoolInfo };
            this.resetData();
            this.data.schoolInfo = currentSchoolInfo;
            this.saveData();
            this.navigate(this.currentView);
            alert('تم تصفير الجداول بنجاح. يمكنك البدء بإدخال بيانات جديدة.');
        }
    },
    saveData() {
        localStorage.setItem('labData', JSON.stringify(this.data));
        localStorage.setItem('labArchives', JSON.stringify(this.archives));
    },
    saveToArchive() {
        const name = prompt('أدخل اسماً لهذا الملف (مثلاً: تقرير أكتوبر 2023):');
        if (name) {
            const archive = {
                id: Date.now(),
                name: name,
                date: new Date().toLocaleDateString('ar-DZ'),
                data: JSON.parse(JSON.stringify(this.data))
            };
            this.archives.unshift(archive);
            this.saveData();
            alert('تم الحفظ في الأرشيف بنجاح!');
            this.navigate('archives');
        }
    },
    deleteArchive(id) {
        if (confirm('هل أنت متأكد من حذف هذا الملف من الأرشيف؟')) {
            this.archives = this.archives.filter(a => a.id !== id);
            this.saveData();
            this.renderArchives();
        }
    },
    loadArchive(id) {
        if (confirm('هل تريد استرجاع هذا الملف؟ سيتم استبدال البيانات الحالية.')) {
            const archive = this.archives.find(a => a.id === id);
            if (archive) {
                this.data = JSON.parse(JSON.stringify(archive.data));
                this.saveData();
                alert(`تم استرجاع الملف "${archive.name}" بنجاح.`);
                this.navigate('dashboard');
            }
        }
    },
    // --- Backup System ---
    saveBackup() {
        const backup = {
            version: '1.0',
            date: new Date().toISOString(),
            data: this.data,
            archives: this.archives
        };
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", `lab_backup_${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    },
    triggerLoadBackup() {
        document.getElementById('backup-input').click();
    },
    loadBackup(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const backup = JSON.parse(e.target.result);
                // Validate backup structure
                if (backup.data && Array.isArray(backup.archives)) {
                    if (confirm('هل أنت متأكد من استرجاع النسخة الاحتياطية؟ سيتم استبدال جميع البيانات الحالية.')) {
                        this.data = backup.data;
                        this.archives = backup.archives;
                        this.saveData();
                        this.navigate('dashboard');
                        alert('تم استرجاع النسخة الاحتياطية بنجاح!');
                    }
                } else {
                    alert('ملف غير صالح. تأكد من اختيار ملف النسخة الاحتياطية الصحيح.');
                }
            } catch (err) {
                console.error(err);
                alert('حدث خطأ أثناء قراءة الملف.');
            }
            // Reset input
            event.target.value = '';
        };
        reader.readAsText(file);
    },
    navigate(view) {
        this.currentView = view;
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        const activeBtn = document.querySelector(`button[onclick="app.navigate('${view}')"]`);
        if (activeBtn) activeBtn.classList.add('active');
        const contentArea = document.getElementById('content-area');
        const pageTitle = document.getElementById('page-title');
        switch (view) {
            case 'dashboard':
                pageTitle.innerText = 'معلومات المؤسسة';
                contentArea.innerHTML = this.renderDashboard();
                break;
            case 'archives':
                pageTitle.innerText = 'الأرشيف';
                this.renderArchives();
                break;
            case 'practical-works':
                pageTitle.innerText = 'سجل الأعمال التطبيقية';
                contentArea.innerHTML = this.renderPracticalWorks();
                break;
            case 'daily-report':
                pageTitle.innerText = 'التقرير اليومي للمخابر';
                contentArea.innerHTML = this.renderDailyReport();
                break;
            case 'inventory-register':
                pageTitle.innerText = 'سجل جرد الأدوات والأجهزة';
                contentArea.innerHTML = this.renderInventoryRegister();
                break;
            case 'stock-card':
                pageTitle.innerText = 'بطاقة تخزين المواد الكيميائية';
                contentArea.innerHTML = this.renderStockCard();
                break;
            case 'monthly-report':
                pageTitle.innerText = 'التقرير الشهري للمواد الكيميائية';
                contentArea.innerHTML = this.renderMonthlyReport();
                break;
            case 'prep-request':
                pageTitle.innerText = 'طلب تحضير عمل تطبيقي';
                contentArea.innerHTML = this.renderPrepRequest();
                break;
        }
    },
    // --- Renderers ---
    renderHeader(title, subtitle = '') {
        const info = this.data.schoolInfo;
        return `
            <div class="paper-header">
                <div style="display:flex; justify-content:space-between; font-size:0.9rem; margin-bottom:10px;">
                    <span>الجمهورية الجزائرية الديمقراطية الشعبية</span>
                    <span>وزارة التربية الوطنية</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-top:10px; font-size: 0.95rem;">
                    <span>مديرية التربية لولاية: <b>${info.wilaya || '....................'}</b></span>
                    <span>المؤسسة: <b>${info.schoolName || '....................'}</b></span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-top:5px; font-size: 0.95rem;">
                    <span>السنة الدراسية: <b>${info.year || '....................'}</b></span>
                    <span>المخبري: <b>${info.labTechName || '....................'}</b></span>
                </div>
                <h2 style="margin-top:20px;">${title}</h2>
                ${subtitle ? `<h3>${subtitle}</h3>` : ''}
            </div>
        `;
    },
    renderFooter() {
        return `
            <div class="paper-footer" style="display:flex; justify-content:space-between; margin-top:40px; padding:0 20px; page-break-inside: avoid;">
                <div style="text-align:center;">
                    <p><b>المخبري</b></p>
                    <p style="margin-top:40px; color:#ccc;">(الإمضاء)</p>
                </div>
                <div style="text-align:center;">
                    <p><b>الناظر</b></p>
                    <p style="margin-top:40px; color:#ccc;">(الإمضاء)</p>
                </div>
                <div style="text-align:center;">
                    <p><b>المدير</b></p>
                    <p style="margin-top:40px; color:#ccc;">(الإمضاء)</p>
                </div>
            </div>
        `;
    },
    renderTableControls(tableId) {
        return `
            <div class="table-controls no-print">
                <button class="add-row-btn" onclick="app.addRow('${tableId}')">
                    <i class="fa-solid fa-plus"></i> إضافة سطر
                </button>
                <button class="btn-secondary" onclick="app.deleteLastRow('${tableId}')" style="background-color: #e74c3c;">
                    <i class="fa-solid fa-trash"></i> حذف سطر
                </button>
                <button class="btn-secondary" onclick="app.mergeCells('${tableId}')" style="background-color: #8e44ad;">
                    <i class="fa-solid fa-object-group"></i> دمج الخلايا
                </button>
            </div>
        `;
    },
    renderArchives() {
        const contentArea = document.getElementById('content-area');
        if (this.archives.length === 0) {
            contentArea.innerHTML = '<div class="form-container"><p style="text-align:center; padding:20px;">لا يوجد ملفات محفوظة في الأرشيف.</p></div>';
            return;
        }
        let html = '<div class="archive-list">';
        this.archives.forEach(archive => {
            html += `
                <div class="archive-card">
                    <div class="archive-header">
                        <span class="archive-title">${archive.name}</span>
                        <span class="archive-date">${archive.date}</span>
                    </div>
                    <div class="archive-actions">
                        <button class="btn-load" onclick="app.loadArchive(${archive.id})">
                            <i class="fa-solid fa-folder-open"></i> فتح
                        </button>
                        <button class="btn-delete" onclick="app.deleteArchive(${archive.id})">
                            <i class="fa-solid fa-trash"></i> حذف
                        </button>
                    </div>
                </div>
            `;
        });
        html += '</div>';
        contentArea.innerHTML = html;
    },
    renderDashboard() {
        const info = this.data.schoolInfo;
        return `
            <div class="form-container">
                <div class="paper-header"><h2>إعدادات المؤسسة</h2></div>
                <div class="form-meta" style="display: block;">
                    <div class="input-group" style="margin-bottom: 15px;"><label style="width: 200px;">مديرية التربية لولاية:</label><input type="text" id="dash-wilaya" value="${info.wilaya}" style="flex: 1;"></div>
                    <div class="input-group" style="margin-bottom: 15px;"><label style="width: 200px;">تسمية المؤسسة:</label><input type="text" id="dash-school" value="${info.schoolName}" style="flex: 1;"></div>
                    <div class="input-group" style="margin-bottom: 15px;"><label style="width: 200px;">اسم المخبري:</label><input type="text" id="dash-tech" value="${info.labTechName}" style="flex: 1;"></div>
                    <div class="input-group" style="margin-bottom: 15px;"><label style="width: 200px;">السنة الدراسية:</label><input type="text" id="dash-year" value="${info.year}" style="flex: 1;"></div>
                    <div class="input-group" style="margin-bottom: 15px;"><label style="width: 200px;">العنوان:</label><input type="text" id="dash-address" value="${info.address}" style="flex: 1;"></div>
                    <div class="input-group" style="margin-bottom: 15px;"><label style="width: 200px;">رقم الهاتف:</label><input type="text" id="dash-phone" value="${info.phone}" style="flex: 1;"></div>
                </div>
                <div style="text-align: center; margin-top: 30px;">
                    <button class="btn-primary" onclick="app.saveSchoolInfo()" style="margin: 0 auto; padding: 15px 40px;"><i class="fa-solid fa-save"></i> حفظ المعلومات</button>
                </div>
            </div>
        `;
    },
    saveSchoolInfo() {
        this.data.schoolInfo = {
            wilaya: document.getElementById('dash-wilaya').value,
            schoolName: document.getElementById('dash-school').value,
            labTechName: document.getElementById('dash-tech').value,
            year: document.getElementById('dash-year').value,
            address: document.getElementById('dash-address').value,
            phone: document.getElementById('dash-phone').value
        };
        this.saveData();
        alert('تم حفظ معلومات المؤسسة بنجاح');
    },
    renderPracticalWorks() {
        return `
            <div class="form-container">
                ${this.renderHeader('سجل الأعمال التطبيقية')}
                <table class="data-table" id="practical-works-table">
                    <thead>
                        <tr>
                            <th width="5%">الرقم</th><th>اسم الأستاذ</th><th>القسم</th><th>التوقيت</th><th>موضوع التجربة</th><th>الأجهزة و الأدوات</th><th width="5%">العدد</th><th>المواد الكيميائية</th><th width="10%">الكمية</th><th width="10%">تاريخ التحضير</th><th width="10%">تاريخ العمل</th><th>الملاحظة</th>
                        </tr>
                    </thead>
                    <tbody>${this.generateRows('practicalWorks', 12)}</tbody>
                </table>
                ${this.renderTableControls('practical-works-table')}
                ${this.renderFooter()}
            </div>
        `;
    },
    renderDailyReport() {
        return `
            <div class="form-container">
                ${this.renderHeader('التقرير اليومي للمخابر')}
                <h3 style="margin-bottom:10px;">1- الدروس التطبيقية:</h3>
                <table class="data-table" id="daily-report-table">
                    <thead><tr><th>الأستاذ</th><th>القسم</th><th>التوقيت</th><th>موضوع التجربة</th><th>الأجهزة والمواد الكيميائية المستعملة</th><th>ملاحظات</th></tr></thead>
                    <tbody>${this.generateRows('dailyReports', 6)}</tbody>
                </table>
                ${this.renderTableControls('daily-report-table')}
                <h3 style="margin: 20px 0 10px;">2- التكسير:</h3><div contenteditable="true" style="border-bottom:1px dotted #000; min-height:30px; margin-bottom:10px;"></div>
                <h3 style="margin: 20px 0 10px;">المشتريات:</h3>
                <div style="display:flex; gap:20px;"><div style="flex:1; border:1px solid #000; padding:10px;">التنسيق المالي: ....................</div><div style="flex:1; border:1px solid #000; padding:10px;">المبلغ: ....................</div></div>
                ${this.renderFooter()}
            </div>
        `;
    },
    renderInventoryRegister() {
        return `
            <div class="form-container">
                ${this.renderHeader('<span style="background-color: yellow; padding: 0 5px;">سجل جرد الأدوات والأجهزة بالمخبر (موجود بالمكاتب)</span>')}
                <p style="text-align: right; margin: 20px 0 10px; font-weight: bold; font-size: 11pt;">مقسم كما يلي :</p>
                <table class="data-table" id="inventory-register-table">
                    <thead><tr><th>رقم الجرد</th><th>تاريخ الدخول</th><th>تعيين الشئ المجرود (الجهاز)</th><th>مصدره</th><th>قيمته</th><th>تخصيصه</th><th>خروجه</th><th>ملاحظات</th></tr></thead>
                    <tbody>${this.generateRows('inventoryRegister', 8)}</tbody>
                </table>
                ${this.renderTableControls('inventory-register-table')}
                ${this.renderFooter()}
            </div>
        `;
    },
    renderStockCard() {
        return `
            <div class="form-container">
                ${this.renderHeader('بطاقة تخزين المواد الكيميائية')}
                <div class="form-meta">
                    <div class="input-group"><label>الاسم الكيميائي:</label> <input type="text"></div>
                    <div class="input-group"><label>الرقم:</label> <input type="text"></div>
                    <div class="input-group"><label>الصيغة الكيميائية:</label> <input type="text"></div>
                    <div class="input-group"><label>النقاوة:</label> <input type="text"></div>
                    <div class="input-group"><label>الكثافة:</label> <input type="text"></div>
                    <div class="input-group"><label>الكتلة المولية:</label> <input type="text"></div>
                </div>
                <table class="data-table" id="stock-card-table">
                    <thead>
                        <tr><th colspan="2">المدخول</th><th colspan="4">المخروج</th><th rowspan="2" width="15%">الملاحظات</th></tr>
                        <tr><th>التاريخ</th><th>الكمية</th><th>التاريخ</th><th>الكمية</th><th>المخزون</th><th>الأستاذ</th></tr>
                    </thead>
                    <tbody>${this.generateRows('stockCards', 7)}</tbody>
                </table>
                ${this.renderTableControls('stock-card-table')}
                ${this.renderFooter()}
            </div>
        `;
    },
    renderMonthlyReport() {
        return `
            <div class="form-container">
                ${this.renderHeader('التقرير الشهري للمواد الكيميائية')}
                <div class="form-meta"><div class="input-group"><label>الشهر:</label> <input type="text"></div></div>
                <table class="data-table" id="monthly-report-table">
                    <thead>
                        <tr><th rowspan="2">التاريخ</th><th rowspan="2">المواد الكيميائية المستعملة</th><th rowspan="2">الصيغة الكيميائية</th><th colspan="3">الخروج</th><th rowspan="2">ملاحظات</th></tr>
                        <tr><th>الجهة المستفيدة</th><th>القسم</th><th>الكمية المستعملة</th></tr>
                    </thead>
                    <tbody>${this.generateRows('monthlyReports', 7)}</tbody>
                </table>
                ${this.renderTableControls('monthly-report-table')}
                ${this.renderFooter()}
            </div>
        `;
    },
    renderPrepRequest() {
        return `
            <div class="form-container">
                ${this.renderHeader('طلب تحضير عمل تطبيقي')}
                <div class="form-meta">
                    <div class="input-group"><label>تاريخ العمل:</label> <input type="date"></div>
                    <div class="input-group"><label>القسم:</label> <input type="text"></div>
                    <div class="input-group" style="width:100%"><label>موضوع التجربة:</label> <input type="text" style="width:80%"></div>
                </div>
                <table class="data-table" id="prep-request-table">
                    <thead><tr><th width="50%">المواد الكيميائية</th><th width="50%">الأدوات والأجهزة</th></tr></thead>
                    <tbody>${this.generateRows('prepRequests', 2)}</tbody>
                </table>
                ${this.renderTableControls('prep-request-table')}
                ${this.renderFooter()}
            </div>
        `;
    },
    // --- Core Logic ---
    generateRows(key, colCount) {
        let rowsHTML = '';
        const savedRows = this.data[key] || [];
        const rowCount = Math.max(savedRows.length, 10);
        for (let i = 0; i < rowCount; i++) {
            rowsHTML += '<tr>';
            const rowData = savedRows[i];
            if (rowData) {
                // Render saved cells (supports merged cells)
                rowData.forEach(cellData => {
                    let content = '';
                    let rowspan = 1;
                    let colspan = 1;
                    if (typeof cellData === 'object' && cellData !== null) {
                        content = cellData.v || '';
                        rowspan = cellData.r || 1;
                        colspan = cellData.c || 1;
                    } else {
                        content = cellData || ''; // Backward compatibility
                    }
                    rowsHTML += `<td contenteditable="true" ${rowspan > 1 ? `rowspan="${rowspan}"` : ''} ${colspan > 1 ? `colspan="${colspan}"` : ''}>${content}</td>`;
                });
            } else {
                // Render empty row
                for (let j = 0; j < colCount; j++) {
                    rowsHTML += `<td contenteditable="true"></td>`;
                }
            }
            rowsHTML += '</tr>';
        }
        return rowsHTML;
    },
    scrapeTableData(tableId) {
        const table = document.getElementById(tableId);
        if (!table) return [];
        const tbody = table.getElementsByTagName('tbody')[0];
        const rows = tbody.getElementsByTagName('tr');
        const data = [];
        for (let i = 0; i < rows.length; i++) {
            const cells = rows[i].children;
            const rowData = [];
            for (let j = 0; j < cells.length; j++) {
                const cell = cells[j];
                const rowspan = parseInt(cell.getAttribute('rowspan')) || 1;
                const colspan = parseInt(cell.getAttribute('colspan')) || 1;
                rowData.push({
                    v: cell.innerText.trim(),
                    r: rowspan,
                    c: colspan
                });
            }
            data.push(rowData);
        }
        return data;
    },
    // --- Table Controls ---
    addRow(tableId) {
        const table = document.getElementById(tableId).getElementsByTagName('tbody')[0];
        const newRow = table.insertRow();
        const prevRow = table.rows[table.rows.length - 2];
        const cellsToAdd = prevRow ? prevRow.cells.length : 10;
        for (let i = 0; i < cellsToAdd; i++) {
            const cell = newRow.insertCell(i);
            cell.contentEditable = "true";
        }
    },
    deleteLastRow(tableId) {
        const table = document.getElementById(tableId).getElementsByTagName('tbody')[0];
        if (table.rows.length > 1) {
            table.deleteRow(-1);
        } else {
            alert('لا يمكن حذف السطر الأخير');
        }
    },
    // --- Advanced Merge Logic ---
    getGridModel(table) {
        const grid = [];
        const rows = table.getElementsByTagName('tbody')[0].rows;
        for (let r = 0; r < rows.length; r++) {
            if (!grid[r]) grid[r] = [];
            const row = rows[r];
            let domIndex = 0;
            for (let c = 0; ; c++) {
                // Skip occupied slots
                while (grid[r][c]) c++;
                if (domIndex >= row.cells.length) break;
                const cell = row.cells[domIndex];
                const rowspan = parseInt(cell.getAttribute('rowspan')) || 1;
                const colspan = parseInt(cell.getAttribute('colspan')) || 1;
                for (let i = 0; i < rowspan; i++) {
                    for (let j = 0; j < colspan; j++) {
                        if (!grid[r + i]) grid[r + i] = [];
                        grid[r + i][c + j] = { cell: cell, isMain: (i === 0 && j === 0) };
                    }
                }
                domIndex++;
            }
        }
        return grid;
    },
    mergeCells(tableId) {
        const sel = window.getSelection();
        let startCell = null;
        let endCell = null;
        // 1. Try to get selection from range
        if (sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            const startNode = range.startContainer;
            const endNode = range.endContainer;
            // Helper to find TD
            const findTD = (node) => {
                while (node && node.nodeName !== 'TD') node = node.parentNode;
                return node;
            };
            startCell = findTD(startNode);
            endCell = findTD(endNode);
        }
        if (!startCell) {
            alert('الرجاء تحديد خلية أو مجموعة خلايا للدمج');
            return;
        }
        // If single cell selected, ask for dimensions
        if (startCell === endCell) {
            const r = prompt('عدد الصفوف للدمج (عمودياً):', '1');
            const c = prompt('عدد الأعمدة للدمج (أفقياً):', '1');
            if (!r || !c) return;
            this.performMerge(tableId, startCell, parseInt(r), parseInt(c));
        } else {
            // Calculate dimensions from selection
            const table = document.getElementById(tableId);
            const grid = this.getGridModel(table);
            let p1 = null, p2 = null;
            // Find coords
            for (let r = 0; r < grid.length; r++) {
                for (let c = 0; c < grid[r].length; c++) {
                    if (grid[r][c] && grid[r][c].cell === startCell) p1 = { r, c };
                    if (grid[r][c] && grid[r][c].cell === endCell) p2 = { r, c };
                }
            }
            if (p1 && p2) {
                const minR = Math.min(p1.r, p2.r);
                const maxR = Math.max(p1.r, p2.r);
                const minC = Math.min(p1.c, p2.c);
                const maxC = Math.max(p1.c, p2.c);
                const targetCell = grid[minR][minC].cell;
                const rowSpan = maxR - minR + 1;
                const colSpan = maxC - minC + 1;
                if (confirm(`هل تريد دمج ${rowSpan} صفوف و ${colSpan} أعمدة؟`)) {
                    this.performMerge(tableId, targetCell, rowSpan, colSpan);
                }
            } else {
                alert('تعذر تحديد نطاق الدمج. الرجاء استخدام طريقة تحديد الأرقام.');
            }
        }
    },
    performMerge(tableId, startCell, rowSpan, colSpan) {
        const table = document.getElementById(tableId);
        const grid = this.getGridModel(table);
        // Find start coords
        let startR = -1, startC = -1;
        for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < grid[r].length; c++) {
                if (grid[r][c] && grid[r][c].cell === startCell) {
                    startR = r; startC = c; break;
                }
            }
            if (startR !== -1) break;
        }
        if (startR === -1) return;
        // Validate bounds
        if (startR + rowSpan > grid.length) {
            alert('لا يمكن الدمج خارج حدود الجدول');
            return;
        }
        // Collect cells to remove
        const cellsToRemove = new Set();
        for (let i = 0; i < rowSpan; i++) {
            for (let j = 0; j < colSpan; j++) {
                if (i === 0 && j === 0) continue; // Skip start cell
                const slot = grid[startR + i] && grid[startR + i][startC + j];
                if (slot && slot.cell !== startCell) {
                    cellsToRemove.add(slot.cell);
                }
            }
        }
        // Apply
        startCell.rowSpan = rowSpan;
        startCell.colSpan = colSpan;
        cellsToRemove.forEach(cell => cell.remove());
    },
    saveCurrentForm() {
        let activeKey = '';
        let tableId = '';
        switch (this.currentView) {
            case 'practical-works': activeKey = 'practicalWorks'; tableId = 'practical-works-table'; break;
            case 'daily-report': activeKey = 'dailyReports'; tableId = 'daily-report-table'; break;
            case 'inventory-register': activeKey = 'inventoryRegister'; tableId = 'inventory-register-table'; break;
            case 'stock-card': activeKey = 'stockCards'; tableId = 'stock-card-table'; break;
            case 'monthly-report': activeKey = 'monthlyReports'; tableId = 'monthly-report-table'; break;
            case 'prep-request': activeKey = 'prepRequests'; tableId = 'prep-request-table'; break;
        }
        if (activeKey && tableId) {
            this.data[activeKey] = this.scrapeTableData(tableId);
            if (activeKey === 'practicalWorks') this.syncReports();
            this.saveData();
            alert('تم حفظ البيانات بنجاح!');
        }
    },
    syncReports() {
        const pwData = this.data.practicalWorks || [];
        const dailyData = [];
        pwData.forEach(row => {
            // Handle object structure
            const getVal = (idx) => (row[idx] && typeof row[idx] === 'object') ? row[idx].v : (row[idx] || '');
            const teacher = getVal(1);
            const subject = getVal(4);
            if (!teacher && !subject) return;
            const equip = getVal(5);
            const chem = getVal(7);
            const equipAndChem = [equip, chem].filter(Boolean).join(' + ');
            // Create simple cells for daily report (no merge inheritance)
            dailyData.push([
                { v: teacher, r: 1, c: 1 },
                { v: getVal(2), r: 1, c: 1 },
                { v: getVal(3), r: 1, c: 1 },
                { v: subject, r: 1, c: 1 },
                { v: equipAndChem, r: 1, c: 1 },
                { v: getVal(11), r: 1, c: 1 }
            ]);
        });
        this.data.dailyReports = dailyData;
    },
    exportData() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.data));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "lab_data_backup.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    },
    exportToDoc() {
        const content = document.getElementById('content-area').innerHTML;
        const pageTitle = document.getElementById('page-title').innerText;
        const header = `
            <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
            <head>
                <meta charset='utf-8'>
                <title>${pageTitle}</title>
                <style>
                    body { font-family: Arial, sans-serif; direction: rtl; font-size: 11pt; line-height: 1.2; }
                    .form-container { padding: 0; }
                    .paper-header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #eee; padding-bottom: 10px; }
                    .paper-header h2 { font-size: 14pt; margin: 5px 0; color: black; }
                    .paper-header h3 { font-size: 12pt; color: #555; font-weight: normal; margin: 5px 0; }
                    .paper-header div { display: flex; justify-content: space-between; margin: 5px 0; font-size: 11pt; }
                    table { border-collapse: collapse; width: 100%; margin-top: 20px; font-size: 11pt; }
                    td, th { border: 1px solid black; padding: 4px; text-align: center; }
                    th { background-color: #f8f9fa; font-weight: bold; }
                    .paper-footer { display: flex; justify-content: space-between; margin-top: 40px; padding: 0 20px; }
                    .paper-footer div { text-align: center; width: 30%; }
                    .form-meta { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 20px; }
                    .input-group { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
                    .input-group label { font-weight: bold; }
                    .no-print { display: none; }
                    @page { mso-page-orientation: portrait; margin: 1cm; }
                </style>
            </head>
            <body>
        `;
        const footer = "</body></html>";
        const sourceHTML = header + content + footer;
        const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
        const fileDownload = document.createElement("a");
        document.body.appendChild(fileDownload);
        fileDownload.href = source;
        fileDownload.download = `${pageTitle}.doc`;
        fileDownload.click();
        document.body.removeChild(fileDownload);
    },
    attachTableEvents(tableId) { }
};
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
