
// Copyright: Nguyen Trung Hieu (MrZ298) - lythayhieu@gmail.com
// ==========================================
// CONTENT-MANAGER.JS: Quản lý Nội dung Lớp, Auth 4 Cấp (BGH/GVBM/GVCN/CB), Báo bài & Khảo sát (V6)
// ==========================================

// ==========================================
// 1. BIỂU MẪU & KHẢO SÁT TRỰC TUYẾN (GVCN & PH/HS)
// ==========================================
async function submitNewForm() {
    if (IS_SCHOOL_HUB) return;
    let titleElem = document.getElementById('formTitleInput'), urlElem = document.getElementById('formUrlInput'), btnSubmit = document.getElementById('btnSubmitForm');
    if (!titleElem || !urlElem) return;
    let title = titleElem.value.trim(), url = urlElem.value.trim();
    if (!title || !url) { alert("Vui lòng nhập tên biểu mẫu và đường dẫn URL!"); return; }

    let parsedUrl = parseGoogleDriveLink(url) || url, authorName = (currentUser && currentUser.name) ? formatAuthorDisplay(currentUser.name) : "GVCN";
    if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.innerText = "⏳ Đang lưu..."; }

    try {
        let docSnap = await getClassDocRef(CURRENT_CLASS_ID).get(), currentForms = [];
        if (docSnap.exists && docSnap.data().formsList && Array.isArray(docSnap.data().formsList)) currentForms = docSnap.data().formsList;
        else if (Array.isArray(formsList)) currentForms = [...formsList];

        let maxId = currentForms.length > 0 ? Math.max(...currentForms.map(f => (Number(f.id) || 0))) : 0;
        currentForms.unshift({ id: maxId + 1, title, url: parsedUrl, author: authorName });
        formsList = currentForms;

        await getClassDocRef(CURRENT_CLASS_ID).set({ banners: banners || [], formsList: currentForms, scheduleUrl: scheduleUrl || "" }, { merge: true });
        alert("Đăng biểu mẫu thành công!"); titleElem.value = ""; urlElem.value = ""; renderAdminFormsList();
    } catch (err) { alert("Lỗi khi lưu biểu mẫu: " + err.message); }
    finally { if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerText = "🚀 Đăng Biểu Mẫu"; } }
}

async function deleteFormItem(id) {
    if (IS_SCHOOL_HUB) return;
    if (confirm("Bạn có chắc chắn muốn xóa biểu mẫu này?")) {
        try {
            formsList = formsList.filter(f => f.id !== id);
            await getClassDocRef(CURRENT_CLASS_ID).set({ banners: banners || [], formsList, scheduleUrl: scheduleUrl || "" }, { merge: true });
            renderAdminFormsList();
        } catch (err) { alert("Lỗi khi xóa: " + err.message); }
    }
}

function renderAdminFormsList() {
    let container = document.getElementById('adminFormsListContainer'); if (!container) return; container.innerHTML = '';
    if (!formsList || formsList.length === 0) { container.innerHTML = '<p style="color:#6c757d; font-size:0.8rem;">Chưa có biểu mẫu nào.</p>'; return; }
    formsList.forEach(form => {
        container.innerHTML += `<div class="card-item" style="padding:6px 10px;"><div class="card-info" style="flex:1;"><h4 style="font-size:0.82rem;">📄 ${form.title}</h4><span style="font-size:0.68rem;">🔗 ${form.url}</span></div><button class="menu-btn btn-del" style="padding:3px 6px; font-size:0.7rem;" onclick="deleteFormItem(${form.id})">Xóa</button></div>`;
    });
}

function addSurveyOptionInput() {
    let container = document.getElementById('surveyOptionsContainer');
    if (!container) return;
    let count = container.querySelectorAll('.survey-opt-row').length + 1;
    let row = document.createElement('div');
    row.className = 'survey-opt-row';
    row.style.cssText = 'display:flex; gap:6px; align-items:center;';
    row.innerHTML = `<input type="text" class="survey-opt-input" placeholder="Phương án ${count}..." style="flex:1;"><button type="button" class="btn-clear-icon" onclick="removeSurveyOptionInput(this)" title="Xóa phương án">✖</button>`;
    container.appendChild(row);
}

function removeSurveyOptionInput(btn) {
    let container = document.getElementById('surveyOptionsContainer');
    if (!container) return;
    if (container.querySelectorAll('.survey-opt-row').length <= 2) {
        alert("Khảo sát cần có ít nhất 2 phương án lựa chọn!");
        return;
    }
    btn.closest('.survey-opt-row').remove();
}

async function createNewSurvey() {
    if (IS_SCHOOL_HUB) return;
    let title = (document.getElementById('surveyTitleInput') ? document.getElementById('surveyTitleInput').value : '').trim();
    let desc = (document.getElementById('surveyDescInput') ? document.getElementById('surveyDescInput').value : '').trim();
    let allowMultiple = document.getElementById('surveyAllowMulti') ? document.getElementById('surveyAllowMulti').checked : false;
    let allowNote = document.getElementById('surveyAllowNote') ? document.getElementById('surveyAllowNote').checked : false;
    let deadline = (document.getElementById('surveyDeadlineInput') ? document.getElementById('surveyDeadlineInput').value : '').trim();

    let options = [];
    document.querySelectorAll('.survey-opt-input').forEach(inp => {
        let v = inp.value.trim();
        if (v) options.push(v);
    });

    if (!title) { alert("Vui lòng nhập câu hỏi / tiêu đề khảo sát!"); return; }
    if (options.length < 2) { alert("Vui lòng nhập ít nhất 2 phương án lựa chọn!"); return; }

    let btn = document.getElementById('btnCreateSurvey');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang phát hành..."; }

    try {
        let docId = "srv_" + Date.now();
        await getClassColRef("surveys").doc(docId).set({
            id: Date.now(),
            title,
            description: desc,
            options,
            allowMultiple,
            allowNote,
            deadline,
            isClosed: false,
            responses: [],
            createdAt: new Date().toLocaleString('vi-VN'),
            createdTimestamp: Date.now(),
            author: formatAuthorDisplay(currentUser ? currentUser.name : "GVCN")
        });
        alert("✅ Đã phát hành khảo sát thành công!");
        renderContentB();
    } catch (err) {
        alert("Lỗi khi tạo khảo sát: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "🚀 Phát hành khảo sát"; }
    }
}

function normalizeStudentTitleCase(str) {
    return String(str || '').trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

async function submitUserSurveyVote(docId) {
    let srv = surveys.find(s => s.docId === docId);
    if (!srv) return;
    if (srv.isClosed) { alert("Cuộc khảo sát này đã chốt kết quả!"); return; }

    let nameInput = document.getElementById(`srvStudentName_${docId}`);
    let noteInput = document.getElementById(`srvStudentNote_${docId}`);
    let rawName = nameInput ? nameInput.value.trim() : '';
    if (!rawName) { alert("Vui lòng nhập Họ và tên học sinh trước khi gửi bình chọn!"); if (nameInput) nameInput.focus(); return; }
    let studentName = normalizeStudentTitleCase(rawName);
    let noteVal = noteInput ? noteInput.value.trim() : '';

    let selectedIndices = [];
    document.querySelectorAll(`input[name="srvOpt_${docId}"]:checked`).forEach(el => {
        selectedIndices.push(parseInt(el.value, 10));
    });
    if (selectedIndices.length === 0) { alert("Vui lòng chọn ít nhất một phương án!"); return; }

    let responses = Array.isArray(srv.responses) ? [...srv.responses] : [];
    let normTarget = normalizeVietnameseText(studentName);
    let existingIdx = responses.findIndex(r => normalizeVietnameseText(r.studentName) === normTarget);

    if (existingIdx !== -1) {
        if (!confirm(`Học sinh "${studentName}" đã gửi bình chọn trước đó. Bạn có muốn cập nhật lại lựa chọn mới không?`)) return;
        responses[existingIdx] = {
            studentName,
            selectedIndices,
            note: noteVal,
            submittedAt: new Date().toLocaleString('vi-VN')
        };
    } else {
        responses.push({
            studentName,
            selectedIndices,
            note: noteVal,
            submittedAt: new Date().toLocaleString('vi-VN')
        });
    }

    try {
        await getClassColRef("surveys").doc(docId).update({ responses });
        alert("✅ Đã ghi nhận phản hồi khảo sát của học sinh " + studentName + "!");
    } catch (err) {
        alert("Lỗi khi gửi bình chọn: " + err.message);
    }
}

async function toggleSurveyClosedState(docId, closeState) {
    try {
        await getClassColRef("surveys").doc(docId).update({ isClosed: Boolean(closeState) });
        alert(closeState ? "🔒 Đã chốt khảo sát!" : "🔓 Đã mở lại khảo sát!");
    } catch (err) { alert("Lỗi thao tác: " + err.message); }
}

async function deleteSurveyItem(docId) {
    if (!confirm("Bạn có chắc chắn muốn xóa cuộc khảo sát này và toàn bộ dữ liệu phản hồi?")) return;
    try {
        await getClassColRef("surveys").doc(docId).delete();
        alert("Đã xóa khảo sát!");
    } catch (err) { alert("Lỗi khi xóa: " + err.message); }
}

function openSurveyResponsesModal(docId, filterIdx = 'ALL') {
    activeSurveyResponsesDocId = docId;
    surveyResponseOptionFilter = filterIdx;
    renderSurveyResponsesModalContent();
    let m = document.getElementById('surveyResponsesModal');
    if (m) m.style.display = 'flex';
}

function closeSurveyResponsesModal() {
    activeSurveyResponsesDocId = null;
    let m = document.getElementById('surveyResponsesModal');
    if (m) m.style.display = 'none';
}

function renderSurveyResponsesModalContent() {
    if (!activeSurveyResponsesDocId) return;
    let srv = surveys.find(s => s.docId === activeSurveyResponsesDocId);
    if (!srv) { closeSurveyResponsesModal(); return; }

    let titleEl = document.getElementById('surveyResponsesTitle');
    let filterBar = document.getElementById('surveyResponsesFilterBar');
    let bodyEl = document.getElementById('surveyResponsesBody');
    if (titleEl) titleEl.innerText = `📊 Chi tiết phản hồi: ${srv.title}`;

    let responses = Array.isArray(srv.responses) ? srv.responses : [];
    let options = Array.isArray(srv.options) ? srv.options : [];

    if (filterBar) {
        let chips = `<button type="button" class="filter-chip-btn ${surveyResponseOptionFilter === 'ALL' ? 'active' : ''}" onclick="openSurveyResponsesModal('${srv.docId}', 'ALL')">Tất cả (${responses.length})</button>`;
        options.forEach((opt, idx) => {
            let cnt = responses.filter(r => Array.isArray(r.selectedIndices) && r.selectedIndices.includes(idx)).length;
            chips += `<button type="button" class="filter-chip-btn ${surveyResponseOptionFilter === idx ? 'active' : ''}" onclick="openSurveyResponsesModal('${srv.docId}', ${idx})">${opt} (${cnt})</button>`;
        });
        filterBar.innerHTML = chips;
    }

    let filtered = surveyResponseOptionFilter === 'ALL'
        ? responses.map((r, realIdx) => ({ ...r, realIdx }))
        : responses.map((r, realIdx) => ({ ...r, realIdx })).filter(r => Array.isArray(r.selectedIndices) && r.selectedIndices.includes(surveyResponseOptionFilter));

    if (bodyEl) {
        if (filtered.length === 0) {
            bodyEl.innerHTML = `<p style="text-align:center; color:var(--text-sub); padding:18px;">Chưa có học sinh nào trong nhóm lọc này.</p>`;
        } else {
            bodyEl.innerHTML = `
                <div class="exam-table-wrap" style="max-height:52vh;">
                    <table class="exam-table">
                        <thead>
                            <tr>
                                <th style="width:10%;">STT</th>
                                <th style="width:28%;">Họ tên học sinh</th>
                                <th style="width:32%;">Phương án đã chọn</th>
                                <th style="width:22%;">Ghi chú / Thời gian</th>
                                <th style="width:8%;">Xóa</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((r, i) => {
                                let chosenText = (r.selectedIndices || []).map(idx => options[idx] || '').filter(Boolean).join('; ');
                                return `
                                    <tr>
                                        <td>${i + 1}</td>
                                        <td style="text-align:left; font-weight:700;">${r.studentName}</td>
                                        <td style="text-align:left; color:var(--primary); font-weight:600;">${chosenText}</td>
                                        <td style="font-size:0.74rem;">${r.note ? `<div>💬 ${r.note}</div>` : ''}<div style="color:var(--text-sub);">${r.submittedAt || ''}</div></td>
                                        <td><button type="button" class="btn-clear-icon" style="width:24px; height:24px; font-size:0.72rem;" onclick="deleteSingleSurveyResponse('${srv.docId}', ${r.realIdx})" title="Xóa phản hồi này">✖</button></td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }
    }
}

async function deleteSingleSurveyResponse(docId, realIdx) {
    let srv = surveys.find(s => s.docId === docId);
    if (!srv || !Array.isArray(srv.responses)) return;
    if (!confirm("Xóa phản hồi của học sinh này?")) return;
    let updated = [...srv.responses];
    updated.splice(realIdx, 1);
    try {
        await getClassColRef("surveys").doc(docId).update({ responses: updated });
        setTimeout(() => renderSurveyResponsesModalContent(), 200);
    } catch (err) { alert("Lỗi khi xóa: " + err.message); }
}

function exportSurveyExcel(docId) {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel đang tải, vui lòng thử lại sau 2 giây!"); return; }
    let srv = surveys.find(s => s.docId === docId);
    if (!srv) return;
    let responses = Array.isArray(srv.responses) ? srv.responses : [];
    let options = Array.isArray(srv.options) ? srv.options : [];
    let cName = currentClassMeta.className || CURRENT_CLASS_ID;

    let rows = responses.map((r, idx) => ({
        "STT": idx + 1,
        "Lớp": cName,
        "Họ tên học sinh": r.studentName || "",
        "Phương án lựa chọn": (r.selectedIndices || []).map(i => options[i] || '').filter(Boolean).join('; '),
        "Ghi chú": r.note || "",
        "Thời gian gửi": r.submittedAt || ""
    }));

    if (rows.length === 0) {
        rows.push({ "STT": 1, "Lớp": cName, "Họ tên học sinh": "(Chưa có dữ liệu)", "Phương án lựa chọn": "", "Ghi chú": "", "Thời gian gửi": "" });
    }

    let summaryRows = options.map((opt, idx) => {
        let count = responses.filter(r => Array.isArray(r.selectedIndices) && r.selectedIndices.includes(idx)).length;
        let pct = responses.length > 0 ? ((count / responses.length) * 100).toFixed(1) + "%" : "0%";
        return { "Phương án": opt, "Số lượng chọn": count, "Tỷ lệ (%)": pct };
    });

    let wb = XLSX.utils.book_new();
    let ws1 = XLSX.utils.json_to_sheet(rows);
    let ws2 = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, ws1, "DanhSach_PhanHoi");
    XLSX.utils.book_append_sheet(wb, ws2, "ThongKe_TyLe");
    XLSX.writeFile(wb, `KhaoSat_${cName}_${srv.id || 'Export'}.xlsx`);
}

// ==========================================
// 2. QUẢN LÝ ĐA LINK ẢNH, THÔNG BÁO (GHIM, CHỦ ĐỀ, PDF), ALBUM & TKB
// ==========================================
function initMultiNotiRows() {
    let container = document.getElementById('multiNotiLinksContainer'); if (!container) return; container.innerHTML = '';
    [...currentMultiLinks, ""].forEach(link => {
        let row = document.createElement('div'); row.className = 'multi-link-row'; row.style.cssText = 'display:flex; gap:6px; align-items:center;';
        row.innerHTML = `<input type="text" class="multi-input-link" value="${link}" placeholder="Dán link ảnh..." style="flex:1;" oninput="autoPreviewMultiNoti(this)"><button type="button" class="menu-btn" style="padding:5px 8px; font-size:0.75rem; background:#457b9d;" onclick="previewMultiNotiLink(this)">👁️ Xem</button><button type="button" class="btn-clear-icon" onclick="removeMultiNotiRow(this)">✖</button>`;
        container.appendChild(row);
    });
}

function initMultiAlbumRows() {
    let container = document.getElementById('multiAlbumLinksContainer'); if (!container) return; container.innerHTML = '';
    (currentAlbumLinks.length > 0 ? [...currentAlbumLinks, ""] : [""]).forEach(link => {
        let row = document.createElement('div'); row.className = 'multi-album-row'; row.style.cssText = 'display:flex; gap:6px; align-items:center;';
        row.innerHTML = `<input type="text" class="multi-album-input" value="${link}" placeholder="Dán link ảnh..." style="flex:1;" oninput="autoPreviewMultiAlbum(this)"><button type="button" class="menu-btn" style="padding:5px 8px; font-size:0.75rem; background:#457b9d;" onclick="previewSingleAlbumLink(this)">👁️ Xem</button><button type="button" class="btn-clear-icon" onclick="removeMultiAlbumRow(this)">✖</button>`;
        container.appendChild(row);
    });
}

function initMultiBannerRows() {
    let container = document.getElementById('multiBannerLinksContainer'); if (!container) return; container.innerHTML = '';
    (currentBannerLinks.length > 0 ? [...currentBannerLinks, ""] : [""]).forEach(link => {
        let row = document.createElement('div'); row.className = 'multi-banner-row'; row.style.cssText = 'display:flex; gap:6px; align-items:center;';
        row.innerHTML = `<input type="text" class="multi-banner-input" value="${link}" placeholder="Dán link banner..." style="flex:1;" oninput="autoPreviewMultiBanner(this)"><button type="button" class="menu-btn" style="padding:5px 8px; font-size:0.75rem; background:#457b9d;" onclick="previewSingleBannerLink(this)">👁️ Xem</button><button type="button" class="btn-clear-icon" onclick="removeMultiBannerRow(this)">✖</button>`;
        container.appendChild(row);
    });
}

function handleMultiNotiInput(inputElem) {
    let row = inputElem.closest('.multi-link-row'), container = document.getElementById('multiNotiLinksContainer'), allRows = container.querySelectorAll('.multi-link-row');
    if (row === allRows[allRows.length - 1] && inputElem.value.trim().length > 0) {
        let newRow = document.createElement('div'); newRow.className = 'multi-link-row'; newRow.style.cssText = 'display:flex; gap:6px; align-items:center;';
        newRow.innerHTML = `<input type="text" class="multi-input-link" placeholder="Dán link tiếp theo..." style="flex:1;" oninput="autoPreviewMultiNoti(this)"><button type="button" class="menu-btn" style="padding:5px 8px; font-size:0.75rem; background:#457b9d;" onclick="previewMultiNotiLink(this)">👁️ Xem</button><button type="button" class="btn-clear-icon" onclick="removeMultiNotiRow(this)">✖</button>`;
        container.appendChild(newRow);
    }
}

function handleMultiAlbumInput(inputElem) {
    let row = inputElem.closest('.multi-album-row'), container = document.getElementById('multiAlbumLinksContainer'), allRows = container.querySelectorAll('.multi-album-row');
    if (row === allRows[allRows.length - 1] && inputElem.value.trim().length > 0) {
        let newRow = document.createElement('div'); newRow.className = 'multi-album-row'; newRow.style.cssText = 'display:flex; gap:6px; align-items:center;';
        newRow.innerHTML = `<input type="text" class="multi-album-input" placeholder="Dán link tiếp theo..." style="flex:1;" oninput="autoPreviewMultiAlbum(this)"><button type="button" class="menu-btn" style="padding:5px 8px; font-size:0.75rem; background:#457b9d;" onclick="previewSingleAlbumLink(this)">👁️ Xem</button><button type="button" class="btn-clear-icon" onclick="removeMultiAlbumRow(this)">✖</button>`;
        container.appendChild(newRow);
    }
}

function handleMultiBannerInput(inputElem) {
    let row = inputElem.closest('.multi-banner-row'), container = document.getElementById('multiBannerLinksContainer'), allRows = container.querySelectorAll('.multi-banner-row');
    if (row === allRows[allRows.length - 1] && inputElem.value.trim().length > 0) {
        let newRow = document.createElement('div'); newRow.className = 'multi-banner-row'; newRow.style.cssText = 'display:flex; gap:6px; align-items:center;';
        newRow.innerHTML = `<input type="text" class="multi-banner-input" placeholder="Dán link banner tiếp..." style="flex:1;" oninput="autoPreviewMultiBanner(this)"><button type="button" class="menu-btn" style="padding:5px 8px; font-size:0.75rem; background:#457b9d;" onclick="previewSingleBannerLink(this)">👁️ Xem</button><button type="button" class="btn-clear-icon" onclick="removeMultiBannerRow(this)">✖</button>`;
        container.appendChild(newRow);
    }
}

function autoPreviewMultiNoti(inputElem) {
    let link = inputElem.value.trim(), previewBox = document.getElementById('multiNotiPreviewBox'); if (!previewBox) return;
    previewBox.innerHTML = link ? `<img src="${parseGoogleDriveLink(link)}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${parseGoogleDriveLink(link)}')">` : `<span style="font-size:0.8rem; color:#aaa;">Chưa có ảnh xem trước</span>`;
    handleMultiNotiInput(inputElem);
}

function autoPreviewMultiAlbum(inputElem) {
    let link = inputElem.value.trim(), previewBox = document.getElementById('multiAlbumPreviewBox'); if (!previewBox) return;
    previewBox.innerHTML = link ? `<img src="${parseGoogleDriveLink(link)}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${parseGoogleDriveLink(link)}')">` : `<span style="font-size:0.8rem; color:#aaa;">Chưa có ảnh xem trước</span>`;
    handleMultiAlbumInput(inputElem);
}

function autoPreviewMultiBanner(inputElem) {
    let link = inputElem.value.trim(), previewBox = document.getElementById('multiBannerPreviewBox'); if (!previewBox) return;
    previewBox.innerHTML = link ? `<img src="${parseGoogleDriveLink(link)}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${parseGoogleDriveLink(link)}')">` : `<span style="font-size:0.8rem; color:#aaa;">Chưa có ảnh xem trước</span>`;
    handleMultiBannerInput(inputElem);
}

function previewMultiNotiLink(btn) { autoPreviewMultiNoti(btn.closest('.multi-link-row').querySelector('.multi-input-link')); }
function previewSingleAlbumLink(btn) { autoPreviewMultiAlbum(btn.closest('.multi-album-row').querySelector('.multi-album-input')); }
function previewSingleBannerLink(btn) { autoPreviewMultiBanner(btn.closest('.multi-banner-row').querySelector('.multi-banner-input')); }

function removeMultiNotiRow(btn) { let row = btn.closest('.multi-link-row'); if (document.querySelectorAll('.multi-link-row').length > 1) row.remove(); else row.querySelector('.multi-input-link').value = ''; }
function removeMultiAlbumRow(btn) { let row = btn.closest('.multi-album-row'); if (document.querySelectorAll('.multi-album-row').length > 1) row.remove(); else row.querySelector('.multi-album-input').value = ''; }
function removeMultiBannerRow(btn) { let row = btn.closest('.multi-banner-row'); if (document.querySelectorAll('.multi-banner-row').length > 1) row.remove(); else row.querySelector('.multi-banner-input').value = ''; }

function clearAlbumInputs() {
    currentAlbumLinks = []; initMultiAlbumRows();
    let fInp = document.getElementById('albumLocalFilesInput'); if (fInp) fInp.value = '';
    let pBox = document.getElementById('multiAlbumPreviewBox'); if (pBox) pBox.innerHTML = '<span style="font-size:0.8rem; color:#aaa;">Chưa có ảnh xem trước</span>';
}

async function clearBanners() {
    if (confirm("Xóa toàn bộ ảnh banner?")) {
        banners = []; currentBannerLinks = []; await saveSettingsToFirebase(); initMultiBannerRows();
        let pBox = document.getElementById('multiBannerPreviewBox'); if (pBox) pBox.innerHTML = '<span style="font-size:0.8rem; color:#aaa;">Chưa có ảnh xem trước</span>';
        renderBannerSlideshow(); alert("Đã xóa toàn bộ banner!");
    }
}

function submitMultiNotiImages() {
    let arr = []; document.querySelectorAll('.multi-input-link').forEach(inp => { if (inp.value.trim()) arr.push(parseGoogleDriveLink(inp.value.trim())); });
    currentMultiLinks = arr; alert(`Đã nhận ${arr.length} ảnh thông báo!`); switchView(currentUser.role === 'admin' ? 'admin_post' : 'sub_post');
}

async function previewBannerFileWithCheck(input) {
    if (input.files && input.files[0]) {
        try {
            let compressed = await compressImageFileToDataUrl(input.files[0], 1440, 0.8);
            let pBox = document.getElementById('multiBannerPreviewBox');
            if (pBox) pBox.innerHTML = `<img src="${compressed}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${compressed}')">`;
        } catch (err) {
            alert(err.message);
            input.value = "";
        }
    }
}

async function previewScheduleFileWithCheck(input) {
    if (input.files && input.files[0]) {
        try {
            let compressed = await compressImageFileToDataUrl(input.files[0], 1600, 0.82);
            let box = document.getElementById('schedulePreviewArea');
            if (box) box.innerHTML = `<img src="${compressed}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${compressed}')">`;
        } catch (err) {
            alert(err.message);
            input.value = "";
        }
    }
}

function previewScheduleLink() {
    let link = document.getElementById('scheduleLinkInput').value.trim(), box = document.getElementById('schedulePreviewArea');
    if (!box) return;
    box.innerHTML = link ? `<img src="${parseGoogleDriveLink(link)}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${parseGoogleDriveLink(link)}')">` : (scheduleUrl ? `<img src="${scheduleUrl}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:4px; cursor:pointer;" onclick="openZoomModal('${scheduleUrl}')">` : '<span style="color:#6c757d; font-size:0.8rem;">Chưa có ảnh TKB.</span>');
}

async function submitNotification() {
    let title = document.getElementById('postTitle').value.trim();
    let category = document.getElementById('postCategorySelect') ? document.getElementById('postCategorySelect').value : 'Chung';
    let isPinned = document.getElementById('postPinCheckbox') ? document.getElementById('postPinCheckbox').checked : false;
    let content = document.getElementById('postContent').innerHTML.trim();
    let pdfUrl = document.getElementById('postPdfInput').value.trim();
    let fileInput = document.getElementById('postMediaFile');
    if (!title) { alert("Vui lòng nhập tiêu đề!"); return; }

    let processSave = async (mediaArray, mediaType, finalPdfUrl) => {
        try {
            if (editingNotiId !== null) {
                let item = notifications.find(n => n.id === editingNotiId);
                if (item && item.docId) {
                    let updateData = { title, category, isPinned, content, pdfUrl: finalPdfUrl };
                    if (mediaArray.length > 0) { updateData.mediaUrl = mediaArray; updateData.mediaType = mediaType; }
                    await getClassColRef("notifications").doc(item.docId).update(updateData);
                    alert("Đã cập nhật thông báo!");
                }
            } else {
                let maxId = notifications.length > 0 ? Math.max(...notifications.map(n => n.id || 0)) : 0, newId = maxId + 1, now = new Date();
                let dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
                await getClassColRef("notifications").doc("noti_" + newId).set({
                    id: newId, title, category, isPinned, content, pdfUrl: finalPdfUrl,
                    timestamp: Date.now(), date: dateStr,
                    author: formatAuthorDisplay(currentUser.name),
                    mediaUrl: mediaArray, mediaType: mediaType || ''
                });
                alert("Đăng thông báo thành công!");
            }
            editingNotiId = null; currentMultiLinks = []; tempPostTitle = ""; tempPostContent = ""; tempPostPdf = ""; tempPostCategory = "Chung";
            switchView(currentUser.role === 'admin' ? 'admin_manage_noti' : 'sub_manage_noti');
        } catch (err) { alert("Lỗi khi lưu: " + err.message); }
    };

    try {
        if (currentMultiLinks.length > 0) {
            await processSave(currentMultiLinks, 'image', pdfUrl);
        } else if (fileInput && fileInput.files && fileInput.files.length > 0) {
            let uploadedImages = [];
            let uploadedPdfDataUrl = pdfUrl;
            for (let i = 0; i < fileInput.files.length; i++) {
                let f = fileInput.files[i];
                let res = await readLocalMediaFileSmart(f, 1360);
                if (res.isPdf) {
                    uploadedPdfDataUrl = res.dataUrl;
                } else {
                    uploadedImages.push(res.dataUrl);
                }
            }
            await processSave(uploadedImages, uploadedImages.length > 0 ? 'image' : '', uploadedPdfDataUrl);
        } else {
            let existingMediaUrl = [], existingMediaType = "";
            if (editingNotiId !== null) {
                let oldItem = notifications.find(n => n.id === editingNotiId);
                if (oldItem) { existingMediaUrl = Array.isArray(oldItem.mediaUrl) ? oldItem.mediaUrl : (oldItem.mediaUrl ? [oldItem.mediaUrl] : []); existingMediaType = oldItem.mediaType; }
            }
            await processSave(existingMediaUrl, existingMediaType, pdfUrl);
        }
    } catch (err) {
        alert(err.message);
    }
}

async function togglePinNotification(docId, pinState) {
    try {
        await getClassColRef("notifications").doc(docId).update({ isPinned: Boolean(pinState) });
    } catch (err) { alert("Lỗi ghim thông báo: " + err.message); }
}

async function previewAlbumLocalFiles(input) {
    if (!input.files || input.files.length === 0) return;
    let pBox = document.getElementById('multiAlbumPreviewBox');
    try {
        let firstCompressed = await compressImageFileToDataUrl(input.files[0], 1280, 0.78);
        if (pBox) pBox.innerHTML = `<div style="text-align:center;"><img src="${firstCompressed}" style="max-width:100%; max-height:190px; object-fit:contain; border-radius:4px;"><div style="font-size:0.75rem; font-weight:700; color:var(--primary); margin-top:4px;">Đã chọn ${input.files.length} ảnh từ thiết bị</div></div>`;
    } catch (err) {
        alert(err.message);
        input.value = "";
    }
}

async function submitDynamicBatchAlbum() {
    let title = document.getElementById('albumBatchTitle').value.trim();
    let localInput = document.getElementById('albumLocalFilesInput');
    let linksArray = [];
    document.querySelectorAll('.multi-album-input').forEach(inp => { if (inp.value.trim()) linksArray.push(parseGoogleDriveLink(inp.value.trim())); });

    if (!title) { alert("Vui lòng nhập tên Album!"); return; }

    try {
        if (localInput && localInput.files && localInput.files.length > 0) {
            for (let i = 0; i < localInput.files.length; i++) {
                let comp = await compressImageFileToDataUrl(localInput.files[i], 1280, 0.78);
                linksArray.push(comp);
            }
        }
    } catch (err) {
        alert(err.message);
        return;
    }

    if (linksArray.length === 0) { alert("Vui lòng chọn ảnh từ máy hoặc dán ít nhất 1 link ảnh!"); return; }

    try {
        if (editingAlbumId !== null) {
            let albItem = albums.find(a => a.docId === editingAlbumId || a.id === editingAlbumId);
            if (albItem && albItem.docId) { await getClassColRef("albums").doc(albItem.docId).update({ title, mediaUrl: linksArray[0] }); alert("Cập nhật album thành công!"); }
        } else {
            let batch = db.batch();
            linksArray.forEach((link, idx) => {
                let newDocId = "alb_" + (Date.now() + idx);
                batch.set(getClassColRef("albums").doc(newDocId), { id: Date.now() + idx, title: linksArray.length > 1 ? `${title} (${idx + 1}/${linksArray.length})` : title, mediaUrl: link, type: 'image', author: formatAuthorDisplay(currentUser.name) });
            });
            await batch.commit(); alert(`Đã đăng thành công ${linksArray.length} ảnh!`);
        }
        editingAlbumId = null; tempAlbumTitle = ""; currentAlbumLinks = []; switchView(currentUser.role === 'admin' ? 'admin_manage_album' : 'home');
    } catch (err) { alert("Lỗi khi lưu album: " + err.message); }
}

function startEditAlbum(docId) {
    editingAlbumId = docId; let albItem = albums.find(a => a.docId === docId || a.id === docId);
    if (albItem) { tempAlbumTitle = albItem.title.replace(/\s\(\d+\/\d+\)$/, ''); currentAlbumLinks = [albItem.mediaUrl]; }
    switchView(currentUser.role === 'admin' ? 'admin_album' : 'sub_album');
}

async function deleteAlbumItem(docId) {
    if (confirm("Xóa ảnh này?")) {
        try { await getClassColRef("albums").doc(docId).delete(); } catch (err) { alert("Lỗi khi xóa: " + err.message); }
    }
}

function changeAlbum(step) {
    if (albums.length === 0) return;
    albumIndex = (albumIndex + step + albums.length) % albums.length;
    renderContentB();
}

async function saveDynamicBanners() {
    let fileInput = document.getElementById('bannerFileInput'), linksArray = [];
    document.querySelectorAll('.multi-banner-input').forEach(inp => { if (inp.value.trim()) linksArray.push(parseGoogleDriveLink(inp.value.trim())); });

    if (fileInput && fileInput.files && fileInput.files[0]) {
        try {
            let compressed = await compressImageFileToDataUrl(fileInput.files[0], 1440, 0.8);
            banners.unshift(compressed);
            await saveSettingsToFirebase();
            alert("Đã lưu banner!");
            renderBannerSlideshow();
        } catch (err) {
            alert(err.message);
        }
        return;
    }
    if (linksArray.length > 0) { banners = [...linksArray]; await saveSettingsToFirebase(); alert("Đã lưu danh sách banner!"); renderBannerSlideshow(); }
    else { alert("Vui lòng đính kèm ít nhất 1 banner!"); }
}

async function saveSchedule() {
    let linkInput = document.getElementById('scheduleLinkInput').value.trim(), fileInput = document.getElementById('scheduleFileInput');
    let newSchedVal = "";
    if (fileInput && fileInput.files && fileInput.files[0]) {
        try {
            newSchedVal = await compressImageFileToDataUrl(fileInput.files[0], 1600, 0.82);
        } catch (err) {
            alert(err.message);
            return;
        }
    } else if (linkInput) {
        newSchedVal = parseGoogleDriveLink(linkInput);
    } else {
        alert("Vui lòng dán link hoặc chọn file TKB!");
        return;
    }
    scheduleUrl = newSchedVal;
    scheduleMeta = {
        scheduleUrl: newSchedVal,
        updatedDate: new Date().toLocaleDateString('vi-VN'),
        updatedTimestamp: Date.now(),
        viewedHsIds: [],
        viewedPhIds: []
    };
    await getClassDocRef(CURRENT_CLASS_ID).set({
        className: currentClassMeta.className || CURRENT_CLASS_ID,
        banners: banners || [],
        formsList: formsList || [],
        scheduleUrl: scheduleUrl,
        scheduleMeta: scheduleMeta
    }, { merge: true });
    alert("Đăng TKB thành công!");
    renderContentB();
}

async function deleteSchedule() {
    if (!scheduleUrl) { alert("Chưa có TKB để xóa!"); return; }
    if (confirm("Xóa TKB này?")) { scheduleUrl = ""; await saveSettingsToFirebase(); alert("Đã xóa TKB!"); renderContentB(); }
}

// ==========================================
// 3. LUỒNG BÁO BÀI THEO MÔN & NGÀY HOÀN THÀNH (GVBM, GVCN, CÁN BỘ LỚP, PH/HS)
// ==========================================
function ensureTeacherRuleRowsInit() {
    if (!Array.isArray(teacherSendHwRules) || teacherSendHwRules.length === 0) {
        teacherSendHwRules = [{ id: Date.now(), classes: [], dueDate: getDefaultNextSchoolDayIso() }];
    }
    if (!Array.isArray(teacherSendExamRules) || teacherSendExamRules.length === 0) {
        teacherSendExamRules = [{ id: Date.now() + 1, classes: [], examType: '', round: '', examDate: '' }];
    }
}

function addTeacherRuleRow(mode) {
    if (mode === 'hw') {
        teacherSendHwRules.push({ id: Date.now() + Math.random(), classes: [], dueDate: getDefaultNextSchoolDayIso() });
    } else {
        teacherSendExamRules.push({ id: Date.now() + Math.random(), classes: [], examType: '', round: '', examDate: '' });
    }
    renderContentB();
}

function removeOrClearTeacherRuleRow(mode, idx) {
    let arr = mode === 'hw' ? teacherSendHwRules : teacherSendExamRules;
    if (!arr[idx]) return;
    if (arr.length > 1) {
        arr.splice(idx, 1);
    } else {
        arr[0].classes = [];
        if (mode === 'hw') arr[0].dueDate = getDefaultNextSchoolDayIso();
        else { arr[0].examType = ''; arr[0].round = ''; arr[0].examDate = ''; }
    }
    renderContentB();
}

function openTeacherClassPickerModal(mode, ruleIdx) {
    activeClassPickerMode = mode;
    activeClassPickerRuleIndex = ruleIdx;
    let body = document.getElementById('teacherClassPickerBody');
    if (!body) return;

    let assigned = (currentUser && Array.isArray(currentUser.assignedClasses)) ? currentUser.assignedClasses : [];
    if (assigned.length === 0) {
        alert("Bạn chưa khai báo danh sách lớp phụ trách trong mục Tài khoản. Vui lòng nhập danh sách lớp trước!");
        return;
    }

    let arr = mode === 'hw' ? teacherSendHwRules : teacherSendExamRules;
    let selectedSet = new Set((arr[ruleIdx] && Array.isArray(arr[ruleIdx].classes)) ? arr[ruleIdx].classes : []);

    body.innerHTML = assigned.map(cId => `
        <label class="picker-class-chip">
            <input type="checkbox" class="teacher-picker-chk" value="${cId}" ${selectedSet.has(cId) ? 'checked' : ''}>
            <span>${cId}</span>
        </label>
    `).join('');

    let m = document.getElementById('teacherClassPickerModal');
    if (m) m.style.display = 'flex';
}

function closeTeacherClassPickerModal() {
    let m = document.getElementById('teacherClassPickerModal');
    if (m) m.style.display = 'none';
}

function toggleSelectAllTeacherPickerClasses() {
    let chks = document.querySelectorAll('.teacher-picker-chk');
    let allChecked = Array.from(chks).every(c => c.checked);
    chks.forEach(c => c.checked = !allChecked);
}

function confirmTeacherClassPicker() {
    let selected = [];
    document.querySelectorAll('.teacher-picker-chk:checked').forEach(c => selected.push(c.value));
    let arr = activeClassPickerMode === 'hw' ? teacherSendHwRules : teacherSendExamRules;
    if (arr[activeClassPickerRuleIndex]) {
        arr[activeClassPickerRuleIndex].classes = selected;
    }
    closeTeacherClassPickerModal();
    renderContentB();
}

function openRichUploadHelperModal(targetEditorId) {
    activeRichUploadTargetId = targetEditorId;
    let inp = document.getElementById('inpRichHelperFile');
    let st = document.getElementById('richHelperUploadStatus');
    if (inp) inp.value = '';
    if (st) st.innerText = '';
    let m = document.getElementById('richUploadHelperModal');
    if (m) m.style.display = 'flex';
}

function closeRichUploadHelperModal() {
    let m = document.getElementById('richUploadHelperModal');
    if (m) m.style.display = 'none';
}

async function confirmRichHelperUpload() {
    let inp = document.getElementById('inpRichHelperFile');
    let st = document.getElementById('richHelperUploadStatus');
    let btn = document.getElementById('btnConfirmRichHelperUpload');
    if (!inp || !inp.files || !inp.files[0]) { alert("Vui lòng chọn file ảnh hoặc PDF!"); return; }

    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang xử lý..."; }
    try {
        let res = await readLocalMediaFileSmart(inp.files[0], 1360);
        let editor = document.getElementById(activeRichUploadTargetId);
        if (editor) {
            let curHtml = editor.innerHTML.trim();
            let topLine = curHtml ? curHtml : "<div><br></div>";
            let attachBlock = res.isPdf
                ? `<div data-attached-pdf="${res.dataUrl}" style="margin-top:10px; padding:8px; background:var(--bg-sub); border:1px solid var(--border-card); border-radius:6px;"><b>📄 Tài liệu PDF đính kèm: ${res.name}</b></div>`
                : `<div style="margin-top:10px;"><img src="${res.dataUrl}" style="max-width:100%; border-radius:6px; cursor:pointer;" onclick="openZoomModal('${res.dataUrl}')"></div>`;
            editor.innerHTML = `${topLine}${attachBlock}`;
            // Đặt con trỏ vào dòng đầu tiên để GV nhập thêm nội dung phía trên
            editor.focus();
        }
        if (st) st.innerText = "✅ Đã chèn file vào nội dung!";
        closeRichUploadHelperModal();
    } catch (err) {
        alert(err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "📥 Chèn vào nội dung"; }
    }
}

async function submitTeacherSendHomework() {
    if (!currentUser || currentUser.role !== 'gvbm') return;
    let validRules = teacherSendHwRules.filter(r => Array.isArray(r.classes) && r.classes.length > 0 && r.dueDate);
    if (validRules.length === 0) {
        alert("Vui lòng chọn ít nhất 1 lớp và Ngày hoàn thành!");
        return;
    }

    let driveLink = (document.getElementById('gvbmHwDriveInput') ? document.getElementById('gvbmHwDriveInput').value : '').trim();
    let editor = document.getElementById('gvbmHwEditor');
    let contentHtml = editor ? editor.innerHTML.trim() : '';
    if ((!contentHtml || contentHtml === '<br>' || contentHtml === '<div><br></div>') && !driveLink) {
        alert("Vui lòng nhập nội dung báo bài hoặc đính kèm tài liệu!");
        return;
    }

    let btn = document.getElementById('btnSubmitGvbmHw');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang gửi..."; }

    try {
        let nowMs = Date.now();
        let nowStr = new Date().toLocaleString('vi-VN');
        let isEditing = Boolean(teacherEditingDispatchDocId);
        let dispatchId = teacherEditingDispatchDocId || ("disp_hw_" + nowMs);
        let subjectName = currentUser.subject || "Bộ môn";
        let teacherName = currentUser.name;

        // Nếu đang chỉnh sửa bài cũ: xóa các bản ghi cũ ở các lớp trước khi ghi đè bản mới
        if (isEditing) {
            let oldDoc = await db.collection("teachers").doc(currentUser.teacherId).collection("dispatched_homeworks").doc(dispatchId).get();
            if (oldDoc.exists && Array.isArray(oldDoc.data().rules)) {
                let oldClasses = new Set();
                oldDoc.data().rules.forEach(r => (r.classes || []).forEach(c => oldClasses.add(c)));
                for (let oldC of oldClasses) {
                    try {
                        await getClassColRef("daily_homework_items", oldC).doc(dispatchId).delete();
                    } catch (e) {}
                }
            }
        }

        let batch = db.batch();
        let targetSummaryList = [];

        validRules.forEach(rule => {
            let expectedPublishDate = shiftIsoDate(rule.dueDate, -1);
            rule.classes.forEach(classId => {
                targetSummaryList.push(`${classId} (${formatIsoToDDMMYYYY(rule.dueDate)})`);
                let itemRef = getClassColRef("daily_homework_items", classId).doc(dispatchId);
                batch.set(itemRef, {
                    dispatchId,
                    subject: subjectName,
                    contentHtml,
                    driveLink,
                    dueDate: rule.dueDate,
                    expectedPublishDate,
                    senderRole: "GVBM",
                    senderDisplay: "GVBM",
                    senderName: teacherName,
                    teacherId: currentUser.teacherId,
                    createdTimestamp: nowMs,
                    updatedTimestamp: nowMs,
                    isUpdated: isEditing,
                    createdDateStr: nowStr
                });
            });
        });

        let masterRef = db.collection("teachers").doc(currentUser.teacherId).collection("dispatched_homeworks").doc(dispatchId);
        batch.set(masterRef, {
            dispatchId,
            subject: subjectName,
            contentHtml,
            driveLink,
            rules: validRules.map(r => ({ classes: [...r.classes], dueDate: r.dueDate })),
            targetSummary: targetSummaryList.join(', '),
            createdTimestamp: nowMs,
            updatedTimestamp: nowMs,
            isUpdated: isEditing,
            createdDateStr: nowStr
        });

        await batch.commit();

        // Reset form & thông báo popup
        teacherEditingDispatchDocId = null;
        teacherSendHwRules = [{ id: Date.now(), classes: [], dueDate: getDefaultNextSchoolDayIso() }];
        if (document.getElementById('gvbmHwDriveInput')) document.getElementById('gvbmHwDriveInput').value = '';
        if (editor) editor.innerHTML = '';

        alert(isEditing ? "✅ Đã cập nhật và gửi lại báo bài đến các lớp!" : "✅ Báo bài đã được gửi đến các lớp!");
        renderContentB();
    } catch (err) {
        alert("Lỗi khi gửi báo bài: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "🚀 Gửi"; }
    }
}

async function submitTeacherSendExam() {
    if (!currentUser || currentUser.role !== 'gvbm') return;
    let validRules = teacherSendExamRules.filter(r => {
        if (!Array.isArray(r.classes) || r.classes.length === 0 || !r.examType) return false;
        if (r.examType !== 'HK1' && r.examType !== 'HK2' && !r.examDate) return false;
        return true;
    });

    if (validRules.length === 0) {
        alert("Vui lòng chọn ít nhất 1 lớp, Loại kiểm tra và Ngày kiểm tra!");
        return;
    }

    let driveLink = (document.getElementById('gvbmExamDriveInput') ? document.getElementById('gvbmExamDriveInput').value : '').trim();
    let editor = document.getElementById('gvbmExamEditor');
    let contentHtml = editor ? editor.innerHTML.trim() : '';

    let btn = document.getElementById('btnSubmitGvbmExam');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang gửi..."; }

    try {
        let nowMs = Date.now();
        let now = new Date();
        let createdDateStr = formatDateToDDMMYY(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
        let isEditing = Boolean(teacherEditingDispatchDocId);
        let dispatchId = teacherEditingDispatchDocId || ("disp_ex_" + nowMs);
        let subjectName = currentUser.subject || "Bộ môn";
        let teacherName = currentUser.name;

        if (isEditing) {
            let oldDoc = await db.collection("teachers").doc(currentUser.teacherId).collection("dispatched_exams").doc(dispatchId).get();
            if (oldDoc.exists && Array.isArray(oldDoc.data().rules)) {
                let oldClasses = new Set();
                oldDoc.data().rules.forEach(r => (r.classes || []).forEach(c => oldClasses.add(c)));
                for (let oldC of oldClasses) {
                    try {
                        await getClassColRef("exam_schedules", oldC).doc(dispatchId).delete();
                    } catch (e) {}
                }
            }
        }

        let batch = db.batch();
        let targetSummaryList = [];

        validRules.forEach(rule => {
            let isHk = (rule.examType === 'HK1' || rule.examType === 'HK2');
            let finalExamType = rule.examType;
            if ((rule.examType === 'HK1-KTTX' || rule.examType === 'HK2-KTTX') && rule.round) {
                finalExamType = `${rule.examType} lần ${rule.round}`;
            }

            rule.classes.forEach(classId => {
                targetSummaryList.push(`${classId} (${finalExamType}${isHk ? '' : ' - ' + formatIsoToDDMMYYYY(rule.examDate)})`);
                let examRef = getClassColRef("exam_schedules", classId).doc(dispatchId);
                batch.set(examRef, {
                    dispatchId,
                    examDate: isHk ? 'Theo lịch thi' : rule.examDate,
                    createdDate: createdDateStr,
                    createdTimestamp: nowMs,
                    updatedTimestamp: nowMs,
                    isUpdated: isEditing,
                    examType: finalExamType,
                    subject: subjectName,
                    content: contentHtml,
                    contentFileUrl: driveLink ? parseGoogleDriveLink(driveLink) : '',
                    hkFileUrl: isHk && driveLink ? parseGoogleDriveLink(driveLink) : '',
                    hkSubjectList: [],
                    author: `GVBM ${teacherName}`
                });
            });
        });

        let masterRef = db.collection("teachers").doc(currentUser.teacherId).collection("dispatched_exams").doc(dispatchId);
        batch.set(masterRef, {
            dispatchId,
            subject: subjectName,
            contentHtml,
            driveLink,
            rules: validRules.map(r => ({ classes: [...r.classes], examType: r.examType, round: r.round || '', examDate: r.examDate || '' })),
            targetSummary: targetSummaryList.join(', '),
            createdTimestamp: nowMs,
            updatedTimestamp: nowMs,
            isUpdated: isEditing,
            createdDateStr
        });

        await batch.commit();

        teacherEditingDispatchDocId = null;
        teacherSendExamRules = [{ id: Date.now(), classes: [], examType: '', round: '', examDate: '' }];
        if (document.getElementById('gvbmExamDriveInput')) document.getElementById('gvbmExamDriveInput').value = '';
        if (editor) editor.innerHTML = '';

        alert(isEditing ? "✅ Đã cập nhật và gửi lại thông báo kiểm tra đến các lớp!" : "✅ Thông báo KT đã được gửi đến các lớp!");
        renderContentB();
    } catch (err) {
        alert("Lỗi khi gửi thông báo kiểm tra: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "🚀 Gửi"; }
    }
}

async function startEditTeacherDispatch(type, dispatchId) {
    if (!currentUser || currentUser.role !== 'gvbm') return;
    try {
        let colName = type === 'hw' ? 'dispatched_homeworks' : 'dispatched_exams';
        let doc = await db.collection("teachers").doc(currentUser.teacherId).collection(colName).doc(dispatchId).get();
        if (!doc.exists) { alert("Không tìm thấy dữ liệu bản ghi này!"); return; }
        let data = doc.data();
        teacherEditingDispatchDocId = dispatchId;

        if (type === 'hw') {
            teacherSendHwRules = (Array.isArray(data.rules) && data.rules.length > 0)
                ? data.rules.map((r, i) => ({ id: Date.now() + i, classes: [...(r.classes || [])], dueDate: r.dueDate || '' }))
                : [{ id: Date.now(), classes: [], dueDate: getDefaultNextSchoolDayIso() }];
            window.__pendingGvbmEditHw = { contentHtml: data.contentHtml || '', driveLink: data.driveLink || '' };
            switchView('gvbm_send_hw');
        } else {
            teacherSendExamRules = (Array.isArray(data.rules) && data.rules.length > 0)
                ? data.rules.map((r, i) => ({ id: Date.now() + i, classes: [...(r.classes || [])], examType: r.examType || '', round: r.round || '', examDate: r.examDate || '' }))
                : [{ id: Date.now(), classes: [], examType: '', round: '', examDate: '' }];
            window.__pendingGvbmEditExam = { contentHtml: data.contentHtml || '', driveLink: data.driveLink || '' };
            switchView('gvbm_send_exam');
        }
    } catch (err) {
        alert("Lỗi khi tải dữ liệu chỉnh sửa: " + err.message);
    }
}

async function deleteTeacherDispatch(type, dispatchId) {
    if (!currentUser || currentUser.role !== 'gvbm') return;
    if (!confirm("Thu hồi và xóa mục đã gửi này khỏi tất cả các lớp?")) return;
    try {
        let colName = type === 'hw' ? 'dispatched_homeworks' : 'dispatched_exams';
        let targetSubCol = type === 'hw' ? 'daily_homework_items' : 'exam_schedules';
        let docRef = db.collection("teachers").doc(currentUser.teacherId).collection(colName).doc(dispatchId);
        let doc = await docRef.get();
        if (doc.exists && Array.isArray(doc.data().rules)) {
            let classesSet = new Set();
            doc.data().rules.forEach(r => (r.classes || []).forEach(c => classesSet.add(c)));
            for (let cId of classesSet) {
                try { await getClassColRef(targetSubCol, cId).doc(dispatchId).delete(); } catch (e) {}
            }
        }
        await docRef.delete();
        alert("✅ Đã thu hồi và xóa thành công!");
        renderContentB();
    } catch (err) {
        alert("Lỗi khi thu hồi: " + err.message);
    }
}

// GVCN đăng mới báo bài theo môn (Mục C.1.1) hoặc Cán bộ lớp gửi báo bài (tự gộp vào Tổng hợp - Mục C.1)
async function submitGvcnSubjectHomework() {
    if (IS_SCHOOL_HUB || !currentUser) return;
    let dueDate = (document.getElementById('gvcnNewHwDueDate') ? document.getElementById('gvcnNewHwDueDate').value : '').trim();
    let subjectVal = (document.getElementById('gvcnNewHwSubject') ? document.getElementById('gvcnNewHwSubject').value : '').trim();
    let driveLink = (document.getElementById('gvcnNewHwDriveInput') ? document.getElementById('gvcnNewHwDriveInput').value : '').trim();
    let editor = document.getElementById('gvcnNewHwEditor');
    let contentHtml = editor ? editor.innerHTML.trim() : '';

    if (!dueDate) { alert("Vui lòng chọn Ngày hoàn thành!"); return; }
    if (!subjectVal) { alert("Vui lòng nhập hoặc chọn Môn học!"); return; }
    if ((!contentHtml || contentHtml === '<br>' || contentHtml === '<div><br></div>') && !driveLink) {
        alert("Vui lòng nhập nội dung báo bài!"); return;
    }

    let nowMs = Date.now();
    let itemId = "gvcn_hw_" + nowMs;
    try {
        await getClassColRef("daily_homework_items").doc(itemId).set({
            dispatchId: itemId,
            subject: capitalizeSubject(subjectVal),
            contentHtml,
            driveLink,
            dueDate,
            expectedPublishDate: shiftIsoDate(dueDate, -1),
            senderRole: "GVCN",
            senderDisplay: "GVCN",
            senderName: currentUser.realName || "GVCN",
            createdTimestamp: nowMs,
            updatedTimestamp: nowMs,
            isUpdated: false,
            createdDateStr: new Date().toLocaleString('vi-VN')
        });
        alert("✅ Đã đăng báo bài và cập nhật vào bảng Tổng hợp!");
        gvcnHwSubMode = 'summary';
        renderContentB();
    } catch (err) { alert("Lỗi khi lưu báo bài: " + err.message); }
}

// Cán bộ lớp bấm Đăng ở giao diện cũ -> tự gộp vào Tổng hợp báo bài của GVBM (cột Môn để trống, cột Người đăng = tên tài khoản cán bộ)
async function submitHomework(event) {
    let title = document.getElementById('hwTitle') ? document.getElementById('hwTitle').value.trim() : getCalculatedHomeworkTitle();
    let content = document.getElementById('hwContent').innerHTML.trim();
    let pdfUrl = document.getElementById('hwPdfInput') ? document.getElementById('hwPdfInput').value.trim() : '';
    let fileInput = document.getElementById('hwMediaFile');
    let btnSubmit = event ? event.target : null;
    if (!content || content === "<br>") { alert("Vui lòng nhập nội dung báo bài!"); return; }
    if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.innerText = "⏳ Đang gửi..."; }

    try {
        let finalContent = content;
        if (currentHwMultiLinks.length > 0) {
            currentHwMultiLinks.forEach(u => {
                finalContent += `<br><div style="width:100%; margin-top:8px;"><img src="${parseGoogleDriveLink(u)}" decoding="async" style="width:100%; border-radius:6px; cursor:pointer;" onclick="openZoomModal('${parseGoogleDriveLink(u)}')"></div>`;
            });
        } else if (fileInput && fileInput.files && fileInput.files.length > 0) {
            for (let i = 0; i < fileInput.files.length; i++) {
                let res = await readLocalMediaFileSmart(fileInput.files[i], 1360);
                if (res.isPdf) {
                    pdfUrl = res.dataUrl;
                } else {
                    finalContent += `<br><div style="width:100%; margin-top:8px;"><img src="${res.dataUrl}" decoding="async" style="width:100%; border-radius:6px; cursor:pointer;" onclick="openZoomModal('${res.dataUrl}')"></div>`;
                }
            }
        }

        let dueDateIso = getDefaultNextSchoolDayIso();
        let nowMs = Date.now();
        let cbAccLabel = (currentUser && currentUser.accName) ? currentUser.accName : (currentUser ? currentUser.name : "Cán bộ lớp");
        let itemId = "cb_hw_" + nowMs;

        await getClassColRef("daily_homework_items").doc(itemId).set({
            dispatchId: itemId,
            subject: "", // Cột Môn để trống theo đúng yêu cầu C.1.2
            contentHtml: finalContent,
            driveLink: pdfUrl,
            dueDate: dueDateIso,
            expectedPublishDate: shiftIsoDate(dueDateIso, -1),
            senderRole: "CB",
            senderDisplay: cbAccLabel,
            senderName: cbAccLabel,
            createdTimestamp: nowMs,
            updatedTimestamp: nowMs,
            isUpdated: false,
            createdDateStr: new Date().toLocaleString('vi-VN')
        });

        alert("✅ Đã gửi báo bài vào mục Tổng hợp báo bài của lớp!");
        currentHwMultiLinks = []; tempHwContent = ""; tempHwPdf = "";
        switchView('homework_list');
    } catch (err) {
        alert("Lỗi khi gửi báo bài: " + err.message);
    } finally {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerText = "Đăng"; }
    }
}

// ==========================================
// 4. POPUP XEM NỘI DUNG BÁO BÀI (PH/HS & GVCN BỔ SUNG / LƯU THAY ĐỔI)
// ==========================================
function renderDailyHwDetailContent(item) {
    let html = item.contentHtml ? `<div style="margin-bottom:8px;">${item.contentHtml}</div>` : '';
    // Xử lý PDF nhúng trực tiếp qua data-attached-pdf nếu có
    let pdfMatch = html.match(/data-attached-pdf="([^"]+)"/);
    if (pdfMatch && pdfMatch[1]) {
        html += renderAttachedFileHtml(pdfMatch[1]);
    }
    if (item.driveLink) {
        html += renderAttachedFileHtml(item.driveLink);
    }
    return html || '<p style="color:var(--text-sub); font-style:italic;">Không có nội dung chi tiết đính kèm.</p>';
}

function openSingleStudentHomeworkPopup(docId) {
    if (typeof canViewClassDetailContent === 'function' && !canViewClassDetailContent()) {
        requireClassLoginPrompt();
        return;
    }
    let item = dailyHomeworkItems.find(d => d.docId === docId);
    if (!item) return;
    if (typeof recordStudentParentView === 'function') recordStudentParentView('hw', docId);
    let titleEl = document.getElementById('dailyHwPopupTitle');
    let bodyEl = document.getElementById('dailyHwPopupBody');
    let footerEl = document.getElementById('dailyHwPopupFooter');

    let subLabel = item.subject ? `Môn ${item.subject}` : `Báo bài chung (${item.senderDisplay || 'Lớp'})`;
    if (titleEl) titleEl.innerText = `📚 ${subLabel} — Chuẩn bị cho ngày ${formatIsoToDDMMYYYY(item.dueDate)}`;
    if (bodyEl) {
        bodyEl.innerHTML = `
            <div style="font-size:0.78rem; color:var(--text-sub); margin-bottom:8px;">
                ✍️ Người đăng: <b>${item.senderDisplay || item.senderName || 'GV'}</b> | 🕒 Cập nhật: ${item.createdDateStr || ''}
            </div>
            <div style="background:var(--bg-item); border:1px solid var(--border-card); border-radius:8px; padding:12px;">
                ${renderDailyHwDetailContent(item)}
            </div>
        `;
    }
    if (footerEl) {
        footerEl.innerHTML = `<button type="button" class="menu-btn btn-del" style="padding:6px 26px;" onclick="closeDailyHomeworkPopupModal()">Đóng</button>`;
    }
    let m = document.getElementById('dailyHomeworkPopupModal');
    if (m) m.style.display = 'flex';
}

function openGvcnSummaryDayPopup(expectedDateIso) {
    activePopupExpectedDate = expectedDateIso;
    let items = dailyHomeworkItems.filter(d => d.expectedPublishDate === expectedDateIso);
    let titleEl = document.getElementById('dailyHwPopupTitle');
    let bodyEl = document.getElementById('dailyHwPopupBody');
    let footerEl = document.getElementById('dailyHwPopupFooter');

    if (titleEl) titleEl.innerText = `📋 Báo bài ngày ${formatIsoToDDMMYYYY(expectedDateIso)}`;
    if (bodyEl) {
        bodyEl.innerHTML = `
            <div class="exam-table-wrap" style="max-height:46vh;">
                <table class="exam-table">
                    <thead>
                        <tr>
                            <th style="width:26%;">Môn</th>
                            <th style="width:74%;">Nội dung báo bài</th>
                        </tr>
                    </thead>
                    <tbody id="gvcnSummaryPopupTbody">
                        ${items.length === 0 ? '<tr><td colspan="2" style="padding:16px; color:var(--text-sub);">Chưa có nội dung báo bài.</td></tr>' : ''}
                        ${items.map(it => `
                            <tr>
                                <td><b>${it.subject || '(Ghi chú chung)'}</b><div style="font-size:0.7rem; color:var(--text-sub);">${it.senderDisplay || ''}</div></td>
                                <td style="text-align:left; padding:8px;">${renderDailyHwDetailContent(it)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div id="gvcnSummaryExtraRowsContainer" style="margin-top:8px; display:flex; flex-direction:column; gap:6px;"></div>
        `;
    }
    if (footerEl) {
        footerEl.innerHTML = `
            <button type="button" class="menu-btn btn-del" style="padding:6px 18px;" onclick="closeDailyHomeworkPopupModal()">Đóng</button>
            <button type="button" class="menu-btn" style="background:#457b9d; padding:6px 18px;" onclick="appendGvcnSummaryExtraRow()">➕ Bổ sung</button>
            <button type="button" id="btnSaveGvcnSummaryPopup" class="menu-btn" style="background:#2a9d8f; padding:6px 18px; opacity:0.5;" disabled onclick="saveGvcnSummaryExtraRows()">💾 Lưu thay đổi</button>
        `;
    }
    let m = document.getElementById('dailyHomeworkPopupModal');
    if (m) m.style.display = 'flex';
}

function appendGvcnSummaryExtraRow() {
    let container = document.getElementById('gvcnSummaryExtraRowsContainer');
    let saveBtn = document.getElementById('btnSaveGvcnSummaryPopup');
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.style.opacity = '1';
    }
    if (!container) return;
    let row = document.createElement('div');
    row.className = 'gvcn-extra-hw-row';
    row.style.cssText = 'display:flex; gap:6px; align-items:center; background:var(--bg-sub); padding:6px; border-radius:6px; border:1px dashed var(--accent);';
    row.innerHTML = `
        <input type="text" class="extra-hw-subject" placeholder="Tên môn / Ghi chú..." style="width:150px;" oninput="this.value = capitalizeSubject(this.value)">
        <input type="text" class="extra-hw-content" placeholder="Nhập nội dung GVCN bổ sung..." style="flex:1;">
        <button type="button" class="btn-clear-icon" onclick="this.closest('.gvcn-extra-hw-row').remove()" title="Xóa dòng">✖</button>
    `;
    container.appendChild(row);
}

async function saveGvcnSummaryExtraRows() {
    if (!activePopupExpectedDate) return;
    let rows = document.querySelectorAll('.gvcn-extra-hw-row');
    let toSave = [];
    rows.forEach(r => {
        let sub = r.querySelector('.extra-hw-subject').value.trim();
        let cnt = r.querySelector('.extra-hw-content').value.trim();
        if (cnt) {
            toSave.push({ subject: sub || (currentUser && currentUser.subject ? currentUser.subject : "GVCN dặn dò"), content: cnt });
        }
    });
    if (toSave.length === 0) {
        alert("Vui lòng nhập nội dung bổ sung trước khi lưu!");
        return;
    }

    try {
        let dueDateIso = shiftIsoDate(activePopupExpectedDate, 1);
        let nowMs = Date.now();
        let batch = db.batch();
        toSave.forEach((item, idx) => {
            let docId = "gvcn_sup_" + (nowMs + idx);
            batch.set(getClassColRef("daily_homework_items").doc(docId), {
                dispatchId: docId,
                subject: item.subject,
                contentHtml: `<div>${item.content}</div>`,
                driveLink: "",
                dueDate: dueDateIso,
                expectedPublishDate: activePopupExpectedDate,
                senderRole: "GVCN",
                senderDisplay: "GVCN",
                senderName: (currentUser && currentUser.realName) ? currentUser.realName : "GVCN",
                createdTimestamp: nowMs,
                updatedTimestamp: nowMs,
                isUpdated: true,
                createdDateStr: new Date().toLocaleString('vi-VN')
            });
        });
        await batch.commit();
        alert("✅ Đã cập nhật báo bài!");
        closeDailyHomeworkPopupModal();
    } catch (err) {
        alert("Lỗi khi lưu bổ sung: " + err.message);
    }
}

function closeDailyHomeworkPopupModal() {
    let m = document.getElementById('dailyHomeworkPopupModal');
    if (m) m.style.display = 'none';
}

async function deleteDailyHomeworkItem(docId) {
    if (!confirm("Xóa mục báo bài này khỏi lớp?")) return;
    try {
        await getClassColRef("daily_homework_items").doc(docId).delete();
        alert("Đã xóa mục báo bài!");
    } catch (err) { alert("Lỗi khi xóa: " + err.message); }
}

async function deleteHomework(docId) {
    if (confirm("Xóa bài báo bài này?")) {
        try {
            let item = homeworks.find(h => h.docId === docId);
            if (item) {
                let trashData = { ...item, isHomework: true, deletedBy: currentUser.name, deletedAt: new Date().toLocaleString() };
                delete trashData.docId; await getClassColRef("trashBin").add(trashData); await getClassColRef("homeworks").doc(docId).delete();
            }
        } catch (err) { alert("Lỗi khi xóa: " + err.message); }
    }
}

function showHwDetail(id) { window.currentHwId = id; currentView = 'homework_detail'; renderContentB(); }
function changeHwPage(step) { homeworkPageOffset += step; renderContentB(); }
function showFullDetail(id) {
    if (typeof canViewClassDetailContent === 'function' && !canViewClassDetailContent()) {
        requireClassLoginPrompt();
        return;
    }
    let item = notifications.find(n => n.id === id);
    if (item && item.docId && typeof recordStudentParentView === 'function') {
        recordStudentParentView('noti', item.docId);
    }
    window.currentDetailId = id;
    currentView = 'full_detail';
    renderContentB();
}

function showTrashDetail(idx) {
    let item = trashBin[idx]; if (!item) return;
    if (item.isHomework || (item.title && item.title.startsWith("BÁO BÀI"))) {
        window.currentHwId = item.id; currentView = 'homework_detail';
        if (!homeworks.find(h => h.id === item.id)) homeworks.push(item);
    } else {
        window.currentDetailId = item.id; currentView = 'full_detail';
        if (!notifications.find(n => n.id === item.id)) notifications.push(item);
    }
    renderContentB();
}

let bannerTimer = null;
function renderBannerSlideshow() {
    let container = document.getElementById('dynamicBannerContainer'); if (!container) return;
    if (IS_SCHOOL_HUB || banners.length === 0) { container.style.display = 'none'; return; }
    container.style.display = 'block'; container.innerHTML = '';
    banners.forEach(src => {
        let img = document.createElement('img'); img.src = parseGoogleDriveLink(src);
        if (container.children.length === 0) img.className = 'active'; container.appendChild(img);
    });
    if (bannerTimer) clearInterval(bannerTimer);
    let imgs = container.querySelectorAll('img');
    if (imgs.length > 1) {
        let currentIdx = 0;
        bannerTimer = setInterval(() => {
            imgs = container.querySelectorAll('img'); if (imgs.length === 0) return;
            imgs[currentIdx].classList.remove('active');
            currentIdx = (currentIdx + 1) % imgs.length;
            imgs[currentIdx].classList.add('active');
        }, 6000);
    }
}

function changePage(step) { notiPageOffset += step; renderContentB(); }

// ==========================================
// 5. ĐĂNG NHẬP / ĐĂNG XUẤT QUA FIREBASE AUTHENTICATION (BGH / GVBM / GVCN / CÁN BỘ)
// ==========================================
async function handleLogin() {
    let u = document.getElementById('loginUser').value.trim();
    let p = document.getElementById('loginPass').value.trim();
    let rememberEl = document.getElementById('loginRememberMe');
    let remember = rememberEl ? rememberEl.checked : false;
    let btn = document.getElementById('btnConfirmLogin');

    if (!u || !p) { alert("Vui lòng nhập đầy đủ tên tài khoản và mật khẩu!"); return; }

    // Quyền tối cao admin298: xác thực Firebase Auth thật với email admin298@rangdong.edu.vn rồi mở chọn vai trò (BGH / GVBM / GVCN / HS / PH)
    if (u.toLowerCase() === 'admin298' || u.toLowerCase() === String(SCHOOL_CONFIG.admin298Email || 'admin298@rangdong.edu.vn').toLowerCase()) {
        if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang xác thực..."; }
        try {
            let persistenceMode = remember
                ? firebase.auth.Auth.Persistence.LOCAL
                : firebase.auth.Auth.Persistence.SESSION;
            await auth.setPersistence(persistenceMode);

            if (auth.currentUser && (auth.currentUser.email || '').toLowerCase() !== String(SCHOOL_CONFIG.admin298Email || 'admin298@rangdong.edu.vn').toLowerCase()) {
                await auth.signOut();
            }

            await auth.signInWithEmailAndPassword(SCHOOL_CONFIG.admin298Email || 'admin298@rangdong.edu.vn', p);
            await openAdmin298RoleModal();
        } catch (err) {
            let msg = "Tên tài khoản (ID) hoặc mật khẩu không chính xác!";
            if (err.code === 'auth/too-many-requests') msg = "⚠️ Nhập sai quá nhiều lần! Vui lòng thử lại sau ít phút.";
            else if (err.code === 'auth/network-request-failed') msg = "⚠️ Lỗi kết nối mạng, vui lòng kiểm tra Internet!";
            alert(msg);
        } finally {
            if (btn) { btn.disabled = false; btn.innerText = "Xác Nhận"; }
        }
        return;
    }

    let emailToAuth = "";
    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
    let uLower = u.toLowerCase();

    if (IS_SCHOOL_HUB) {
        if (loginTargetMode === 'gvbm') {
            if (uLower.includes('@')) {
                emailToAuth = uLower;
            } else {
                let cleanId = uLower.replace(/[^a-z0-9_]/g, "");
                let tRec = schoolTeachers.find(t => (t.teacherId || '').toLowerCase() === cleanId);
                if (tRec && tRec.isLocked) {
                    alert("⚠️ Tài khoản GVBM này đang tạm khóa bởi Ban Giám Hiệu!");
                    return;
                }
                emailToAuth = (tRec && tRec.authEmail) ? tRec.authEmail.toLowerCase() : `gvbm.${cleanId}${suffix}`;
            }
        } else {
            if (uLower === 'bgh' || uLower === 'admin') emailToAuth = SCHOOL_CONFIG.bghEmail;
            else if (uLower.includes('@')) emailToAuth = uLower;
            else emailToAuth = `${uLower}${suffix}`;
        }
    } else {
        let cLower = CURRENT_CLASS_ID.toLowerCase();
        let hsPattern = new RegExp('^' + cLower + 'hs\\d+$');
        let phPattern = new RegExp('^' + cLower + 'ph\\d+$');
        let matchedProfHs = studentProfiles.find(sp => (sp.hsId || '').toLowerCase() === uLower);
        let matchedProfPh = studentProfiles.find(sp => (sp.phId || '').toLowerCase() === uLower);

        if (matchedProfHs || hsPattern.test(uLower)) {
            emailToAuth = `hs.${cLower}.${uLower}${suffix}`;
        } else if (matchedProfPh || phPattern.test(uLower)) {
            emailToAuth = `ph.${cLower}.${uLower}${suffix}`;
        } else {
            if (currentClassMeta.isLocked) {
                alert("⚠️ Tài khoản quản trị của lớp này đang tạm khóa bởi Ban Giám Hiệu!");
                return;
            }
            if (uLower === 'gvcn' || uLower === 'admin' || uLower === `gvcn.${cLower}` || uLower === cLower) {
                emailToAuth = currentClassMeta.authEmail || `gvcn.${cLower}${suffix}`;
            } else if (uLower.includes('@')) {
                emailToAuth = uLower;
            } else {
                emailToAuth = `cb.${cLower}.${uLower}${suffix}`;
            }
        }
    }

    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang xác thực..."; }

    try {
        let persistenceMode = remember
            ? firebase.auth.Auth.Persistence.LOCAL
            : firebase.auth.Auth.Persistence.SESSION;
        await auth.setPersistence(persistenceMode);

        if (auth.currentUser) {
            await auth.signOut();
        }

        await auth.signInWithEmailAndPassword(emailToAuth, p);
        if (IS_SCHOOL_HUB) {
            if (loginTargetMode === 'gvbm') {
                switchView('gvbm_send_hw');
            } else {
                switchView('bgh_dashboard');
            }
        } else {
            switchView('welcome_dashboard');
        }
    } catch (err) {
        let msg = "Tên tài khoản (ID) hoặc mật khẩu không chính xác!";
        if (err.code === 'auth/too-many-requests') msg = "⚠️ Nhập sai quá nhiều lần! Vui lòng thử lại sau ít phút.";
        else if (err.code === 'auth/network-request-failed') msg = "⚠️ Lỗi kết nối mạng, vui lòng kiểm tra Internet!";
        alert(msg);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "Xác Nhận"; }
    }
}

async function logout() {
    try { await auth.signOut(); } catch (e) {}
    saveAdmin298Session(null);
    gvcnPreviewAsPhHs = false;
    currentUser = null;
    syncHeaderDisplay();
    switchView('home');
}

function startEdit(id) {
    editingNotiId = id; currentMultiLinks = [];
    let item = notifications.find(n => n.id === id);
    if (item) {
        tempPostTitle = item.title; tempPostContent = item.content; tempPostPdf = item.pdfUrl || ""; tempPostCategory = item.category || "Chung";
        currentMultiLinks = Array.isArray(item.mediaUrl) ? [...item.mediaUrl] : (item.mediaUrl ? item.mediaUrl.split('\n').filter(l => l.trim()) : []);
    }
    switchView(currentUser.role === 'admin' ? 'admin_post' : 'sub_post');
}

async function deleteNotification(docId, id) {
    if (confirm("Chuyển thông báo này vào thùng rác?")) {
        try {
            let item = notifications.find(n => n.docId === docId || n.id === id);
            if (item) {
                let trashData = { ...item, isHomework: false, deletedBy: currentUser.name, deletedAt: new Date().toLocaleString() };
                delete trashData.docId; await getClassColRef("trashBin").add(trashData); await getClassColRef("notifications").doc(item.docId).delete();
            }
        } catch (err) { alert("Lỗi khi xóa: " + err.message); }
    }
}

async function restoreNotification(docId) {
    try {
        let item = trashBin.find(t => t.docId === docId);
        if (item) {
            let restoreData = { ...item }; delete restoreData.docId; delete restoreData.deletedBy; delete restoreData.deletedAt;
            if (restoreData.isHomework || (restoreData.title && restoreData.title.startsWith("BÁO BÀI"))) {
                delete restoreData.isHomework; await getClassColRef("homeworks").doc("hw_" + restoreData.id).set(restoreData);
            } else { await getClassColRef("notifications").doc("noti_" + restoreData.id).set(restoreData); }
            await getClassColRef("trashBin").doc(docId).delete(); alert("Khôi phục thành công!");
        }
    } catch (err) { alert("Lỗi khi khôi phục: " + err.message); }
}

async function deleteSelectedTrash() {
    let checkboxes = document.querySelectorAll('.trash-check:checked');
    if (checkboxes.length === 0) { alert("Chọn ít nhất một mục!"); return; }
    if (confirm("Xóa vĩnh viễn các mục đã chọn?")) {
        let batch = db.batch();
        checkboxes.forEach(cb => { if (cb.dataset.docid) batch.delete(getClassColRef("trashBin").doc(cb.dataset.docid)); });
        await batch.commit(); alert("Đã xóa vĩnh viễn!");
    }
}

/* ZOOM & PAN */
let currentScale = 1, panX = 0, panY = 0, isDragging = false, startX = 0, startY = 0, initialDistance = 0, initialScale = 1;
function openZoomModal(imgSrc) {
    let modal = document.getElementById('zoomModal'), img = document.getElementById('zoomedImg');
    img.src = parseGoogleDriveLink(imgSrc); resetZoom(); modal.style.display = 'flex';
}
function closeZoomModal() { document.getElementById('zoomModal').style.display = 'none'; }
function zoomIn() { currentScale = Math.min(currentScale + 0.4, 5); updateImageTransform(); }
function zoomOut() { currentScale = Math.max(currentScale - 0.4, 0.6); updateImageTransform(); }
function resetZoom() { currentScale = 1; panX = 0; panY = 0; updateImageTransform(); }
function updateImageTransform() { let img = document.getElementById('zoomedImg'); if (img) img.style.transform = `translate(${panX}px, ${panY}px) scale(${currentScale})`; }

const zoomModalEl = document.getElementById('zoomModal');
zoomModalEl.addEventListener('mousedown', (e) => { isDragging = true; startX = e.clientX - panX; startY = e.clientY - panY; });
window.addEventListener('mousemove', (e) => { if (!isDragging) return; panX = e.clientX - startX; panY = e.clientY - startY; updateImageTransform(); });
window.addEventListener('mouseup', () => { isDragging = false; });
zoomModalEl.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY < 0) zoomIn(); else zoomOut(); }, { passive: false });
zoomModalEl.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) { isDragging = true; startX = e.touches[0].clientX - panX; startY = e.touches[0].clientY - panY; }
    else if (e.touches.length === 2) { isDragging = false; initialDistance = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); initialScale = currentScale; }
}, { passive: false });
zoomModalEl.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && isDragging) { panX = e.touches[0].clientX - startX; panY = e.touches[0].clientY - startY; updateImageTransform(); }
    else if (e.touches.length === 2 && initialDistance > 0) {
        let dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        currentScale = Math.min(Math.max(initialScale * (dist / initialDistance), 0.6), 5); updateImageTransform();
    }
}, { passive: false });
zoomModalEl.addEventListener('touchend', (e) => { if (e.touches.length === 0) isDragging = false; });

function openSearchModal() { document.getElementById('searchModal').style.display = 'flex'; }
function closeSearchModal() { document.getElementById('searchModal').style.display = 'none'; }
function executeSearch() {
    let kw = normalizeVietnameseText(document.getElementById('sKeyword') ? document.getElementById('sKeyword').value : '');
    let cat = document.getElementById('sCategory') ? document.getElementById('sCategory').value : '';
    let aName = normalizeVietnameseText(document.getElementById('sAuthor').value);
    let sId = document.getElementById('sId').value.trim();
    let sDate = document.getElementById('sDate').value.trim();

    let res = notifications.filter(n => {
        let plainText = normalizeVietnameseText((n.title || '') + ' ' + String(n.content || '').replace(/<[^>]*>/g, ' '));
        let matchKw = kw ? plainText.includes(kw) : true;
        let matchCat = cat ? ((n.category || 'Chung') === cat) : true;
        let matchA = aName ? normalizeVietnameseText(n.author).includes(aName) : true;
        let matchId = sId ? n.id.toString() === sId : true;
        let matchDate = sDate ? n.date.startsWith(sDate) : true;
        return matchKw && matchCat && matchA && matchId && matchDate;
    });
    let box = document.getElementById('searchResults'); box.innerHTML = '';
    if (res.length === 0) box.innerHTML = '<p style="color:#6c757d; font-size:0.75rem; margin-top:3px;">Không tìm thấy thông báo phù hợp.</p>';
    else {
        res.forEach(item => {
            box.innerHTML += `<div class="card-item" style="margin-top:5px; padding:5px; cursor:pointer;" onclick="closeSearchModal(); showFullDetail(${item.id})"><div class="card-info"><h4 style="font-size:0.78rem;">Số ${item.id}: ${item.title}</h4><span style="font-size:0.65rem;">${item.date} - ${item.author} (${item.category || 'Chung'})</span></div></div>`;
        });
    }
}

// ==========================================
// 6. QUẢN LÝ TÀI KHOẢN CÁN BỘ LỚP & LƯU LỚP PHỤ TRÁCH GVBM
// ==========================================
async function saveTeacherAssignedClasses() {
    if (!currentUser || currentUser.role !== 'gvbm' || !currentUser.teacherId) return;
    let inp = document.getElementById('inpGvbmAssignedClasses');
    if (!inp) return;
    let raw = inp.value.trim();
    let tokens = raw.split(/[;,|\s]+/).map(s => normalizeClassId(s)).filter(Boolean);
    let uniqueClasses = [...new Set(tokens)];

    // Đối chiếu cảnh báo nếu nhập tên lớp chưa có trong danh sách trường (nếu trường đã nạp lớp)
    if (schoolClasses.length > 0 && uniqueClasses.length > 0) {
        let validSet = new Set(schoolClasses.map(c => c.classId));
        let unknown = uniqueClasses.filter(c => !validSet.has(c));
        if (unknown.length > 0) {
            if (!confirm(`⚠️ Các mã lớp sau chưa có trên danh sách trường: ${unknown.join(', ')}.\nBạn vẫn muốn lưu danh sách này chứ?`)) return;
        }
    }

    try {
        await db.collection("teachers").doc(currentUser.teacherId).update({
            assignedClasses: uniqueClasses,
            updatedAt: new Date().toISOString()
        });
        currentUser.assignedClasses = uniqueClasses;
        teacherAssignedClassesEditing = false;
        alert("✅ Đã lưu danh sách lớp phụ trách!");
        renderContentB();
    } catch (err) {
        alert("Lỗi khi lưu danh sách lớp: " + err.message);
    }
}

function enableTeacherAssignedClassesEdit() {
    teacherAssignedClassesEditing = true;
    renderContentB();
    setTimeout(() => {
        let inp = document.getElementById('inpGvbmAssignedClasses');
        if (inp) inp.focus();
    }, 50);
}

async function saveOrUpdateAccount() {
    if (IS_SCHOOL_HUB) return;
    let studentName = document.getElementById('newStudentName').value.trim();
    let accNameRaw = document.getElementById('newAccName').value.trim();
    if (!studentName && !accNameRaw) { alert("Vui lòng nhập thông tin!"); return; }

    let baseName = accNameRaw || studentName.split(" ").pop();
    let accName = baseName.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/[^a-z0-9_]/g, "");
    if (!accName) { alert("Tên tài khoản không hợp lệ!"); return; }

    let initials = studentName ? studentName.split(" ").map(w => w.charAt(0).toLowerCase()).join("").replace(/[^a-z]/g, "") : accName.slice(0, 2);
    if (initials.length < 2) initials = "cb";
    let generatedPass = initials + Math.floor(100000 + Math.random() * 900000);

    let cLower = CURRENT_CLASS_ID.toLowerCase();
    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
    let cbEmail = `cb.${cLower}.${accName}${suffix}`;

    try {
        const secAuth = await getSecondaryAuth();
        try {
            await secAuth.createUserWithEmailAndPassword(cbEmail, generatedPass);
            await secAuth.signOut();
        } catch (authErr) {
            if (authErr.code === 'auth/email-already-in-use') {
                let randSuffix = Math.floor(10 + Math.random() * 89);
                accName = `${accName}${randSuffix}`;
                cbEmail = `cb.${cLower}.${accName}${suffix}`;
                await secAuth.createUserWithEmailAndPassword(cbEmail, generatedPass);
                await secAuth.signOut();
            } else {
                throw authErr;
            }
        }

        await getClassColRef("subAccounts").doc("acc_" + accName).set({
            name: accName,
            pass: generatedPass,
            studentName: studentName || accName,
            authEmail: cbEmail,
            disabled: false
        });
        lastCreatedAccountInfo = `Tài khoản: ${accName} | Mật khẩu: ${generatedPass}`;
        let infoBox = document.getElementById('resAccountInfo'); if (infoBox) infoBox.value = lastCreatedAccountInfo;
        alert("Tạo tài khoản cán bộ lớp thành công!");
    } catch (err) { alert("Lỗi khi lưu tài khoản: " + err.message); }
}

async function deleteAccountByName(accName, docId) {
    if (accName.toLowerCase() === 'admin' || accName.toLowerCase() === 'gvcn') { alert("Không thể xóa tài khoản GVCN!"); return; }
    if (confirm("Thu hồi và xóa tài khoản cán bộ lớp này?")) {
        try {
            await getClassColRef("subAccounts").doc(docId).delete();
            alert("Đã xóa tài khoản cán bộ lớp!");
        } catch (err) { alert("Lỗi khi xóa: " + err.message); }
    }
}

function copyAccountInfo() {
    let infoBox = document.getElementById('resAccountInfo');
    if (!infoBox || infoBox.value.includes("Chưa có")) return;
    navigator.clipboard.writeText(infoBox.value).then(() => alert("Đã copy thông tin tài khoản!"));
}

function toggleFormat(btn, cmd) { document.execCommand(cmd, false, null); btn.classList.toggle('active'); }
function toggleAlign(btn, cmd) {
    let toolbar = btn.closest('.editor-toolbar'), alignBtns = toolbar.querySelectorAll('button[data-align]'), wasActive = btn.classList.contains('active');
    alignBtns.forEach(b => b.classList.remove('active'));
    if (!wasActive) { document.execCommand(cmd, false, null); btn.classList.add('active'); }
    else { document.execCommand('justifyLeft', false, null); }
}
function changeTextColor(color) { document.execCommand('foreColor', false, color); }

function getCalculatedHomeworkTitle() {
    let targetDate = new Date(); targetDate.setDate(targetDate.getDate() + 1);
    let dayOfWeek = targetDate.getDay();
    if (dayOfWeek === 6) targetDate.setDate(targetDate.getDate() + 2);
    else if (dayOfWeek === 0) targetDate.setDate(targetDate.getDate() + 1);

    let daysMap = ["Chủ Nhật", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"];
    let dName = daysMap[targetDate.getDay()], dayNum = String(targetDate.getDate()).padStart(2, '0'), monthNum = String(targetDate.getMonth() + 1).padStart(2, '0');
    return `BÁO BÀI thứ ${dName} ngày ${dayNum}/${monthNum}/${targetDate.getFullYear()}`;
}

// ==========================================
// 7. NGHIỆP VỤ BAN GIÁM HIỆU (EXCEL GVCN & GVBM, TẠO MỚI MK + COPY)
// ==========================================
function generateRandomGvcnPass() {
    let chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let res = "GV";
    for (let i = 0; i < 6; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
    return res;
}

function normalizeSubjectCodeForId(subjectStr) {
    if (!subjectStr) return "gvbm";
    let clean = String(subjectStr).trim().toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/[^a-z0-9]/g, "");
    return clean || "gvbm";
}

function generateUniqueTeacherId(subjectStr, existingSet) {
    let prefix = normalizeSubjectCodeForId(subjectStr);
    for (let attempt = 0; attempt < 50; attempt++) {
        let rand3 = Math.floor(100 + Math.random() * 900); // 3 chữ số ngẫu nhiên 100 - 999
        let candidate = `${prefix}${rand3}`;
        if (!existingSet.has(candidate)) {
            existingSet.add(candidate);
            return candidate;
        }
    }
    return `${prefix}${Date.now().toString().slice(-4)}`;
}

async function saveBghSchoolSettings() {
    let sName = document.getElementById('bghSchoolNameInput').value.trim();
    let sYear = document.getElementById('bghSchoolYearInput').value.trim();
    if (!sName || !sYear) { alert("Vui lòng nhập đầy đủ Tên trường và Niên khóa!"); return; }
    try {
        await db.collection("settings").doc("bgh_config").set({
            schoolName: sName,
            schoolYear: sYear,
            updatedAt: new Date().toISOString()
        }, { merge: true });
        alert("✅ Đã lưu cấu hình Trường & Niên khóa!");
    } catch (err) { alert("Lỗi khi lưu cấu hình: " + err.message); }
}

function downloadBghSampleExcel() {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel đang tải, vui lòng thử lại sau 2 giây!"); return; }
    let sampleRows = [
        { "Tên lớp": "10A1", "Họ tên GVCN": "Nguyễn Văn An" },
        { "Tên lớp": "10A2", "Họ tên GVCN": "Trần Thị Bình" },
        { "Tên lớp": "11TA3", "Họ tên GVCN": "Nguyễn Trung Hiếu" }
    ];
    let ws = XLSX.utils.json_to_sheet(sampleRows);
    let wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "PhanCongGVCN");
    XLSX.writeFile(wb, "Mau_Phan_Cong_GVCN.xlsx");
}

function downloadBghTeacherSampleExcel() {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel đang tải, vui lòng thử lại sau 2 giây!"); return; }
    let sampleRows = [
        { "Họ tên GV": "Nguyễn Văn An", "Môn giảng dạy": "Ngữ văn" },
        { "Họ tên GV": "Trần Thị Bình", "Môn giảng dạy": "KHTN" },
        { "Họ tên GV": "Nguyễn Trung Hiếu", "Môn giảng dạy": "Vật lí" }
    ];
    let ws = XLSX.utils.json_to_sheet(sampleRows);
    let wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSachGVBM");
    XLSX.writeFile(wb, "Mau_Danh_Sach_GVBM.xlsx");
}

function handleBghExcelFileSelect(input) {
    if (!input.files || !input.files[0]) return;
    if (typeof XLSX === 'undefined') { alert("Chưa nạp được thư viện đọc Excel!"); return; }
    let file = input.files[0];
    let reader = new FileReader();
    reader.onload = function(e) {
        try {
            let data = new Uint8Array(e.target.result);
            let workbook = XLSX.read(data, { type: 'array' });
            let firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            let rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
            let parsed = [];

            rows.forEach(r => {
                let keys = Object.keys(r);
                let classKey = keys.find(k => k.toLowerCase().includes("lớp") || k.toLowerCase().includes("lop") || k.toLowerCase().includes("class"));
                let gvcnKey = keys.find(k => k.toLowerCase().includes("gvcn") || k.toLowerCase().includes("giáo viên") || k.toLowerCase().includes("họ tên") || k.toLowerCase().includes("name"));
                let rawClass = classKey ? String(r[classKey]).trim() : "";
                let rawGvcn = gvcnKey ? String(r[gvcnKey]).trim() : "";
                let cId = normalizeClassId(rawClass);
                if (cId) {
                    parsed.push({
                        classId: cId,
                        className: rawClass.toUpperCase(),
                        gvcnName: rawGvcn || "Chưa phân công",
                        tempPass: generateRandomGvcnPass()
                    });
                }
            });

            if (parsed.length === 0) {
                alert("⚠️ Không tìm thấy dữ liệu hợp lệ! File Excel cần có cột 'Tên lớp' và 'Họ tên GVCN'.");
                return;
            }
            bghImportPreviewList = parsed;
            renderContentB();
        } catch (err) {
            alert("Lỗi đọc file Excel: " + err.message);
        }
    };
    reader.readAsArrayBuffer(file);
}

function handleBghTeacherExcelFileSelect(input) {
    if (!input.files || !input.files[0]) return;
    if (typeof XLSX === 'undefined') { alert("Chưa nạp được thư viện đọc Excel!"); return; }
    let file = input.files[0];
    let reader = new FileReader();
    reader.onload = function(e) {
        try {
            let data = new Uint8Array(e.target.result);
            let workbook = XLSX.read(data, { type: 'array' });
            let firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            let rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
            let parsed = [];
            let usedIds = new Set(schoolTeachers.map(t => (t.teacherId || '').toLowerCase()));

            rows.forEach(r => {
                let keys = Object.keys(r);
                let nameKey = keys.find(k => k.toLowerCase().includes("họ tên") || k.toLowerCase().includes("giáo viên") || k.toLowerCase().includes("gv") || k.toLowerCase().includes("name"));
                let subKey = keys.find(k => k.toLowerCase().includes("môn") || k.toLowerCase().includes("mon") || k.toLowerCase().includes("subject"));
                let rawName = nameKey ? String(r[nameKey]).trim() : "";
                let rawSub = subKey ? String(r[subKey]).trim() : "";
                if (rawName) {
                    let subClean = rawSub ? capitalizeSubject(rawSub) : "Bộ môn";
                    let tId = generateUniqueTeacherId(subClean, usedIds);
                    parsed.push({
                        teacherId: tId,
                        teacherName: rawName,
                        subject: subClean,
                        tempPass: generateRandomGvcnPass()
                    });
                }
            });

            if (parsed.length === 0) {
                alert("⚠️ Không tìm thấy dữ liệu hợp lệ! File Excel cần có cột 'Họ tên GV' và 'Môn giảng dạy'.");
                return;
            }
            bghTeacherImportPreviewList = parsed;
            renderContentB();
        } catch (err) {
            alert("Lỗi đọc file Excel: " + err.message);
        }
    };
    reader.readAsArrayBuffer(file);
}

async function commitBghImportedClasses() {
    if (bghImportPreviewList.length === 0) { alert("Chưa có danh sách lớp từ file Excel!"); return; }
    let btn = document.getElementById('btnCommitBghExcel');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang khởi tạo tài khoản..."; }

    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
    let createdCount = 0;

    try {
        const secAuth = await getSecondaryAuth();
        for (let i = 0; i < bghImportPreviewList.length; i++) {
            let item = bghImportPreviewList[i];
            let cLower = item.classId.toLowerCase();
            let existing = schoolClasses.find(c => c.classId === item.classId);
            let nextVer = (existing && existing.authVersion) ? (existing.authVersion + 1) : 1;
            let authEmail = nextVer === 1 ? `gvcn.${cLower}${suffix}` : `gvcn.${cLower}.v${nextVer}${suffix}`;

            try {
                await secAuth.createUserWithEmailAndPassword(authEmail, item.tempPass);
                await secAuth.signOut();
            } catch (authErr) {
                if (authErr.code === 'auth/email-already-in-use') {
                    nextVer += 1;
                    authEmail = `gvcn.${cLower}.v${nextVer}${suffix}`;
                    await secAuth.createUserWithEmailAndPassword(authEmail, item.tempPass);
                    await secAuth.signOut();
                } else {
                    throw authErr;
                }
            }

            await db.collection("classes").doc(item.classId).set({
                classId: item.classId,
                className: item.className,
                gvcnName: item.gvcnName,
                authEmail: authEmail,
                authVersion: nextVer,
                tempPass: item.tempPass,
                isLocked: false,
                updatedAt: new Date().toISOString()
            }, { merge: true });
            createdCount++;
        }

        alert(`✅ Đã khởi tạo thành công ${createdCount} lớp và cấp mật khẩu GVCN!`);
        bghImportPreviewList = [];
        renderContentB();
        exportBghAccountsExcel();
    } catch (err) {
        alert("Lỗi khi khởi tạo danh sách lớp: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "🚀 Khởi Tạo & Xuất Excel Bàn Giao"; }
    }
}

async function commitBghImportedTeachers() {
    if (bghTeacherImportPreviewList.length === 0) { alert("Chưa có danh sách GVBM từ file Excel!"); return; }
    let btn = document.getElementById('btnCommitBghTeacherExcel');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang khởi tạo tài khoản GVBM..."; }

    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
    let createdCount = 0;

    try {
        const secAuth = await getSecondaryAuth();
        for (let i = 0; i < bghTeacherImportPreviewList.length; i++) {
            let item = bghTeacherImportPreviewList[i];
            let tLower = item.teacherId.toLowerCase();
            let authEmail = `gvbm.${tLower}${suffix}`;

            try {
                await secAuth.createUserWithEmailAndPassword(authEmail, item.tempPass);
                await secAuth.signOut();
            } catch (authErr) {
                if (authErr.code === 'auth/email-already-in-use') {
                    authEmail = `gvbm.${tLower}.v2${suffix}`;
                    await secAuth.createUserWithEmailAndPassword(authEmail, item.tempPass);
                    await secAuth.signOut();
                } else {
                    throw authErr;
                }
            }

            await db.collection("teachers").doc(item.teacherId).set({
                teacherId: item.teacherId,
                teacherName: item.teacherName,
                subject: item.subject,
                assignedClasses: [],
                authEmail: authEmail,
                authVersion: 1,
                tempPass: item.tempPass,
                isLocked: false,
                updatedAt: new Date().toISOString()
            }, { merge: true });
            createdCount++;
        }

        alert(`✅ Đã khởi tạo thành công ${createdCount} tài khoản GVBM!`);
        bghTeacherImportPreviewList = [];
        renderContentB();
        exportBghTeachersExcel();
    } catch (err) {
        alert("Lỗi khi khởi tạo tài khoản GVBM: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "🚀 Khởi Tạo & Xuất Excel GVBM"; }
    }
}

function exportBghAccountsExcel() {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel chưa sẵn sàng!"); return; }
    if (!schoolClasses || schoolClasses.length === 0) { alert("Chưa có dữ liệu lớp nào để xuất!"); return; }
    let baseUrl = window.location.href.split('?')[0];
    let exportRows = schoolClasses.map((c, idx) => ({
        "STT": idx + 1,
        "Tên lớp": c.className || c.classId,
        "Họ tên GVCN": c.gvcnName || "",
        "Link truy cập lớp": `${baseUrl}?lop=${c.classId}`,
        "Tên đăng nhập": "gvcn",
        "Mật khẩu được cấp": c.tempPass || "(GVCN đã tự đổi)",
        "Trạng thái": c.isLocked ? "Đang khóa" : "Đang hoạt động"
    }));
    let ws = XLSX.utils.json_to_sheet(exportRows);
    let wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSach_TaiKhoan_GVCN");
    XLSX.writeFile(wb, `DanhSach_GVCN_${SCHOOL_CONFIG.schoolCode}.xlsx`);
}

function exportBghTeachersExcel() {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel chưa sẵn sàng!"); return; }
    if (!schoolTeachers || schoolTeachers.length === 0) { alert("Chưa có dữ liệu GVBM nào để xuất!"); return; }
    let baseUrl = window.location.href.split('?')[0];
    let exportRows = schoolTeachers.map((t, idx) => ({
        "STT": idx + 1,
        "Họ tên GVBM": t.teacherName || "",
        "Môn giảng dạy": t.subject || "",
        "Link cổng trường": baseUrl,
        "ID đăng nhập": t.teacherId,
        "Mật khẩu được cấp": t.tempPass || "(GVBM đã tự đổi)",
        "Lớp phụ trách": Array.isArray(t.assignedClasses) ? t.assignedClasses.join('; ') : "",
        "Trạng thái": t.isLocked ? "Đang khóa" : "Đang hoạt động"
    }));
    let ws = XLSX.utils.json_to_sheet(exportRows);
    let wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSach_TaiKhoan_GVBM");
    XLSX.writeFile(wb, `DanhSach_GVBM_${SCHOOL_CONFIG.schoolCode}.xlsx`);
}

function openBghEditClassModal(classId) {
    let item = schoolClasses.find(c => c.classId === classId);
    if (!item) return;
    document.getElementById('bghEditClassId').value = classId;
    document.getElementById('bghEditClassName').value = item.className || classId;
    document.getElementById('bghEditGvcnName').value = item.gvcnName || "";
    document.getElementById('bghEditClassModal').style.display = 'flex';
}
function closeBghEditClassModal() {
    document.getElementById('bghEditClassModal').style.display = 'none';
}
async function saveBghClassEdit() {
    let classId = document.getElementById('bghEditClassId').value;
    let cName = document.getElementById('bghEditClassName').value.trim();
    let gName = document.getElementById('bghEditGvcnName').value.trim();
    if (!classId || !cName) { alert("Vui lòng nhập tên lớp!"); return; }
    try {
        await db.collection("classes").doc(classId).update({
            className: cName.toUpperCase(),
            gvcnName: gName || "Chưa phân công",
            updatedAt: new Date().toISOString()
        });
        alert("✅ Đã cập nhật thông tin lớp!");
        closeBghEditClassModal();
    } catch (err) { alert("Lỗi khi cập nhật: " + err.message); }
}

function openBghEditTeacherModal(teacherId) {
    let item = schoolTeachers.find(t => t.teacherId === teacherId);
    if (!item) return;
    document.getElementById('bghEditTeacherId').value = teacherId;
    document.getElementById('bghEditTeacherName').value = item.teacherName || "";
    document.getElementById('bghEditTeacherSubject').value = item.subject || "";
    document.getElementById('bghEditTeacherModal').style.display = 'flex';
}
function closeBghEditTeacherModal() {
    document.getElementById('bghEditTeacherModal').style.display = 'none';
}
async function saveBghTeacherEdit() {
    let teacherId = document.getElementById('bghEditTeacherId').value;
    let tName = document.getElementById('bghEditTeacherName').value.trim();
    let tSub = document.getElementById('bghEditTeacherSubject').value.trim();
    if (!teacherId || !tName) { alert("Vui lòng nhập họ tên giáo viên!"); return; }
    try {
        await db.collection("teachers").doc(teacherId).update({
            teacherName: tName,
            subject: tSub ? capitalizeSubject(tSub) : "Bộ môn",
            updatedAt: new Date().toISOString()
        });
        alert("✅ Đã cập nhật thông tin GVBM!");
        closeBghEditTeacherModal();
    } catch (err) { alert("Lỗi khi cập nhật: " + err.message); }
}

async function bghReissueGvcnPassword(classId, silentInline = false) {
    let item = schoolClasses.find(c => c.classId === classId);
    if (!item) return;
    if (!silentInline && !confirm(`Cấp lại mật khẩu mới cho GVCN lớp ${item.className || classId}?\n(Mật khẩu cũ sẽ bị vô hiệu hóa ngay lập tức)`)) return;

    let newPass = generateRandomGvcnPass();
    let nextVer = (item.authVersion || 1) + 1;
    let cLower = classId.toLowerCase();
    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
    let newAuthEmail = `gvcn.${cLower}.v${nextVer}${suffix}`;

    try {
        const secAuth = await getSecondaryAuth();
        await secAuth.createUserWithEmailAndPassword(newAuthEmail, newPass);
        await secAuth.signOut();

        await db.collection("classes").doc(classId).update({
            authEmail: newAuthEmail,
            authVersion: nextVer,
            tempPass: newPass,
            isLocked: false,
            updatedAt: new Date().toISOString()
        });
        if (!silentInline) {
            alert(`✅ Đã cấp mật khẩu mới cho lớp ${item.className || classId}:\n\n• Tên đăng nhập: gvcn\n• Mật khẩu mới: ${newPass}`);
        }
    } catch (err) { alert("Lỗi khi cấp lại mật khẩu: " + err.message); }
}

async function bghReissueTeacherPassword(teacherId, silentInline = false) {
    let item = schoolTeachers.find(t => t.teacherId === teacherId);
    if (!item) return;
    if (!silentInline && !confirm(`Tạo mật khẩu mới cho GVBM ${item.teacherName} (ID: ${teacherId})?\n(Mật khẩu cũ sẽ bị vô hiệu hóa ngay lập tức)`)) return;

    let newPass = generateRandomGvcnPass();
    let nextVer = (item.authVersion || 1) + 1;
    let tLower = teacherId.toLowerCase();
    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
    let newAuthEmail = `gvbm.${tLower}.v${nextVer}${suffix}`;

    try {
        const secAuth = await getSecondaryAuth();
        await secAuth.createUserWithEmailAndPassword(newAuthEmail, newPass);
        await secAuth.signOut();

        await db.collection("teachers").doc(teacherId).update({
            authEmail: newAuthEmail,
            authVersion: nextVer,
            tempPass: newPass,
            isLocked: false,
            updatedAt: new Date().toISOString()
        });
        if (!silentInline) {
            alert(`✅ Đã tạo mật khẩu mới cho ${item.teacherName}:\n\n• ID đăng nhập: ${teacherId}\n• Mật khẩu mới: ${newPass}`);
        }
    } catch (err) { alert("Lỗi khi tạo mật khẩu mới: " + err.message); }
}

function copyTeacherCredentials(idLabel, passText) {
    let msg = `ID: ${idLabel} | Mật khẩu: ${passText}`;
    navigator.clipboard.writeText(msg).then(() => alert(`Đã copy thông tin đăng nhập:\n${msg}`));
}

async function bghToggleLockClass(classId, lockState) {
    let item = schoolClasses.find(c => c.classId === classId);
    if (!item) return;
    let msg = lockState
        ? `Khóa quyền đăng nhập/sửa bài của GVCN lớp ${item.className || classId}?`
        : `Mở khóa quyền đăng nhập cho GVCN lớp ${item.className || classId}?`;
    if (!confirm(msg)) return;
    try {
        await db.collection("classes").doc(classId).update({
            isLocked: Boolean(lockState),
            updatedAt: new Date().toISOString()
        });
        alert(lockState ? "🔒 Đã khóa mật khẩu/quyền quản trị của lớp!" : "🔓 Đã mở khóa quyền quản trị của lớp!");
    } catch (err) { alert("Lỗi thao tác: " + err.message); }
}

async function bghToggleLockTeacher(teacherId, lockState) {
    let item = schoolTeachers.find(t => t.teacherId === teacherId);
    if (!item) return;
    let msg = lockState
        ? `Khóa tài khoản GVBM ${item.teacherName} (${teacherId})?`
        : `Mở khóa tài khoản GVBM ${item.teacherName} (${teacherId})?`;
    if (!confirm(msg)) return;
    try {
        await db.collection("teachers").doc(teacherId).update({
            isLocked: Boolean(lockState),
            updatedAt: new Date().toISOString()
        });
        alert(lockState ? "🔒 Đã khóa tài khoản GVBM!" : "🔓 Đã mở khóa tài khoản GVBM!");
    } catch (err) { alert("Lỗi thao tác: " + err.message); }
}

function copyClassDirectLink(classId) {
    let baseUrl = window.location.href.split('?')[0];
    let link = `${baseUrl}?lop=${classId}`;
    navigator.clipboard.writeText(link).then(() => alert(`Đã copy link lớp ${classId}:\n${link}`));
}

function openBghResetYearModal() {
    if (!IS_SCHOOL_HUB || !currentUser || currentUser.role !== 'bgh') return;
    if (!schoolClasses || schoolClasses.length === 0) {
        alert("Hiện tại chưa có dữ liệu lớp nào trên hệ thống để xóa!");
        return;
    }
    let inp = document.getElementById('inpBghResetConfirmPass');
    let statusEl = document.getElementById('bghResetProgressStatus');
    let toggleBtn = document.getElementById('btnToggleBghResetPass');
    if (inp) { inp.value = ''; inp.type = 'password'; }
    if (toggleBtn) toggleBtn.innerText = '👁️';
    if (statusEl) statusEl.innerText = '';
    let modal = document.getElementById('bghResetYearModal');
    if (modal) modal.style.display = 'flex';
}

function closeBghResetYearModal() {
    let modal = document.getElementById('bghResetYearModal');
    if (modal) modal.style.display = 'none';
}

function toggleBghResetPassVisibility() {
    let inp = document.getElementById('inpBghResetConfirmPass');
    let btn = document.getElementById('btnToggleBghResetPass');
    if (!inp) return;
    if (inp.type === 'password') { inp.type = 'text'; if (btn) btn.innerText = '🙈'; }
    else { inp.type = 'password'; if (btn) btn.innerText = '👁️'; }
}

async function deleteCollectionDocsInChunks(colRef, chunkSize = 400) {
    let snap = await colRef.get();
    if (snap.empty) return 0;
    let docs = snap.docs;
    for (let i = 0; i < docs.length; i += chunkSize) {
        let batch = db.batch();
        docs.slice(i, i + chunkSize).forEach(d => batch.delete(d.ref));
        await batch.commit();
    }
    return docs.length;
}

async function submitBghWipeAllYearData() {
    if (!IS_SCHOOL_HUB || !currentUser || currentUser.role !== 'bgh') return;
    let inp = document.getElementById('inpBghResetConfirmPass');
    let statusEl = document.getElementById('bghResetProgressStatus');
    let btnConfirm = document.getElementById('btnConfirmBghReset');
    let btnCancel = document.getElementById('btnCancelBghReset');

    let pass = inp ? inp.value.trim() : '';
    if (!pass) {
        alert("Vui lòng nhập mật khẩu BGH để xác nhận!");
        if (inp) inp.focus();
        return;
    }
    if (!auth.currentUser || !auth.currentUser.email) {
        alert("Phiên đăng nhập BGH đã hết hạn, vui lòng đăng nhập lại!");
        return;
    }

    if (btnConfirm) { btnConfirm.disabled = true; btnConfirm.innerText = "⏳ Đang xác thực..."; }
    if (btnCancel) btnCancel.disabled = true;
    if (statusEl) statusEl.innerText = "🔐 Đang xác thực lại mật khẩu BGH...";

    try {
        let cred = firebase.auth.EmailAuthProvider.credential(auth.currentUser.email, pass);
        await auth.currentUser.reauthenticateWithCredential(cred);

        let classesSnap = await db.collection("classes").get();
        let totalClasses = classesSnap.size;
        let subCols = ["notifications", "homeworks", "daily_homework_items", "surveys", "albums", "trashBin", "subAccounts", "exam_schedules", "student_profiles"];
        let totalDeletedDocs = 0;

        for (let i = 0; i < totalClasses; i++) {
            let classDoc = classesSnap.docs[i];
            let cName = (classDoc.data() && classDoc.data().className) ? classDoc.data().className : classDoc.id;
            if (statusEl) {
                statusEl.innerText = `⏳ Đang dọn dữ liệu lớp ${cName} (${i + 1}/${totalClasses})...`;
            }
            for (let s = 0; s < subCols.length; s++) {
                totalDeletedDocs += await deleteCollectionDocsInChunks(classDoc.ref.collection(subCols[s]));
            }
            await classDoc.ref.delete();
        }

        bghImportPreviewList = [];
        closeBghResetYearModal();
        alert(`✅ Đã xóa sạch dữ liệu của ${totalClasses} lớp (${totalDeletedDocs} bản ghi con) trên hệ thống! BGH đã có thể nạp danh sách lớp cho năm học mới.`);
    } catch (err) {
        if (statusEl) statusEl.innerText = "";
        if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
            alert("❌ Mật khẩu BGH không chính xác! Thao tác xóa đã bị hủy.");
        } else if (err.code === 'auth/too-many-requests') {
            alert("⚠️ Nhập sai mật khẩu quá nhiều lần! Vui lòng thử lại sau ít phút.");
        } else {
            alert("Lỗi khi xóa dữ liệu: " + err.message);
        }
    } finally {
        if (btnConfirm) { btnConfirm.disabled = false; btnConfirm.innerText = "🗑️ Xác nhận xóa vĩnh viễn"; }
        if (btnCancel) btnCancel.disabled = false;
    }
}



// ==========================================
// 8. BGH: GỬI & QUẢN LÝ THÔNG BÁO ĐẾN GV (NHẬN DIỆN CẤP HỌC + TIỀN TỐ YYYYMMDD_)
// ==========================================
function formatYyyymmddToday() {
    let d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

function readSingleBghAttachmentFile(file) {
    return new Promise((resolve, reject) => {
        if (!file) { reject(new Error("File không hợp lệ")); return; }
        let prefix = formatYyyymmddToday();
        let cleanOrig = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        let prefixedName = `${prefix}_${cleanOrig}`;
        let isImg = file.type.startsWith('image/');
        if (isImg) {
            compressImageFileToDataUrl(file, 1360, 0.78).then(dataUrl => {
                resolve({
                    prefixedName,
                    origName: file.name,
                    dataUrl,
                    mimeType: 'image/jpeg',
                    size: dataUrl.length
                });
            }).catch(reject);
        } else {
            let reader = new FileReader();
            reader.onload = (e) => {
                resolve({
                    prefixedName,
                    origName: file.name,
                    dataUrl: e.target.result,
                    mimeType: file.type || 'application/octet-stream',
                    size: e.target.result.length
                });
            };
            reader.onerror = () => reject(new Error(`Lỗi đọc file ${file.name}`));
            reader.readAsDataURL(file);
        }
    });
}

async function handleBghNoticeFilesUpload(input) {
    if (!input.files || input.files.length === 0) return;
    try {
        let totalSize = bghNoticeUploadedFiles.reduce((acc, f) => acc + (f.size || 0), 0);
        for (let i = 0; i < input.files.length; i++) {
            let item = await readSingleBghAttachmentFile(input.files[i]);
            totalSize += item.size;
            if (totalSize > 920 * 1024) {
                alert("⚠️ Tổng dung lượng file đính kèm trực tiếp vượt quá 700 KB! Với file nặng hoặc nhiều trang, vui lòng tải lên Google Drive và dán link vào ô 'Link Drive / URL đính kèm' bên dưới.");
                break;
            }
            bghNoticeUploadedFiles.push(item);
        }
        input.value = "";
        renderContentB();
    } catch (err) {
        alert(err.message);
    }
}

function removeBghNoticeUploadedFile(idx) {
    bghNoticeUploadedFiles.splice(idx, 1);
    renderContentB();
}

function openBghGradePickerModal(context = 'create') {
    bghGradePickerContext = context;
    let levelInfo = detectSchoolLevelGrades();
    let titleEl = document.getElementById('bghGradePickerTitle');
    let hintEl = document.getElementById('bghGradePickerLevelHint');
    let bodyEl = document.getElementById('bghGradePickerBody');

    if (titleEl) titleEl.innerText = `🏫 Chọn Khối Nhận Thông Báo (${levelInfo.levelName})`;
    if (hintEl) hintEl.innerText = `Hệ thống tự động nhận diện cấp ${levelInfo.levelName} (Khối ${levelInfo.grades.join(', ')}):`;

    let currentSel = context === 'edit' ? bghEditSelectedGrades : bghSelectedGrades;
    let isAllChecked = currentSel.includes('ALL');

    let chipsHtml = `
        <label class="picker-class-chip" style="grid-column: 1 / -1;">
            <input type="checkbox" id="chkBghGradeAll" value="ALL" ${isAllChecked ? 'checked' : ''} onchange="toggleBghGradeAllCheckbox(this.checked)">
            <span>✅ Tất cả (Khối ${levelInfo.grades.join(', ')})</span>
        </label>
    ` + levelInfo.grades.map(g => `
        <label class="picker-class-chip">
            <input type="checkbox" class="bgh-grade-item-chk" value="${g}" ${(isAllChecked || currentSel.includes(g)) ? 'checked' : ''} onchange="syncBghGradeSingleCheckbox()">
            <span>Khối ${g}</span>
        </label>
    `).join('');

    if (bodyEl) bodyEl.innerHTML = chipsHtml;
    let m = document.getElementById('bghGradePickerModal');
    if (m) m.style.display = 'flex';
}

function toggleBghGradeAllCheckbox(checked) {
    document.querySelectorAll('.bgh-grade-item-chk').forEach(c => c.checked = checked);
}

function syncBghGradeSingleCheckbox() {
    let items = Array.from(document.querySelectorAll('.bgh-grade-item-chk'));
    let allChk = document.getElementById('chkBghGradeAll');
    if (allChk) allChk.checked = items.every(c => c.checked);
}

function closeBghGradePickerModal() {
    let m = document.getElementById('bghGradePickerModal');
    if (m) m.style.display = 'none';
}

function confirmBghGradePicker() {
    let allChk = document.getElementById('chkBghGradeAll');
    let items = Array.from(document.querySelectorAll('.bgh-grade-item-chk'));
    let chosen = [];
    if (allChk && allChk.checked) {
        chosen = ['ALL'];
    } else {
        chosen = items.filter(c => c.checked).map(c => c.value);
        if (chosen.length === 0) {
            alert("Vui lòng chọn ít nhất một Khối hoặc chọn Tất cả!");
            return;
        }
    }
    if (bghGradePickerContext === 'edit') {
        bghEditSelectedGrades = chosen;
        let lblEl = document.getElementById('bghEditGradeLabel');
        let levelInfo = detectSchoolLevelGrades();
        if (lblEl) {
            lblEl.innerText = chosen.includes('ALL')
                ? `Tất cả khối cấp ${levelInfo.levelName} (${levelInfo.grades.join(', ')})`
                : `Khối ${chosen.join(', ')}`;
        }
    } else {
        bghSelectedGrades = chosen;
        renderContentB();
    }
    closeBghGradePickerModal();
}

function resetBghNoticeForm() {
    bghNoticeRecipient = 'GVCN';
    bghSelectedGrades = ['ALL'];
    bghNoticeUploadedFiles = [];
    renderContentB();
}

async function submitBghNewNotice() {
    if (!currentUser || currentUser.role !== 'bgh') return;
    let recip = document.getElementById('bghNoticeRecipientSelect') ? document.getElementById('bghNoticeRecipientSelect').value : 'GVCN';
    let dueDate = document.getElementById('bghNoticeDueDate') ? document.getElementById('bghNoticeDueDate').value : '';
    let subjectVal = (recip === 'GVBM' && document.getElementById('bghNoticeSubjectSelect')) ? document.getElementById('bghNoticeSubjectSelect').value : '';
    let rawTitle = (document.getElementById('bghNoticeTitleInput') ? document.getElementById('bghNoticeTitleInput').value : '').trim();
    let isUrgent = document.getElementById('bghNoticeUrgentCheck') ? document.getElementById('bghNoticeUrgentCheck').checked : false;
    let editor = document.getElementById('bghNoticeContentEditor');
    let contentHtml = editor ? editor.innerHTML.trim() : '';
    let driveUrl = (document.getElementById('bghNoticeDriveUrlInput') ? document.getElementById('bghNoticeDriveUrlInput').value : '').trim();

    if (!rawTitle) { alert("Vui lòng nhập tiêu đề thông báo!"); return; }
    let finalTitle = rawTitle;
    if (isUrgent && !finalTitle.toUpperCase().startsWith('KHẨN')) {
        finalTitle = `KHẨN: ${finalTitle}`;
    }

    let btn = document.getElementById('btnSendBghNotice');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang gửi..."; }

    try {
        let nowMs = Date.now();
        let now = new Date();
        let dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
        let docId = "bgh_noti_" + nowMs;

        await db.collection("bgh_notices").doc(docId).set({
            id: nowMs,
            recipient: recip,
            grades: [...bghSelectedGrades],
            dueDate: dueDate,
            subject: subjectVal,
            title: finalTitle,
            isUrgent: Boolean(isUrgent),
            contentHtml: contentHtml,
            attachments: bghNoticeUploadedFiles.map(f => ({
                prefixedName: f.prefixedName,
                dataUrl: f.dataUrl,
                mimeType: f.mimeType
            })),
            driveUrl: driveUrl,
            readBy: [],
            createdDateStr: dateStr,
            createdTimestamp: nowMs,
            updatedTimestamp: nowMs,
            isUpdated: false
        });

        alert("✅ Ban Giám Hiệu đã gửi thông báo thành công!");
        resetBghNoticeForm();
    } catch (err) {
        alert("Lỗi khi gửi thông báo: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "🚀 Gửi thông báo"; }
    }
}

function openBghEditNoticeModal(docId) {
    let notice = bghNotices.find(n => n.docId === docId);
    if (!notice) return;
    document.getElementById('bghEditNoticeDocId').value = docId;
    bghEditSelectedGrades = Array.isArray(notice.grades) && notice.grades.length > 0 ? [...notice.grades] : ['ALL'];
    bghEditNoticeUploadedFiles = Array.isArray(notice.attachments) ? notice.attachments.map(a => ({ ...a })) : [];

    let levelInfo = detectSchoolLevelGrades();
    let gradeLabel = bghEditSelectedGrades.includes('ALL')
        ? `Tất cả khối cấp ${levelInfo.levelName} (${levelInfo.grades.join(', ')})`
        : `Khối ${bghEditSelectedGrades.join(', ')}`;

    let subjectSet = new Set();
    schoolTeachers.forEach(t => { if (t.subject) subjectSet.add(capitalizeSubject(t.subject)); });
    let subjectList = Array.from(subjectSet).sort((a, b) => a.localeCompare(b, 'vi'));

    let cleanTitle = String(notice.title || '').replace(/^KHẨN:\s*/i, '');
    let filesListHtml = bghEditNoticeUploadedFiles.map((f, i) =>
        `<span class="badge-cat" style="display:inline-flex; align-items:center; gap:4px;">📎 ${f.prefixedName} <a href="javascript:void(0)" style="color:#e63946; font-weight:900; text-decoration:none;" onclick="bghEditNoticeUploadedFiles.splice(${i},1); this.parentElement.remove();">✖</a></span>`
    ).join(' ');

    let body = document.getElementById('bghEditNoticeFormBody');
    body.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <div class="form-group" style="flex:1; min-width:140px; margin:0;">
                <label>Người nhận:</label>
                <select id="editBghNoticeRecip" onchange="document.getElementById('editBghNoticeSubWrap').style.display = (this.value === 'GVBM' ? 'flex' : 'none');">
                    <option value="GVCN" ${notice.recipient === 'GVCN' ? 'selected' : ''}>GVCN</option>
                    <option value="GVBM" ${notice.recipient === 'GVBM' ? 'selected' : ''}>GVBM</option>
                    <option value="ALL" ${notice.recipient === 'ALL' ? 'selected' : ''}>Toàn trường</option>
                </select>
            </div>
            <div class="form-group" style="flex:1.2; min-width:180px; margin:0;">
                <label>Khối:</label>
                <button type="button" class="class-picker-trigger has-values" style="max-width:100%;" onclick="openBghGradePickerModal('edit')">
                    <span id="bghEditGradeLabel">${gradeLabel}</span>
                    <i class="fa-solid fa-caret-down"></i>
                </button>
            </div>
            <div class="form-group" style="width:155px; margin:0;">
                <label>Hạn hoàn thành:</label>
                <input type="date" id="editBghNoticeDueDate" value="${notice.dueDate || ''}" onkeydown="return false;">
            </div>
        </div>
        <div class="form-group" id="editBghNoticeSubWrap" style="display:${notice.recipient === 'GVBM' ? 'flex' : 'none'}; margin:0;">
            <label>Môn:</label>
            <select id="editBghNoticeSubject">
                <option value="">-- Tất cả các môn --</option>
                ${subjectList.map(s => `<option value="${s}" ${notice.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end;">
            <div class="form-group" style="flex:1; min-width:200px; margin:0;">
                <label>Tiêu đề:</label>
                <input type="text" id="editBghNoticeTitle" value="${cleanTitle}">
            </div>
            <label class="remember-row" style="background:#ffe3e3; border:1px solid #ffa8a8; padding:6px 10px; border-radius:6px; color:#c92a2a; font-weight:800;">
                <input type="checkbox" id="editBghNoticeUrgent" ${notice.isUrgent ? 'checked' : ''}>
                <span>🚨 Khẩn</span>
            </label>
        </div>
        <div class="form-group" style="margin:0;">
            <label>Nội dung thông báo:</label>
            <div class="editor-toolbar">
                <button type="button" onclick="toggleFormat(this, 'bold')"><b>B</b></button>
                <button type="button" onclick="toggleFormat(this, 'italic')"><i>I</i></button>
                <button type="button" onclick="toggleFormat(this, 'underline')"><u>U</u></button>
                <button type="button" onclick="toggleAlign(this, 'justifyLeft')">Canh trái</button>
                <button type="button" onclick="toggleAlign(this, 'justifyCenter')">Canh giữa</button>
            </div>
            <div id="editBghNoticeEditor" class="rich-editor" contenteditable="true" style="min-height:95px;">${notice.contentHtml || ''}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <input type="file" id="inpEditBghAttach" accept=".doc,.docx,.pdf,image/*" multiple style="display:none;" onchange="handleEditBghAttachUpload(this)">
            <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 10px; font-size:0.74rem;" onclick="document.getElementById('inpEditBghAttach').click()">📁 Thêm file mới</button>
            <div id="editBghFilesBox" style="display:flex; flex-wrap:wrap; gap:4px;">${filesListHtml}</div>
        </div>
        <div class="form-group" style="margin:0;">
            <label>Link Drive / URL đính kèm:</label>
            <input type="text" id="editBghNoticeDriveUrl" value="${notice.driveUrl || ''}" onchange="notifyGoogleDriveSharePermission(this.value)">
        </div>
    `;
    document.getElementById('bghEditNoticeModal').style.display = 'flex';
}

async function handleEditBghAttachUpload(input) {
    if (!input.files || input.files.length === 0) return;
    try {
        let totalSize = bghEditNoticeUploadedFiles.reduce((acc, f) => acc + (f.size || 0), 0);
        for (let i = 0; i < input.files.length; i++) {
            let item = await readSingleBghAttachmentFile(input.files[i]);
            totalSize += item.size;
            if (totalSize > 920 * 1024) {
                alert("⚠️ Tổng dung lượng file vượt quá 700 KB! Vui lòng dùng Link Drive cho file nặng.");
                break;
            }
            bghEditNoticeUploadedFiles.push(item);
            let box = document.getElementById('editBghFilesBox');
            if (box) {
                let idx = bghEditNoticeUploadedFiles.length - 1;
                box.insertAdjacentHTML('beforeend', `<span class="badge-cat" style="display:inline-flex; align-items:center; gap:4px;">📎 ${item.prefixedName} <a href="javascript:void(0)" style="color:#e63946; font-weight:900; text-decoration:none;" onclick="bghEditNoticeUploadedFiles.splice(${idx},1); this.parentElement.remove();">✖</a></span>`);
            }
        }
        input.value = "";
    } catch (err) {
        alert(err.message);
    }
}

function closeBghEditNoticeModal() {
    document.getElementById('bghEditNoticeModal').style.display = 'none';
}

async function submitBghEditedNotice() {
    let docId = document.getElementById('bghEditNoticeDocId').value;
    if (!docId) return;
    let recip = document.getElementById('editBghNoticeRecip').value;
    let dueDate = document.getElementById('editBghNoticeDueDate').value;
    let subjectVal = (recip === 'GVBM' && document.getElementById('editBghNoticeSubject')) ? document.getElementById('editBghNoticeSubject').value : '';
    let rawTitle = document.getElementById('editBghNoticeTitle').value.trim();
    let isUrgent = document.getElementById('editBghNoticeUrgent').checked;
    let contentHtml = document.getElementById('editBghNoticeEditor').innerHTML.trim();
    let driveUrl = document.getElementById('editBghNoticeDriveUrl').value.trim();

    if (!rawTitle) { alert("Vui lòng nhập tiêu đề!"); return; }
    let finalTitle = isUrgent ? `KHẨN: ${rawTitle.replace(/^KHẨN:\s*/i, '')}` : rawTitle.replace(/^KHẨN:\s*/i, '');

    try {
        // Khi BGH chỉnh sửa và gửi lại: thông báo chuyển sang trạng thái khẩn/nổi bật lên đầu ở giao diện GV & reset trạng thái chưa xem để GV nắm cập nhật mới
        await db.collection("bgh_notices").doc(docId).update({
            recipient: recip,
            grades: [...bghEditSelectedGrades],
            dueDate: dueDate,
            subject: subjectVal,
            title: finalTitle,
            isUrgent: true,
            contentHtml: contentHtml,
            attachments: bghEditNoticeUploadedFiles.map(f => ({
                prefixedName: f.prefixedName,
                dataUrl: f.dataUrl,
                mimeType: f.mimeType
            })),
            driveUrl: driveUrl,
            readBy: [],
            updatedTimestamp: Date.now(),
            isUpdated: true
        });
        alert("✅ Đã cập nhật và gửi lại thông báo cho giáo viên!");
        closeBghEditNoticeModal();
    } catch (err) {
        alert("Lỗi khi cập nhật thông báo: " + err.message);
    }
}

async function deleteBghNoticeItem(docId) {
    if (!confirm("Bạn có chắc chắn muốn xóa thông báo này của Ban Giám Hiệu?")) return;
    try {
        await db.collection("bgh_notices").doc(docId).delete();
        alert("Đã xóa thông báo!");
    } catch (err) {
        alert("Lỗi khi xóa: " + err.message);
    }
}

function openBghNoticeDetailModal(docId) {
    let notice = bghNotices.find(n => n.docId === docId);
    if (!notice) return;
    activeBghNoticeDocId = docId;

    let titleEl = document.getElementById('bghNoticeDetailTitle');
    let metaEl = document.getElementById('bghNoticeDetailMeta');
    let bodyEl = document.getElementById('bghNoticeDetailBody');
    let attEl = document.getElementById('bghNoticeDetailAttachments');

    if (titleEl) titleEl.innerText = `${notice.isUrgent ? '🚨 ' : '📢 '}${notice.title || 'Thông báo từ BGH'}`;
    if (metaEl) metaEl.innerHTML = `📅 Ngày gửi: <b>${notice.createdDateStr || '-'}</b> • ⏰ Hạn hoàn thành: <b>${notice.dueDate ? formatIsoToDDMMYYYY(notice.dueDate) : 'Không giới hạn'}</b>`;
    if (bodyEl) bodyEl.innerHTML = notice.contentHtml && notice.contentHtml !== '<br>' ? notice.contentHtml : '<span style="color:var(--text-sub); font-style:italic;">(Không có nội dung văn bản chi tiết)</span>';

    let attHtml = '';
    if (Array.isArray(notice.attachments) && notice.attachments.length > 0) {
        notice.attachments.forEach(att => {
            attHtml += `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; background:var(--bg-sub); padding:6px 10px; border-radius:7px; border:1px solid var(--border-card);">
                    <span style="font-size:0.78rem; font-weight:700; color:var(--primary); word-break:break-all;">📎 ${att.prefixedName}</span>
                    <a href="${att.dataUrl}" download="${att.prefixedName}" class="btn-download" style="padding:4px 10px; font-size:0.75rem; white-space:nowrap;">📥 Tải file</a>
                </div>
            `;
        });
    }
    if (notice.driveUrl) {
        let dlUrl = parseGoogleDrivePdfDownload(notice.driveUrl) || notice.driveUrl;
        attHtml += `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; background:var(--bg-sub); padding:6px 10px; border-radius:7px; border:1px solid var(--border-card);">
                <span style="font-size:0.78rem; font-weight:700; color:var(--primary);">🔗 Tài liệu đính kèm trên Drive / URL</span>
                <a href="${dlUrl}" target="_blank" class="btn-download" style="padding:4px 10px; font-size:0.75rem; white-space:nowrap;">📥 Mở / Tải về</a>
            </div>
        `;
    }
    if (attEl) attEl.innerHTML = attHtml;
    document.getElementById('bghNoticeDetailModal').style.display = 'flex';
}

function closeBghNoticeDetailModal() {
    activeBghNoticeDocId = null;
    document.getElementById('bghNoticeDetailModal').style.display = 'none';
}

async function markCurrentBghNoticeAsRead() {
    let docId = activeBghNoticeDocId;
    let myKey = getTeacherActorKey();
    closeBghNoticeDetailModal();
    if (!docId || !myKey) return;
    try {
        await db.collection("bgh_notices").doc(docId).update({
            readBy: firebase.firestore.FieldValue.arrayUnion(myKey)
        });
    } catch (e) { console.log("Mark read error:", e); }
}

// ==========================================
// 9. GVCN: QUẢN LÝ & LIÊN LẠC PH-HS (NẠP TÀI KHOẢN, HỒ SƠ HỌC TẬP, TẢI CHUYÊN CẦN)
// ==========================================
function handleGvcnUploadPhHsAccountsExcel(input) {
    if (IS_SCHOOL_HUB || !input.files || !input.files[0]) return;
    if (typeof XLSX === 'undefined') { alert("Thư viện đọc Excel đang tải, vui lòng thử lại sau 2 giây!"); return; }

    let file = input.files[0];
    let reader = new FileReader();
    reader.onload = async function(e) {
        let btn = document.getElementById('btnGvcnUploadPhHsAcc');
        if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang tạo tài khoản..."; }
        try {
            let data = new Uint8Array(e.target.result);
            let wb = XLSX.read(data, { type: 'array' });
            let sheet = wb.Sheets[wb.SheetNames[0]];
            let rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

            let cLower = CURRENT_CLASS_ID.toLowerCase();
            let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;
            const secAuth = await getSecondaryAuth();
            let batch = db.batch();
            let count = 0;

            for (let i = 0; i < rows.length; i++) {
                let r = rows[i];
                let keys = Object.keys(r);
                let hsIdKey = keys.find(k => normalizeVietnameseText(k).includes('id') && normalizeVietnameseText(k).includes('hs'));
                let hsPassKey = keys.find(k => normalizeVietnameseText(k).includes('pass') && normalizeVietnameseText(k).includes('hs'));
                let phIdKey = keys.find(k => normalizeVietnameseText(k).includes('id') && normalizeVietnameseText(k).includes('ph'));
                let phPassKey = keys.find(k => normalizeVietnameseText(k).includes('pass') && normalizeVietnameseText(k).includes('ph'));

                let hsId = hsIdKey ? String(r[hsIdKey]).trim().toUpperCase() : '';
                let hsPass = hsPassKey ? String(r[hsPassKey]).trim() : '';
                let phId = phIdKey ? String(r[phIdKey]).trim().toUpperCase() : '';
                let phPass = phPassKey ? String(r[phPassKey]).trim() : '';

                if (!hsId && !phId) continue;

                // Đảm bảo mật khẩu >= 6 ký tự chuẩn Firebase Auth
                let authHsPass = hsPass.length >= 6 ? hsPass : (hsPass + "000000").slice(0, 6);
                let authPhPass = phPass.length >= 6 ? phPass : (phPass + "000000").slice(0, 6);

                if (hsId && hsPass) {
                    let hsEmail = `hs.${cLower}.${hsId.toLowerCase()}${suffix}`;
                    try {
                        await secAuth.createUserWithEmailAndPassword(hsEmail, authHsPass);
                        await secAuth.signOut();
                    } catch (authErr) {
                        if (authErr.code !== 'auth/email-already-in-use') throw authErr;
                    }
                }
                if (phId && phPass) {
                    let phEmail = `ph.${cLower}.${phId.toLowerCase()}${suffix}`;
                    try {
                        await secAuth.createUserWithEmailAndPassword(phEmail, authPhPass);
                        await secAuth.signOut();
                    } catch (authErr) {
                        if (authErr.code !== 'auth/email-already-in-use') throw authErr;
                    }
                }

                let docKey = hsId || phId;
                let existing = studentProfiles.find(p => p.docId === docKey || p.hsId === hsId);
                let docRef = getClassColRef("student_profiles").doc(docKey);
                batch.set(docRef, {
                    stt: existing ? existing.stt : (count + 1),
                    hsId: hsId,
                    hsPass: hsPass,
                    phId: phId,
                    phPass: phPass,
                    leaveCount: existing ? (existing.leaveCount || 0) : 0,
                    leaveDetails: existing ? (existing.leaveDetails || 'Chuyên cần đầy đủ') : 'Chuyên cần đầy đủ',
                    studyNote: existing ? (existing.studyNote || '') : '',
                    awardsText: existing ? (existing.awardsText || '') : '',
                    warnsText: existing ? (existing.warnsText || '') : '',
                    supportNote: existing ? (existing.supportNote || '') : '',
                    commsText: existing ? (existing.commsText || '') : '',
                    updatedDate: existing ? (existing.updatedDate || new Date().toLocaleDateString('vi-VN')) : new Date().toLocaleDateString('vi-VN')
                }, { merge: true });
                count++;
            }

            if (count === 0) {
                alert("⚠️ Không tìm thấy dữ liệu hợp lệ! File Excel cần có 4 cột: ID của HS, Pass của HS, ID của PH, Pass của PH.");
                return;
            }
            await batch.commit();
            alert(`✅ Đã tải lên và kích hoạt thành công ${count} cặp tài khoản PH – HS!`);
        } catch (err) {
            alert("Lỗi khi tải lên tài khoản PH-HS: " + err.message);
        } finally {
            input.value = "";
            if (btn) { btn.disabled = false; btn.innerText = "📤 Tải lên tài khoản PH-HS"; }
        }
    };
    reader.readAsArrayBuffer(file);
}

function handleGvcnUploadStudyProfileExcel(input) {
    if (IS_SCHOOL_HUB || !input.files || !input.files[0]) return;
    if (typeof XLSX === 'undefined') { alert("Thư viện đọc Excel đang tải, vui lòng thử lại!"); return; }

    let file = input.files[0];
    let reader = new FileReader();
    reader.onload = async function(e) {
        let btn = document.getElementById('btnGvcnUploadStudyProf');
        if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang cập nhật..."; }
        try {
            let data = new Uint8Array(e.target.result);
            let wb = XLSX.read(data, { type: 'array' });
            let sheet = wb.Sheets[wb.SheetNames[0]];
            let rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
            let batch = db.batch();
            let count = 0;

            rows.forEach((r, idx) => {
                let keys = Object.keys(r);
                let getVal = (pred) => {
                    let k = keys.find(pred);
                    return k ? String(r[k]).trim() : '';
                };
                let hsId = getVal(k => normalizeVietnameseText(k).includes('id') && normalizeVietnameseText(k).includes('hs')).toUpperCase();
                let phId = getVal(k => normalizeVietnameseText(k).includes('id') && normalizeVietnameseText(k).includes('ph')).toUpperCase();
                if (!hsId && !phId) return;

                let sttVal = getVal(k => normalizeVietnameseText(k) === 'stt') || (idx + 1);
                let leaveCntRaw = getVal(k => normalizeVietnameseText(k).includes('so lan nghi'));
                let leaveDet = getVal(k => normalizeVietnameseText(k).includes('chi tiet chuyen can'));
                let studyNote = getVal(k => normalizeVietnameseText(k).includes('hoc tap'));
                let awardsText = getVal(k => normalizeVietnameseText(k).includes('tuyen duong') || normalizeVietnameseText(k).includes('khen thuong'));
                let warnsText = getVal(k => normalizeVietnameseText(k).includes('vi pham') || normalizeVietnameseText(k).includes('noi quy'));
                let supportNote = getVal(k => normalizeVietnameseText(k).includes('quan tam') || normalizeVietnameseText(k).includes('ho tro'));
                let commsText = getVal(k => normalizeVietnameseText(k).includes('trao doi'));
                let expDate = getVal(k => normalizeVietnameseText(k).includes('ngay xuat')) || new Date().toLocaleDateString('vi-VN');

                let docKey = hsId || phId;
                let existing = studentProfiles.find(p => p.docId === docKey || p.hsId === hsId);
                let excelCount = parseInt(leaveCntRaw, 10) || 0;
                let mergedCount = existing ? Math.max(existing.leaveCount || 0, excelCount) : excelCount;

                let docRef = getClassColRef("student_profiles").doc(docKey);
                batch.set(docRef, {
                    stt: Number(sttVal) || (idx + 1),
                    hsId: hsId || (existing ? existing.hsId : ''),
                    phId: phId || (existing ? existing.phId : ''),
                    leaveCount: mergedCount,
                    leaveDetails: leaveDet || (existing ? existing.leaveDetails : 'Chuyên cần đầy đủ'),
                    studyNote: studyNote,
                    awardsText: awardsText,
                    warnsText: warnsText,
                    supportNote: supportNote,
                    commsText: commsText,
                    updatedDate: expDate
                }, { merge: true });
                count++;
            });

            if (count === 0) {
                alert("⚠️ File Excel chưa có cột 'ID của HS' hoặc 'ID của PH'!");
                return;
            }
            await batch.commit();
            alert(`✅ Đã cập nhật hồ sơ học tập cho ${count} học sinh!`);
        } catch (err) {
            alert("Lỗi khi tải lên hồ sơ học tập: " + err.message);
        } finally {
            input.value = "";
            if (btn) { btn.disabled = false; btn.innerText = "📤 Tải lên hồ sơ học tập của HS"; }
        }
    };
    reader.readAsArrayBuffer(file);
}

function downloadGvcnAttendanceUpdatedExcel() {
    if (typeof XLSX === 'undefined') { alert("Thư viện xuất Excel chưa sẵn sàng!"); return; }
    if (!studentProfiles || studentProfiles.length === 0) {
        alert("Chưa có dữ liệu hồ sơ học sinh trên hệ thống!");
        return;
    }
    let cName = currentClassMeta.className || CURRENT_CLASS_ID;
    let exportDate = new Date().toLocaleDateString('vi-VN');

    let rows = studentProfiles.map((p, idx) => ({
        "STT": p.stt || (idx + 1),
        "Lớp": cName,
        "ID của HS": p.hsId || "",
        "ID của PH": p.phId || "",
        "Số lần nghỉ phép": p.leaveCount || 0,
        "Chi tiết chuyên cần": p.leaveDetails || "Chuyên cần đầy đủ",
        "Tình hình học tập và rèn luyện": p.studyNote || "",
        "Tuyên dương, khen thưởng": p.awardsText || "",
        "Vi phạm nội quy": p.warnsText || "",
        "Nội dung cần GVCN quan tâm hỗ trợ": p.supportNote || "",
        "Lịch sử trao đổi GVCN - PH": p.commsText || "",
        "Ngày xuất dữ liệu": exportDate
    }));

    let ws = XLSX.utils.json_to_sheet(rows);
    let wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ChuyenCan_CapNhat");
    XLSX.writeFile(wb, `ChuyenCan_CapNhat_Lop_${cName}.xlsx`);
}

// Phụ huynh điền Đơn xin phép trên cổng online -> tự động cộng dồn chuyên cần & tải file đơn
async function submitOnlineParentLeaveForm() {
    if (IS_SCHOOL_HUB || !currentUser || currentUser.role !== 'ph') return;
    let parName = (document.getElementById('onlineLeaveParentName') ? document.getElementById('onlineLeaveParentName').value : '').trim();
    let stuName = (document.getElementById('onlineLeaveStudentName') ? document.getElementById('onlineLeaveStudentName').value : '').trim();
    let reason = (document.getElementById('onlineLeaveReasonInput') ? document.getElementById('onlineLeaveReasonInput').value : '').trim();

    if (!parName || !stuName) { alert("Vui lòng nhập đầy đủ Họ tên Phụ huynh và Họ tên Học sinh!"); return; }
    if (!reason) { alert("Vui lòng nhập lý do xin phép!"); return; }

    try {
        localStorage.setItem(`ph_local_parname_${currentUser.loginId}`, parName);
        localStorage.setItem(`ph_local_stuname_${currentUser.loginId}`, stuName);
    } catch (e) {}

    let cName = currentClassMeta.className || CURRENT_CLASS_ID;
    let entrySummary = '';
    let docTitle = '';
    let bodyDetail = '';

    if (phLeaveFormType === 'nghihoc') {
        let validDates = phLeaveDateRows.filter(r => r.date).sort((a, b) => a.date.localeCompare(b.date));
        if (validDates.length === 0) { alert("Vui lòng chọn ít nhất 1 ngày nghỉ học!"); return; }
        let fromVN = formatIsoToDDMMYYYY(validDates[0].date);
        let toVN = formatIsoToDDMMYYYY(validDates[validDates.length - 1].date);
        let sessionsStr = validDates.map(d => `${formatIsoToDDMMYYYY(d.date)} (${d.session})`).join(', ');
        entrySummary = `Nghỉ học ${fromVN}${toVN !== fromVN ? ' - ' + toVN : ''} [${sessionsStr}] (Lý do: ${reason})`;
        docTitle = 'ĐƠN XIN PHÉP NGHỈ HỌC';
        bodyDetail = `Nghỉ học từ ngày ${fromVN} đến ngày ${toVN}.
Chi tiết: ${sessionsStr}`;
    } else if (phLeaveFormType === 'vaotre') {
        let period = document.getElementById('onlineLatePeriod').value;
        let session = document.getElementById('onlineLateSession').value;
        let lateDate = document.getElementById('onlineLateDate').value;
        if (!lateDate) { alert("Vui lòng chọn ngày vào trễ!"); return; }
        let dateVN = formatIsoToDDMMYYYY(lateDate);
        entrySummary = `Vào trễ tiết ${period} buổi ${session} ngày ${dateVN} (Lý do: ${reason})`;
        docTitle = 'ĐƠN XIN PHÉP VÀO TRỄ';
        bodyDetail = `Vào trễ tiết ${period} buổi ${session} ngày ${dateVN}.`;
    } else {
        return;
    }

    let btn = document.getElementById('btnSubmitOnlineLeave');
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang gửi..."; }

    try {
        let prof = studentProfiles.find(p => (p.phId || '').toUpperCase() === (currentUser.loginId || '').toUpperCase());
        if (prof && prof.docId) {
            let newCount = (Number(prof.leaveCount) || 0) + 1;
            let oldDet = (prof.leaveDetails && prof.leaveDetails !== 'Chuyên cần đầy đủ') ? prof.leaveDetails : '';
            let newDet = oldDet ? `${oldDet}; ${entrySummary}` : entrySummary;
            await getClassColRef("student_profiles").doc(prof.docId).update({
                leaveCount: newCount,
                leaveDetails: newDet,
                updatedDate: new Date().toLocaleDateString('vi-VN')
            });
        }

        // Tải về bản lưu đơn xin phép (.doc / HTML chuẩn in) cho phụ huynh lưu giữ
        let now = new Date();
        let htmlDoc = `
            <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
            <head><meta charset='utf-8'><title>${docTitle}</title></head>
            <body style="font-family:'Times New Roman', serif; font-size:14pt; line-height:1.5;">
                <div style="text-align:center; font-weight:bold;">
                    <div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                    <div>Độc lập – Tự do – Hạnh phúc</div>
                    <h2 style="font-size:15pt;">${docTitle}</h2>
                </div>
                <p><b>Kính gửi:</b> Ban giám hiệu Trường ${schoolSettings.schoolName}; Giáo viên chủ nhiệm và Giáo viên bộ môn lớp <b>${cName}</b>.</p>
                <p>Tôi tên là: <b>${parName}</b> — Phụ huynh của em: <b>${stuName}</b> (Lớp ${cName}).</p>
                <p>Nay tôi làm đơn này xin phép cho cháu: ${String(bodyDetail || '').split('\n').join('<br>')}</p>
                <p>Lý do: ${reason}</p>
                <p>Gia đình cam đoan nhắc nhở cháu chép bài và học bài đầy đủ. Xin chân thành cảm ơn!</p>
                <div style="text-align:right; margin-top:24px;">
                    <div>Ngày ${String(now.getDate()).padStart(2,'0')} tháng ${String(now.getMonth()+1).padStart(2,'0')} năm ${now.getFullYear()}</div>
                    <div><b>Phụ huynh học sinh</b></div>
                    <br><br>
                    <div><b>${parName}</b></div>
                </div>
            </body></html>
        `;
        let blob = new Blob(['﻿', htmlDoc], { type: 'application/msword' });
        let url = URL.createObjectURL(blob);
        let a = document.createElement('a');
        a.href = url;
        a.download = `DonXinPhep_${currentUser.loginId}_${getTodayIsoString()}.doc`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);

        alert("✅ Đã gửi đơn xin phép thành công! Hệ thống đã tự động cộng dồn lượt nghỉ vào hồ sơ chuyên cần của lớp.");
        phLeaveFormType = '';
        phLeaveDateRows = [{ id: Date.now(), date: '', session: 'Cả ngày' }];
        renderContentB();
    } catch (err) {
        alert("Lỗi khi gửi đơn xin phép: " + err.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "✔️ Gửi & Tải đơn xin phép"; }
    }
}

// ==========================================
// 10. GVCN: XUẤT EXCEL DANH SÁCH ID HS & ID PH CHƯA XEM (THỐNG KÊ)
// ==========================================
function exportUnviewedIdsExcel(rowIndex) {
    if (typeof XLSX === 'undefined') { alert("Thư viện xuất Excel chưa sẵn sàng!"); return; }
    let rows = window.__currentStatsRowsCache || [];
    let item = rows[rowIndex];
    if (!item) return;
    if (!studentProfiles || studentProfiles.length === 0) {
        alert("Chưa có danh sách tài khoản PH-HS của lớp để đối chiếu!");
        return;
    }

    let hsSet = new Set((item.hsViewed || []).map(x => String(x).toUpperCase()));
    let phSet = new Set((item.phViewed || []).map(x => String(x).toUpperCase()));
    let cName = currentClassMeta.className || CURRENT_CLASS_ID;

    let exportList = [];
    studentProfiles.forEach((p, idx) => {
        let hsUnviewed = p.hsId && !hsSet.has(String(p.hsId).toUpperCase());
        let phUnviewed = p.phId && !phSet.has(String(p.phId).toUpperCase());
        if (hsUnviewed || phUnviewed) {
            exportList.push({
                "STT": exportList.length + 1,
                "Ngày đăng": item.date,
                "Tiêu đề": item.title,
                "ID của HS chưa xem": hsUnviewed ? p.hsId : "(Đã xem)",
                "ID của PH chưa xem": phUnviewed ? p.phId : "(Đã xem)"
            });
        }
    });

    if (exportList.length === 0) {
        alert("🎉 Tuyệt vời! 100% Học sinh và Phụ huynh đều đã xem mục này!");
        return;
    }

    let ws = XLSX.utils.json_to_sheet(exportList);
    let wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSach_ChuaXem");
    XLSX.writeFile(wb, `ChuaXem_Lop_${cName}_${getTodayIsoString()}.xlsx`);
}



// ==========================================
// 11. QUYỀN TỐI CAO ADMIN298 & CHẾ ĐỘ GVCN XEM VỚI VAI TRÒ PH-HS
// ==========================================
function toggleGvcnPreviewAsPhHs() {
    if (!currentUser || currentUser.role !== 'admin') return;
    gvcnPreviewAsPhHs = !gvcnPreviewAsPhHs;
    if (gvcnPreviewAsPhHs) {
        switchView('noti_list');
    } else {
        switchView('welcome_dashboard');
    }
}

async function openAdmin298RoleModal() {
    let modal = document.getElementById('admin298RoleModal');
    let selRole = document.getElementById('selAdmin298Role');
    let selClass = document.getElementById('selAdmin298Class');
    let selTeacher = document.getElementById('selAdmin298Teacher');
    if (!modal || !selRole) return;

    // Nạp danh sách lớp nếu đang rỗng (ví dụ đăng nhập từ trang lớp lẻ hoặc mới mở trang)
    if (schoolClasses.length === 0) {
        try {
            let snap = await db.collection("classes").get();
            snap.forEach(d => schoolClasses.push({ ...d.data(), classId: d.id }));
            schoolClasses.sort((a, b) => String(a.className || a.classId).localeCompare(String(b.className || b.classId), 'vi', { numeric: true }));
        } catch (e) {}
    }

    if (selClass) {
        let opts = schoolClasses.map(c => `<option value="${c.classId}" ${c.classId === CURRENT_CLASS_ID ? 'selected' : ''}>Lớp ${c.className || c.classId} (GVCN: ${c.gvcnName || 'Chưa rõ'})</option>`).join('');
        if (!opts && CURRENT_CLASS_ID) {
            opts = `<option value="${CURRENT_CLASS_ID}" selected>Lớp ${CURRENT_CLASS_ID}</option>`;
        } else if (!opts) {
            opts = `<option value="10A1">Lớp 10A1 (Mẫu kiểm tra)</option>`;
        }
        selClass.innerHTML = opts;
    }

    if (selTeacher) {
        let tOpts = schoolTeachers.map(t => `<option value="${t.teacherId}">${t.teacherName} - Môn ${t.subject || 'Bộ môn'} (${t.teacherId})</option>`).join('');
        if (!tOpts) {
            tOpts = `<option value="admin298_gvbm">GVBM Kiểm Thử (Tất cả lớp)</option>`;
        }
        selTeacher.innerHTML = tOpts;
    }

    if (admin298SimSession && admin298SimSession.role) {
        selRole.value = admin298SimSession.role;
    } else if (!IS_SCHOOL_HUB) {
        selRole.value = 'GVCN';
    } else {
        selRole.value = 'BGH';
    }

    onAdmin298RoleSelectChange();
    modal.style.display = 'flex';
}

function closeAdmin298RoleModal() {
    let modal = document.getElementById('admin298RoleModal');
    if (modal) modal.style.display = 'none';
}

function onAdmin298RoleSelectChange() {
    let role = document.getElementById('selAdmin298Role') ? document.getElementById('selAdmin298Role').value : 'BGH';
    let classWrap = document.getElementById('admin298ClassWrap');
    let teacherWrap = document.getElementById('admin298TeacherWrap');
    if (classWrap) classWrap.style.display = ['GVCN', 'HS', 'PH'].includes(role) ? 'flex' : 'none';
    if (teacherWrap) teacherWrap.style.display = (role === 'GVBM') ? 'flex' : 'none';
}

function confirmAdmin298RoleSwitch() {
    let role = document.getElementById('selAdmin298Role').value;
    let chosenClass = document.getElementById('selAdmin298Class') ? document.getElementById('selAdmin298Class').value : CURRENT_CLASS_ID;
    let chosenTeacher = document.getElementById('selAdmin298Teacher') ? document.getElementById('selAdmin298Teacher').value : '';

    saveAdmin298Session({
        active: true,
        role: role,
        classId: chosenClass,
        teacherId: chosenTeacher
    });
    closeAdmin298RoleModal();

    if (role === 'BGH' || role === 'GVBM') {
        if (!IS_SCHOOL_HUB) {
            window.location.href = 'index.html';
            return;
        }
        applyAdmin298SimulatedRole();
        switchView(role === 'BGH' ? 'bgh_dashboard' : 'gvbm_send_hw');
    } else {
        let targetClass = chosenClass || CURRENT_CLASS_ID || '10A1';
        if (IS_SCHOOL_HUB || CURRENT_CLASS_ID !== targetClass) {
            window.location.href = `index.html?lop=${encodeURIComponent(targetClass)}`;
            return;
        }
        gvcnPreviewAsPhHs = false;
        applyAdmin298SimulatedRole();
        if (role === 'GVCN') switchView('welcome_dashboard');
        else if (role === 'HS') switchView('hs_study_profile');
        else if (role === 'PH') switchView('ph_student_profile');
    }
}

// KHỞI ĐỘNG ỨNG DỤNG
renderApp();
initRealtimeDatabase();
