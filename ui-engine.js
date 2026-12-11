// Copyright: Nguyen Trung Hieu (MrZ298) - lythayhieu@gmail.com
// ==========================================
// UI-ENGINE.JS: Giao Diện Toàn Trường (BGH + GVBM + Danh Sách Lớp) & Cổng Từng Lớp (V6)
// ==========================================
if (typeof formatAuthorDisplay !== 'function') {
    window.formatAuthorDisplay = function(authorName) {
        if (!authorName) return "GVCN";
        let lower = String(authorName).trim().toLowerCase();
        if (lower === "admin" || lower.includes("admin") || lower === "gvcn") return "GVCN";
        return authorName;
    };
}

function renderApp() { renderSidebarA(); renderContentB(); renderBannerSlideshow(); }

function toggleMobileSidebarMenu(forceState) {
    isMobileSidebarOpen = (typeof forceState === 'boolean') ? forceState : !isMobileSidebarOpen;
    if (isMobileSidebarOpen) {
        if (typeof closeAllThemeDropdowns === 'function') closeAllThemeDropdowns();
        if (typeof closeMobileAccountDropdown === 'function') closeMobileAccountDropdown();
    }
    let body = document.getElementById('sidebarMenuBody');
    let backdrop = document.getElementById('mobileMenuBackdrop');
    let btn = document.getElementById('btnMobileMenuExpand');
    let icon = document.getElementById('mobileMenuExpandIcon');

    if (body) body.classList.toggle('mobile-open', isMobileSidebarOpen);
    if (backdrop) backdrop.classList.toggle('open', isMobileSidebarOpen || isMobileThemeOpen || isMobileAccountOpen);
    if (btn) btn.classList.toggle('is-open', isMobileSidebarOpen || btn.dataset.hasActive === '1');
    if (icon) {
        icon.className = isMobileSidebarOpen
            ? 'fa-solid fa-xmark'
            : 'fa-solid fa-bars-staggered';
    }
}

function buildMobileThemeDropdownHtml() {
    let activeLbl = (typeof THEME_LABELS !== 'undefined' && THEME_LABELS[currentThemeKey]) ? THEME_LABELS[currentThemeKey] : 'Nordic';
    let groups = [
        {
            title: 'Tươi sáng',
            items: [
                { key: 'sky', name: 'Sky Pop Gen Z', short: 'Sky Pop', grad: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
                { key: 'matcha', name: 'Matcha Soda', short: 'Matcha', grad: 'linear-gradient(135deg, #059669, #06b6d4)' },
                { key: 'peach', name: 'Peach Milk', short: 'Peach', grad: 'linear-gradient(135deg, #f43f5e, #f97316)' },
                { key: 'lemon', name: 'Lemon Fizz', short: 'Lemon', grad: 'linear-gradient(135deg, #ca8a04, #0f766e)' }
            ]
        },
        {
            title: 'Dịu mắt',
            items: [
                { key: 'sakura', name: 'Sakura Pastel', short: 'Sakura', grad: 'linear-gradient(135deg, #db2777, #9333ea)' },
                { key: 'choco', name: 'Choco Latte', short: 'Latte', grad: 'linear-gradient(135deg, #7f4f24, #b08968)' }
            ]
        },
        {
            title: 'Thanh lịch',
            items: [
                { key: 'nordic', name: 'Nordic Breeze', short: 'Nordic', grad: 'linear-gradient(135deg, #0284c7, #2563eb)' },
                { key: 'sage', name: 'Sage Forest', short: 'Sage', grad: 'linear-gradient(135deg, #059669, #0d9488)' },
                { key: 'lavender', name: 'Lavender Dream', short: 'Lavender', grad: 'linear-gradient(135deg, #7c3aed, #c026d3)' },
                { key: 'warm', name: 'Warm Sunset', short: 'Warm', grad: 'linear-gradient(135deg, #d97706, #ea580c)' }
            ]
        },
        {
            title: 'Cá tính',
            items: [
                { key: 'cyber', name: 'Cyber Neon', short: 'Cyber', grad: 'linear-gradient(135deg, #4f46e5, #06b6d4)' },
                { key: 'midnight', name: 'Midnight Aurora', short: 'Midnight', grad: 'linear-gradient(135deg, #0f172a, #f43f5e)' }
            ]
        }
    ];
    let itemsHtml = groups.map(g => `
        <div class="theme-group-title">${g.title}</div>
        ${g.items.map(o => `
            <button type="button" class="theme-option-item ${currentThemeKey === o.key ? 'active-theme' : ''}" data-theme-key="${o.key}" onclick="applyAppTheme('${o.key}', '${o.short}')">
                <span class="theme-dot" style="background: ${o.grad};"></span>
                <span>${o.name}</span>
            </button>
        `).join('')}
    `).join('');

    return `
        <div class="mobile-theme-wrap" onclick="event.stopPropagation()">
            <button type="button" id="btnMobileThemeSelect" class="m-nav-item ${isMobileThemeOpen ? 'is-open' : ''}" onclick="toggleThemeDropdown(event, 'mobile')" title="Đổi giao diện">
                <i class="fa-solid fa-palette"></i>
                <span class="theme-label-text">${activeLbl}</span>
            </button>
            <div id="themeDropdownMobile" class="theme-dropdown-menu ${isMobileThemeOpen ? 'open' : ''}">
                ${itemsHtml}
            </div>
        </div>
    `;
}

function buildMobileAccountDropdownHtml() {
    if (!currentUser) return '';
    let roleIcon = (currentUser.role === 'admin' || currentUser.role === 'bgh') ? 'fa-solid fa-user-shield' : 'fa-solid fa-circle-user';
    let rolePrefix = (currentUser.role === 'admin' || currentUser.role === 'bgh') ? '👑' : (currentUser.role === 'gvbm' ? '👩‍🏫' : '👤');
    let displayRoleName = currentUser.role === 'bgh' ? 'Ban Giám Hiệu' : (currentUser.role === 'gvbm' ? currentUser.name : formatAuthorDisplay(currentUser.name));
    let switchRole298Btn = currentUser.isAdmin298
        ? `<button type="button" class="menu-btn" style="width:100%; justify-content:center; margin-bottom:4px; background:#6d28d9;" onclick="closeAllMobileOverlays(); openAdmin298RoleModal();"><i class="fa-solid fa-user-gear"></i> Đổi vai trò (admin298)</button>`
        : '';
    let changePassBtn = (!currentUser.isAdmin298 && (currentUser.role === 'admin' || currentUser.role === 'bgh' || currentUser.role === 'gvbm'))
        ? `<button type="button" class="menu-btn" style="width:100%; justify-content:center; margin-bottom:4px;" onclick="closeAllMobileOverlays(); openChangeAuthPassModal();"><i class="fa-solid fa-key"></i> Đổi mật khẩu</button>`
        : '';

    return `
        <div class="mobile-account-wrap" onclick="event.stopPropagation()">
            <button type="button" id="btnMobileAccountSelect" class="m-nav-item ${isMobileAccountOpen ? 'is-open' : ''}" onclick="toggleMobileAccountDropdown(event)" title="Tài khoản: ${displayRoleName}" aria-label="Tài khoản">
                <i class="${roleIcon}"></i>
            </button>
            <div id="accountDropdownMobile" class="account-dropdown-menu ${isMobileAccountOpen ? 'open' : ''}">
                <div class="account-info-header">${rolePrefix} ${displayRoleName}</div>
                ${switchRole298Btn}${changePassBtn}
                <button type="button" class="menu-btn btn-del" style="width:100%; justify-content:center;" onclick="closeAllMobileOverlays(); logout();">
                    <i class="fa-solid fa-right-from-bracket"></i> Đăng xuất
                </button>
            </div>
        </div>
    `;
}

function openHubLoginMode(mode) {
    loginTargetMode = mode;
    switchView('login');
}

function renderSidebarA() {
    let isActive = (viewName) => currentView === viewName ? 'active-tab' : '';
    let mobileThemeHtml = buildMobileThemeDropdownHtml();
    let mobileBarHtml = '';
    let menuItemsHtml = '';

    // ========================================================
    // CHẾ ĐỘ 1: CỔNG THÔNG TIN TOÀN TRƯỜNG (TRANG CHÍNH, BGH & GVBM)
    // ========================================================
    if (IS_SCHOOL_HUB) {
        if (!currentUser || (currentUser.role !== 'bgh' && currentUser.role !== 'gvbm')) {
            let isBghLogin = currentView === 'login' && loginTargetMode === 'bgh';
            let isGvbmLogin = currentView === 'login' && loginTargetMode === 'gvbm';
            mobileBarHtml = `
                <div class="mobile-nav-bar hub-guest-bar">
                    <button type="button" class="m-nav-item ${isActive('home')}" onclick="switchView('home')">🏫 Các lớp</button>
                    <button type="button" class="m-nav-item ${isGvbmLogin ? 'active-tab' : ''}" onclick="openHubLoginMode('gvbm')">👩‍🏫 GVBM</button>
                    ${mobileThemeHtml}
                    <button type="button" class="m-nav-item ${isBghLogin ? 'active-tab' : ''}" onclick="openHubLoginMode('bgh')">🔑 BGH</button>
                </div>
            `;
            menuItemsHtml = `
                <button class="menu-btn mobile-hide-in-grid ${isBghLogin ? 'active-tab' : ''}" onclick="openHubLoginMode('bgh')" style="margin-bottom: 2px;">🔑 Đăng nhập BGH</button>
                <button class="menu-btn mobile-hide-in-grid ${isGvbmLogin ? 'active-tab' : ''}" onclick="openHubLoginMode('gvbm')" style="margin-bottom: 2px; background: var(--accent);">👩‍🏫 GVBM</button>
                <h3>Cổng Toàn Trường</h3>
                <button class="menu-btn mobile-hide-in-grid ${isActive('home')}" onclick="switchView('home')">🏫 Danh sách các lớp</button>
            `;
        } else if (currentUser.role === 'bgh') {
            let hasSecondary = ['bgh_notices_hub', 'bgh_settings', 'home'].includes(currentView);
            let isDashActive = (currentView === 'bgh_dashboard' || currentView === 'bgh_manage_accounts') ? 'active-tab' : '';
            mobileBarHtml = `
                <div class="mobile-nav-bar">
                    <button type="button" class="m-nav-item ${isDashActive}" onclick="switchView('bgh_dashboard')">📋 Phân công</button>
                    <button type="button" id="btnMobileMenuExpand" data-has-active="${hasSecondary ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasSecondary ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                        <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                        <span>Menu</span>
                    </button>
                    ${mobileThemeHtml}
                    ${buildMobileAccountDropdownHtml()}
                </div>
            `;
            menuItemsHtml = `
                <div class="user-badge-box mobile-hide-in-grid">👑 Ban Giám Hiệu</div>${currentUser.isAdmin298 ? `<button class="menu-btn mobile-hide-in-grid" style="background:#6d28d9;" onclick="openAdmin298RoleModal()">🛡️ Đổi vai trò (admin298)</button>` : ""}
                <button class="menu-btn ${isDashActive}" onclick="switchView('bgh_dashboard')">📋 Quản lý phân công & Tài khoản</button>
                <button class="menu-btn ${isActive('bgh_notices_hub')}" onclick="switchView('bgh_notices_hub')">📢 Gửi và quản lý thông báo đến GV</button>
                <button class="menu-btn ${isActive('bgh_settings')}" onclick="switchView('bgh_settings')">⚙️ Cấu hình Trường & Niên khóa</button>
                <button class="menu-btn ${isActive('home')}" onclick="switchView('home')">🏫 Xem danh sách các lớp</button>
                <button class="menu-btn mobile-hide-in-grid" onclick="openChangeAuthPassModal()">🔐 Đổi mật khẩu BGH</button>
                <button class="menu-btn btn-del mobile-hide-in-grid" onclick="logout()" style="margin-top:4px;">🚪 Đăng xuất</button>
            `;
        } else if (currentUser.role === 'gvbm') {
            let myBghList = getMyBghNotices();
            let myKey = getTeacherActorKey();
            let unreadBghCount = myBghList.filter(n => !Array.isArray(n.readBy) || !n.readBy.includes(myKey)).length;
            let bghBadgeHtml = unreadBghCount > 0 ? `<span style="background:#e63946; color:#fff; padding:1px 6px; border-radius:999px; font-size:0.68rem; font-weight:800; margin-left:auto;">${unreadBghCount}</span>` : '';

            let hasSecondary = ['gvbm_profile', 'bgh_notices_view', 'gvbm_send_exam', 'gvbm_manage_dispatch', 'home'].includes(currentView);
            mobileBarHtml = `
                <div class="mobile-nav-bar">
                    <button type="button" class="m-nav-item ${isActive('gvbm_send_hw')}" onclick="switchView('gvbm_send_hw')">📚 Gửi báo bài</button>
                    <button type="button" id="btnMobileMenuExpand" data-has-active="${hasSecondary ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasSecondary ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                        <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                        <span>Menu</span>
                    </button>
                    ${mobileThemeHtml}
                    ${buildMobileAccountDropdownHtml()}
                </div>
            `;
            menuItemsHtml = `
                <button class="menu-btn ${isActive('gvbm_profile')}" onclick="switchView('gvbm_profile')" style="background: var(--bg-sub); color: var(--primary); border: 1.5px solid var(--border-card); font-weight: 800;">👩‍🏫 ${currentUser.name}</button>${currentUser.isAdmin298 ? `<button class="menu-btn mobile-hide-in-grid" style="background:#6d28d9;" onclick="openAdmin298RoleModal()">🛡️ Đổi vai trò (admin298)</button>` : ""}
                <button class="menu-btn ${isActive('bgh_notices_view')}" onclick="switchView('bgh_notices_view')"><span>🏛️ Thông báo từ BGH</span>${bghBadgeHtml}</button>
                <button class="menu-btn ${isActive('gvbm_send_hw')}" onclick="switchView('gvbm_send_hw')">📚 Gửi báo bài</button>
                <button class="menu-btn ${isActive('gvbm_send_exam')}" onclick="switchView('gvbm_send_exam')">📝 Thông báo KT</button>
                <button class="menu-btn ${isActive('gvbm_manage_dispatch')}" onclick="switchView('gvbm_manage_dispatch')">📋 Quản lý báo bài và KT</button>
                <button class="menu-btn ${isActive('home')}" onclick="switchView('home')">🏫 Xem danh sách các lớp</button>
                <button class="menu-btn btn-del mobile-hide-in-grid" onclick="logout()" style="margin-top:4px;">🚪 Đăng xuất</button>
            `;
        }

        document.getElementById('sidebarA').innerHTML = `
            ${mobileBarHtml}
            <div id="sidebarMenuBody" class="sidebar-menu-body ${isMobileSidebarOpen ? 'mobile-open' : ''}">
                ${menuItemsHtml}
            </div>
        `;
        return;
    }

    // ========================================================
    // CHẾ ĐỘ 2: CỔNG THÔNG TIN TỪNG LỚP (?lop=...)
    // ========================================================
    let isGuestOrViewer = (!currentUser || currentUser.role === 'hs' || currentUser.role === 'ph');
    let secondaryViews = isGuestOrViewer
        ? ['noti_list', 'homework_list', 'exam_schedule_view', 'schedule_view', 'album_list', 'forms_user_list', 'hs_study_profile', 'ph_student_profile']
        : ['bgh_notices_view', 'gvcn_ph_hs_contact', 'gvcn_view_stats', 'admin_post', 'sub_post', 'admin_homework', 'admin_exam_schedule', 'admin_schedule', 'admin_album', 'sub_album', 'admin_banner', 'admin_manage_album', 'admin_create_acc', 'admin_del_acc', 'admin_manage_noti', 'sub_manage_noti', 'trash_noti', 'forms_user_list', 'admin_forms'];
    let hasSecondaryActive = secondaryViews.includes(currentView);

    if (!currentUser) {
        mobileBarHtml = `
            <div class="mobile-nav-bar guest-bar">
                <button type="button" class="m-nav-item ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
                <button type="button" id="btnMobileMenuExpand" data-has-active="${hasSecondaryActive ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasSecondaryActive ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                    <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                    <span>Menu</span>
                </button>
                ${mobileThemeHtml}
                <button type="button" class="m-nav-item ${isActive('login')}" onclick="switchView('login')">🔑 Đăng nhập</button>
            </div>
        `;

        menuItemsHtml = `
            <button class="menu-btn mobile-hide-in-grid ${isActive('login')}" onclick="switchView('login')" style="margin-bottom: 2px;">🔑 Đăng nhập</button>
            <h3>Khám Phá</h3>
            <button class="menu-btn mobile-hide-in-grid ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
            <button class="menu-btn ${isActive('noti_list')}" onclick="switchView('noti_list')">📢 Xem thông báo</button>
            <button class="menu-btn ${isActive('homework_list')}" onclick="switchView('homework_list')">📚 Xem báo bài</button>
            <button class="menu-btn ${isActive('exam_schedule_view')}" onclick="switchView('exam_schedule_view')">📅 Xem lịch kiểm tra</button>
            <button class="menu-btn ${isActive('schedule_view')}" onclick="switchView('schedule_view')">📅 Xem TKB</button>
            <button class="menu-btn ${isActive('album_list')}" onclick="switchView('album_list')">🖼️ Góc kỷ niệm</button>
            <button class="menu-btn ${isActive('forms_user_list')}" onclick="switchView('forms_user_list')">📊 Biểu mẫu & Khảo sát</button>
        `;
    } else if (currentUser.role === 'hs' || currentUser.role === 'ph') {
        let isHs = currentUser.role === 'hs';
        let badgeTxt = isHs ? `🎒 ${currentUser.loginId}` : `👨‍👩‍👧 ${currentUser.loginId}`;
        let extraRoleBtn = isHs
            ? `<button class="menu-btn ${isActive('hs_study_profile')}" style="background: var(--accent);" onclick="switchView('hs_study_profile')">📂 Hồ sơ học tập</button>`
            : `<button class="menu-btn ${isActive('ph_student_profile')}" style="background: var(--accent);" onclick="switchView('ph_student_profile')">📂 Hồ sơ học sinh</button>`;

        mobileBarHtml = `
            <div class="mobile-nav-bar">
                <button type="button" class="m-nav-item ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
                <button type="button" id="btnMobileMenuExpand" data-has-active="${hasSecondaryActive ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasSecondaryActive ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                    <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                    <span>Menu</span>
                </button>
                ${mobileThemeHtml}
                ${buildMobileAccountDropdownHtml()}
            </div>
        `;

        menuItemsHtml = `
            <div class="user-badge-box mobile-hide-in-grid">${badgeTxt}</div>${currentUser.isAdmin298 ? `<button class="menu-btn mobile-hide-in-grid" style="background:#6d28d9;" onclick="openAdmin298RoleModal()">🛡️ Đổi vai trò (admin298)</button>` : ""}
            <button class="menu-btn mobile-hide-in-grid ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
            ${extraRoleBtn}
            <button class="menu-btn ${isActive('noti_list')}" onclick="switchView('noti_list')">📢 Xem thông báo</button>
            <button class="menu-btn ${isActive('homework_list')}" onclick="switchView('homework_list')">📚 Xem báo bài</button>
            <button class="menu-btn ${isActive('exam_schedule_view')}" onclick="switchView('exam_schedule_view')">📅 Xem lịch kiểm tra</button>
            <button class="menu-btn ${isActive('schedule_view')}" onclick="switchView('schedule_view')">📅 Xem TKB</button>
            <button class="menu-btn ${isActive('album_list')}" onclick="switchView('album_list')">🖼️ Góc kỷ niệm</button>
            <button class="menu-btn ${isActive('forms_user_list')}" onclick="switchView('forms_user_list')">📊 Biểu mẫu & Khảo sát</button>
            <button class="menu-btn btn-del mobile-hide-in-grid" onclick="logout()" style="margin-top:4px;">🚪 Đăng xuất</button>
        `;
        } else if (currentUser.role === 'admin' && gvcnPreviewAsPhHs) {
        let previewSecondary = ['noti_list', 'homework_list', 'exam_schedule_view', 'schedule_view', 'album_list', 'forms_user_list'];
        let hasPrevSec = previewSecondary.includes(currentView);
        mobileBarHtml = `
            <div class="mobile-nav-bar">
                <button type="button" class="m-nav-item ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
                <button type="button" id="btnMobileMenuExpand" data-has-active="${hasPrevSec ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasPrevSec ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                    <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                    <span>Menu</span>
                </button>
                ${mobileThemeHtml}
                <button type="button" class="m-nav-item" style="background:#e63946;" onclick="toggleGvcnPreviewAsPhHs()">🔙 Về GVCN</button>
            </div>
        `;
        menuItemsHtml = `
            <div class="user-badge-box mobile-hide-in-grid" style="background:#ccfbf1; color:#115e59; border-color:#2dd4bf;">👁️ Đang xem vai trò PH-HS</div>
            <button class="menu-btn btn-del" onclick="toggleGvcnPreviewAsPhHs()" style="margin-bottom:4px;">🔙 Quay lại giao diện GVCN</button>
            <h3>Giao Diện PH – HS</h3>
            <button class="menu-btn mobile-hide-in-grid ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
            <button class="menu-btn ${isActive('noti_list')}" onclick="switchView('noti_list')">📢 Xem thông báo</button>
            <button class="menu-btn ${isActive('homework_list')}" onclick="switchView('homework_list')">📚 Xem báo bài</button>
            <button class="menu-btn ${isActive('exam_schedule_view')}" onclick="switchView('exam_schedule_view')">📅 Xem lịch kiểm tra</button>
            <button class="menu-btn ${isActive('schedule_view')}" onclick="switchView('schedule_view')">📅 Xem TKB</button>
            <button class="menu-btn ${isActive('album_list')}" onclick="switchView('album_list')">🖼️ Góc kỷ niệm</button>
            <button class="menu-btn ${isActive('forms_user_list')}" onclick="switchView('forms_user_list')">📊 Biểu mẫu & Khảo sát</button>
        `;
    } else if (currentUser.role === 'admin') {
        let isMediaParentActive = menuState.adminMediaSub || ['admin_album', 'admin_banner', 'admin_manage_album'].includes(currentView);
        let isNotiParentActive = menuState.adminNotiSub || ['admin_manage_noti', 'trash_noti'].includes(currentView);
        let isFormSurveyParentActive = menuState.adminFormSurveySub || ['forms_user_list', 'admin_forms'].includes(currentView);
        let isAccParentActive = menuState.adminAccSub || ['admin_create_acc', 'admin_del_acc'].includes(currentView);

        let myBghList = getMyBghNotices();
        let myKey = getTeacherActorKey();
        let unreadBghCount = myBghList.filter(n => !Array.isArray(n.readBy) || !n.readBy.includes(myKey)).length;
        let bghBadgeHtml = unreadBghCount > 0 ? `<span style="background:#e63946; color:#fff; padding:1px 6px; border-radius:999px; font-size:0.68rem; font-weight:800; margin-left:auto;">${unreadBghCount}</span>` : '';

        mobileBarHtml = `
            <div class="mobile-nav-bar">
                <button type="button" class="m-nav-item ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
                <button type="button" id="btnMobileMenuExpand" data-has-active="${hasSecondaryActive ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasSecondaryActive ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                    <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                    <span>Menu</span>
                </button>
                ${mobileThemeHtml}
                ${buildMobileAccountDropdownHtml()}
            </div>
        `;

        menuItemsHtml = `
            <div class="user-badge-box mobile-hide-in-grid">👑 GVCN</div>
            ${currentUser.isAdmin298 ? `<button class="menu-btn mobile-hide-in-grid" style="background:#6d28d9;" onclick="openAdmin298RoleModal()">🛡️ Đổi vai trò (admin298)</button>` : ''}
            <button class="menu-btn mobile-hide-in-grid ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
            <button class="menu-btn ${gvcnPreviewAsPhHs ? 'active-tab' : ''}" style="background:#0d9488;" onclick="toggleGvcnPreviewAsPhHs()">👁️ Xem với vai trò PH-HS</button>
            <button class="menu-btn ${isActive('bgh_notices_view')}" onclick="switchView('bgh_notices_view')"><span>🏛️ Thông báo từ BGH</span>${bghBadgeHtml}</button>
            <button class="menu-btn ${isActive('gvcn_ph_hs_contact')}" onclick="switchView('gvcn_ph_hs_contact')">📞 Quản lý và liên lạc PH-HS</button>
            <button class="menu-btn ${isActive('gvcn_view_stats')}" onclick="switchView('gvcn_view_stats')">📊 Thống kê</button>
            <button class="menu-btn ${isActive('admin_post')}" onclick="switchView('admin_post')">✍️ Đăng thông báo mới</button>
            <button class="menu-btn ${isActive('admin_homework')}" onclick="switchView('admin_homework')">📖 Đăng báo bài</button>
            <button class="menu-btn ${isActive('admin_exam_schedule')}" onclick="switchView('admin_exam_schedule')">📝 Đăng lịch KT</button>
            <button class="menu-btn ${isActive('admin_schedule')}" onclick="switchView('admin_schedule')">📅 Đăng TKB</button>

            <button class="menu-btn ${isMediaParentActive ? 'parent-open' : ''}" onclick="toggleSubMenu('adminMediaSub')">✨ Quản lý ảnh</button>
            <div id="adminMediaSub" class="sub-menu" style="display:${menuState.adminMediaSub ? '' : 'none'};">
                <span class="sub-menu-label">↳ Tùy chọn Quản lý ảnh</span>
                <button class="menu-btn sub-item-btn ${isActive('admin_album')}" onclick="switchView('admin_album')">📷 Đăng ảnh kỷ niệm</button>
                <button class="menu-btn sub-item-btn ${isActive('admin_banner')}" onclick="switchView('admin_banner')">✨ Đăng ảnh banner</button>
                <button class="menu-btn sub-item-btn ${isActive('admin_manage_album')}" onclick="switchView('admin_manage_album')">📁 Danh sách album</button>
            </div>

            <button class="menu-btn ${isNotiParentActive ? 'parent-open' : ''}" onclick="toggleSubMenu('adminNotiSub')">📋 Quản lý nội dung đã đăng</button>
            <div id="adminNotiSub" class="sub-menu" style="display:${menuState.adminNotiSub ? '' : 'none'};">
                <span class="sub-menu-label">↳ TB / Báo bài / Lịch KT / TKB</span>
                <button class="menu-btn sub-item-btn ${isActive('admin_manage_noti')}" onclick="switchView('admin_manage_noti')">📜 Đã đăng (Tất cả)</button>
                <button class="menu-btn sub-item-btn ${isActive('trash_noti')}" onclick="switchView('trash_noti')">📁 Đã xóa (Thùng rác)</button>
            </div>

            <button class="menu-btn ${isFormSurveyParentActive ? 'parent-open' : ''}" onclick="toggleSubMenu('adminFormSurveySub')">📊 Biểu mẫu & Khảo sát</button>
            <div id="adminFormSurveySub" class="sub-menu" style="display:${menuState.adminFormSurveySub ? '' : 'none'};">
                <span class="sub-menu-label">↳ Tùy chọn Biểu mẫu & Khảo sát</span>
                <button class="menu-btn sub-item-btn ${isActive('admin_forms')}" onclick="switchView('admin_forms')">⚙️ Quản lý Biểu mẫu & Khảo sát</button>
                <button class="menu-btn sub-item-btn ${isActive('forms_user_list')}" onclick="switchView('forms_user_list')">👁️ Xem giao diện PH/HS</button>
            </div>

            <button class="menu-btn ${isAccParentActive ? 'parent-open' : ''}" onclick="toggleSubMenu('adminAccSub')">👥 Quản lý tài khoản Cán bộ</button>
            <div id="adminAccSub" class="sub-menu" style="display:${menuState.adminAccSub ? '' : 'none'};">
                <span class="sub-menu-label">↳ Tài khoản Cán bộ lớp</span>
                <button class="menu-btn sub-item-btn ${isActive('admin_create_acc')}" onclick="switchView('admin_create_acc')">➕ Tạo tài khoản/pass mới</button>
                <button class="menu-btn sub-item-btn ${isActive('admin_del_acc')}" onclick="switchView('admin_del_acc')">🗑️ Danh sách tài khoản</button>
                <button class="menu-btn sub-item-btn" onclick="openChangeAuthPassModal()">🔐 Đổi mật khẩu GVCN</button>
            </div>

            <button class="menu-btn btn-del mobile-hide-in-grid" onclick="logout()" style="margin-top:4px;">🚪 Đăng xuất</button>
        `;
    } else {
        mobileBarHtml = `
            <div class="mobile-nav-bar">
                <button type="button" class="m-nav-item ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
                <button type="button" id="btnMobileMenuExpand" data-has-active="${hasSecondaryActive ? '1' : '0'}" class="m-nav-item ${isMobileSidebarOpen || hasSecondaryActive ? 'is-open' : ''}" onclick="toggleMobileSidebarMenu()">
                    <i id="mobileMenuExpandIcon" class="fa-solid ${isMobileSidebarOpen ? 'fa-xmark' : 'fa-bars-staggered'}"></i>
                    <span>Menu</span>
                </button>
                ${mobileThemeHtml}
                ${buildMobileAccountDropdownHtml()}
            </div>
        `;

        menuItemsHtml = `
            <div class="user-badge-box mobile-hide-in-grid">👤 ${currentUser.name}</div>
            <button class="menu-btn mobile-hide-in-grid ${isActive('home')}" onclick="switchView('home')">🏠 Trang chủ</button>
            <button class="menu-btn ${isActive('sub_post')}" onclick="switchView('sub_post')">✍️ Đăng thông báo mới</button>
            <button class="menu-btn ${isActive('admin_homework')}" onclick="switchView('admin_homework')">📖 Đăng báo bài mới</button>
            <button class="menu-btn ${isActive('admin_exam_schedule')}" onclick="switchView('admin_exam_schedule')">📝 Đăng lịch KT</button>
            <button class="menu-btn ${isActive('admin_schedule')}" onclick="switchView('admin_schedule')">📅 Đăng TKB</button>
            <button class="menu-btn ${isActive('sub_album')}" onclick="switchView('sub_album')">📷 Đăng ảnh kỷ niệm</button>
            <button class="menu-btn ${isActive('sub_manage_noti')}" onclick="switchView('sub_manage_noti')">📋 Thông Báo & Báo Bài Đã Đăng</button>
            <button class="menu-btn ${isActive('forms_user_list')}" onclick="switchView('forms_user_list')">📊 Biểu mẫu & Khảo sát</button>
            <button class="menu-btn btn-del mobile-hide-in-grid" onclick="logout()" style="margin-top:4px;">🚪 Đăng xuất</button>
        `;
    }

    document.getElementById('sidebarA').innerHTML = `
        ${mobileBarHtml}
        <div id="sidebarMenuBody" class="sidebar-menu-body ${isMobileSidebarOpen ? 'mobile-open' : ''}">
            ${menuItemsHtml}
        </div>
    `;
}

function toggleSubMenu(id) {
    menuState[id] = !menuState[id];
    for (let k in menuState) { if (k !== id) menuState[k] = false; }
    renderSidebarA();
}

function switchView(view) {
    closeAllMobileOverlays();
    if (currentView === 'admin_post' || currentView === 'sub_post') {
        let t = document.getElementById('postTitle'), c = document.getElementById('postContent'), p = document.getElementById('postPdfInput'), cat = document.getElementById('postCategorySelect');
        if (t) tempPostTitle = t.value; if (c) tempPostContent = c.innerHTML; if (p) tempPostPdf = p.value; if (cat) tempPostCategory = cat.value;
    }
    if (currentView === 'admin_homework') {
        let h = document.getElementById('hwContent'), p = document.getElementById('hwPdfInput');
        if (h) tempHwContent = h.innerHTML; if (p) tempHwPdf = p.value;
    }
    if (currentView === 'admin_album' || currentView === 'sub_album') {
        let a = document.getElementById('albumBatchTitle'); if (a) tempAlbumTitle = a.value;
    }
    if (!['admin_create_acc','admin_del_acc','admin_manage_noti','trash_noti','admin_album','admin_banner','admin_manage_album','admin_multi_hw','sub_album','admin_forms','forms_user_list','admin_exam_schedule'].includes(view)) {
        menuState.adminAccSub = false; menuState.adminNotiSub = false; menuState.adminMediaSub = false; menuState.adminFormSurveySub = false;
    }
    closeSmartAlertModal(); currentView = view; notiPageOffset = 0; homeworkPageOffset = 0;
    if (!['admin_post','sub_post','admin_multi_noti'].includes(view)) { editingNotiId = null; tempPostTitle = ""; tempPostContent = ""; tempPostPdf = ""; tempPostCategory = "Chung"; currentMultiLinks = []; }
    if (!['admin_homework','admin_multi_hw'].includes(view)) { tempHwContent = ""; tempHwPdf = ""; currentHwMultiLinks = []; }
    if (!['admin_album','sub_album'].includes(view)) { editingAlbumId = null; tempAlbumTitle = ""; currentAlbumLinks = []; }
    if (view !== 'admin_banner') currentBannerLinks = [];
    if (view !== 'admin_exam_schedule') { tempExamList = []; tempHkSubjectList = []; editingExamDocId = null; tempExamFileUrl = ''; adminExamSubTab = ''; }
    if (view !== 'gvbm_send_hw' && view !== 'gvbm_send_exam') { teacherEditingDispatchDocId = null; }
    renderApp();
}

function filterSchoolClassesGrid(keyword) {
    let kw = (keyword || '').toLowerCase().trim();
    document.querySelectorAll('.class-hub-card').forEach(card => {
        let text = (card.dataset.search || '').toLowerCase();
        card.style.display = text.includes(kw) ? 'flex' : 'none';
    });
}

function filterBghAdminTable(keyword) {
    let kw = (keyword || '').toLowerCase().trim();
    document.querySelectorAll('#bghClassesTableBody tr').forEach(row => {
        let text = (row.dataset.search || '').toLowerCase();
        row.style.display = text.includes(kw) ? '' : 'none';
    });
}

function filterBghAccountManagerTable(keyword) {
    let kw = (keyword || '').toLowerCase().trim();
    document.querySelectorAll('#bghAccountManagerTbody tr').forEach(row => {
        let text = (row.dataset.search || '').toLowerCase();
        row.style.display = text.includes(kw) ? '' : 'none';
    });
}

// ==========================================
// RENDER CONTENT B (TOÀN TRƯỜNG + BGH + GVBM + TỪNG LỚP)
// ==========================================
function renderContentB() {
    let b = document.getElementById('contentB');
    b.innerHTML = '';

    // ========================================================
    // CHẾ ĐỘ 1: CỔNG THÔNG TIN TOÀN TRƯỜNG (IS_SCHOOL_HUB)
    // ========================================================
    if (IS_SCHOOL_HUB) {
        if (currentView === 'login') {
            let isGvbm = (loginTargetMode === 'gvbm');
            b.innerHTML = `
                <div style="max-width:340px; margin: 20px auto; width:100%; display:flex; flex-direction:column; gap:8px; background:var(--bg-item); padding:16px; border-radius:12px; border:1px solid var(--border-card);">
                    <h3 style="color:var(--primary); text-align:center; font-size: 1rem;">${isGvbm ? '👩‍🏫 Đăng Nhập Giáo Viên Bộ Môn' : '🔑 Đăng Nhập Ban Giám Hiệu'}</h3>
                    <div class="form-group">
                        <label>${isGvbm ? 'ID đăng nhập (VD: nguvan132, khtn209...):' : 'Tài khoản BGH:'}</label>
                        <input type="text" id="loginUser" value="${isGvbm ? '' : 'bgh'}" placeholder="${isGvbm ? 'Nhập ID do BGH cấp...' : 'Nhập tài khoản BGH...'}">
                    </div>
                    <div class="form-group">
                        <label>Mật khẩu:</label>
                        <div class="password-wrapper">
                            <input type="password" id="loginPass" placeholder="Nhập mật khẩu..." onkeydown="if(event.key==='Enter') handleLogin()">
                            <button type="button" class="toggle-password" onclick="togglePasswordVisibility()">👁️</button>
                        </div>
                    </div>
                    <label class="remember-row">
                        <input type="checkbox" id="loginRememberMe">
                        <span>Ghi nhớ đăng nhập trên thiết bị này</span>
                    </label>
                    <button type="button" id="btnConfirmLogin" class="menu-btn" style="justify-content:center; margin-top:4px; background: var(--grad-primary);" onclick="handleLogin()">Xác Nhận</button>
                </div>
            `;
            return;
        }

        // -------------------- GIAO DIỆN GVBM --------------------
        if (currentUser && currentUser.role === 'gvbm') {
            ensureTeacherRuleRowsInit();

            // 1.1. Thẻ Tên GVBM (Tài khoản & Lớp phụ trách)
            if (currentView === 'gvbm_profile') {
                let assignedStr = Array.isArray(currentUser.assignedClasses) ? currentUser.assignedClasses.join(';') : '';
                let isLockedInput = (assignedStr.length > 0 && !teacherAssignedClassesEditing);
                b.innerHTML = `
                    <div style="max-width:520px; margin: 12px auto; width:100%; display:flex; flex-direction:column; gap:10px; background:var(--bg-item); padding:16px; border-radius:10px; border:1px solid var(--border-card);">
                        <h3 style="color:var(--primary); font-size: 1rem; border-bottom:1.5px solid var(--border-card); padding-bottom:6px;">👩‍🏫 Thông Tin Tài Khoản Giáo Viên Bộ Môn</h3>
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:var(--bg-sub); padding:10px; border-radius:8px; border:1px solid var(--border-card);">
                            <div>
                                <div style="font-size:0.9rem; font-weight:800; color:var(--primary);">${currentUser.name}</div>
                                <div style="font-size:0.78rem; color:var(--text-sub);">📘 Môn phụ trách: <b>${currentUser.subject || 'Bộ môn'}</b> | 🆔 ID: <b>${currentUser.teacherId}</b></div>
                            </div>
                            <button type="button" class="menu-btn" style="background:#457b9d; padding:5px 10px; font-size:0.76rem;" onclick="openChangeAuthPassModal()">🔐 Đổi mật khẩu</button>
                        </div>

                        <div class="form-group" style="margin-top:4px;">
                            <label>Danh sách lớp phụ trách:</label>
                            <div style="display:flex; gap:6px; align-items:center;">
                                <input type="text" id="inpGvbmAssignedClasses" value="${assignedStr}" placeholder="GVBM nhập theo cú pháp: 10A1;10A2;…" ${isLockedInput ? 'readonly style="flex:1; background:var(--bg-sub); font-weight:700; color:var(--primary);"' : 'style="flex:1;"'}>
                                <button type="button" class="menu-btn" style="background:#2a9d8f; padding:6px 12px; font-size:0.78rem;" onclick="saveTeacherAssignedClasses()">💾 Lưu</button>
                                <button type="button" class="menu-btn btn-edit" style="padding:6px 10px; font-size:0.78rem; margin:0;" onclick="enableTeacherAssignedClassesEdit()" title="Chỉnh sửa danh sách lớp">✏️ Sửa</button>
                            </div>
                            <span style="font-size:0.72rem; color:var(--text-sub);">Danh sách này được lưu cố định trên hệ thống để chọn nhanh khi gửi báo bài hoặc thông báo kiểm tra.</span>
                        </div>
                    </div>
                `;
                return;
            }

            // 2. Thẻ Gửi báo bài (Mục B.2)
            if (currentView === 'gvbm_send_hw') {
                let isEditing = Boolean(teacherEditingDispatchDocId);
                let rulesHtml = teacherSendHwRules.map((r, idx) => {
                    let clsLabel = (Array.isArray(r.classes) && r.classes.length > 0) ? r.classes.join(', ') : 'chọn lớp';
                    let hasCls = Array.isArray(r.classes) && r.classes.length > 0;
                    return `
                        <div class="teacher-rule-row">
                            <span style="font-size:0.78rem; font-weight:700; color:var(--primary);">Gửi báo bài cho lớp:</span>
                            <button type="button" class="class-picker-trigger ${hasCls ? 'has-values' : ''}" onclick="openTeacherClassPickerModal('hw', ${idx})">
                                <span>${clsLabel}</span>
                                <i class="fa-solid fa-caret-down"></i>
                            </button>
                            <span style="font-size:0.78rem; font-weight:700; color:var(--primary);">Ngày hoàn thành:</span>
                            <input type="date" value="${r.dueDate || ''}" onchange="teacherSendHwRules[${idx}].dueDate = this.value" style="width:138px;">
                            <button type="button" class="menu-btn" style="background:#2a9d8f; width:28px; height:28px; padding:0; justify-content:center; font-weight:bold;" onclick="addTeacherRuleRow('hw')" title="Thêm dòng lớp khác">+</button>
                            <button type="button" class="btn-clear-icon" onclick="removeOrClearTeacherRuleRow('hw', ${idx})" title="Xóa chọn / Xóa dòng">✖</button>
                        </div>
                    `;
                }).join('');

                b.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <h3 style="color:var(--primary); font-size:0.96rem;">📚 ${isEditing ? 'Chỉnh Sửa Báo Bài Đã Gửi' : 'Gửi Báo Bài Đến Các Lớp'} (Môn: ${currentUser.subject})</h3>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                        ${rulesHtml}
                    </div>
                    <div style="background:var(--bg-item); border:1px solid var(--border-card); border-radius:8px; padding:10px; margin-top:6px; display:flex; flex-direction:column; gap:6px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                            <label style="font-weight:700; font-size:0.8rem; color:var(--primary);">Nội dung báo bài:</label>
                            <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 10px; font-size:0.75rem;" onclick="openRichUploadHelperModal('gvbmHwEditor')">📁 Tải file lên</button>
                        </div>
                        <input type="text" id="gvbmHwDriveInput" placeholder="Dán link Google Drive hoặc URL tài liệu (nếu có)..." onchange="notifyGoogleDriveSharePermission(this.value)">
                        <div class="editor-toolbar">
                            <button type="button" onclick="toggleFormat(this, 'bold')"><b>B</b></button>
                            <button type="button" onclick="toggleFormat(this, 'italic')"><i>I</i></button>
                            <button type="button" onclick="toggleFormat(this, 'underline')"><u>U</u></button>
                            <button type="button" onclick="toggleAlign(this, 'justifyLeft')">Canh trái</button>
                            <button type="button" onclick="toggleAlign(this, 'justifyCenter')">Canh giữa</button>
                            <label class="color-picker-label">🎨 Màu: <input type="color" onchange="changeTextColor(this.value)" value="#1d3557"></label>
                        </div>
                        <div id="gvbmHwEditor" class="rich-editor" contenteditable="true" style="min-height:110px; max-height:220px;"></div>
                    </div>
                    <div style="display:flex; justify-content:center; gap:12px; margin-top:8px;">
                        <button type="button" class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="teacherEditingDispatchDocId=null; switchView('gvbm_manage_dispatch')">Hủy</button>
                        <button type="button" id="btnSubmitGvbmHw" class="menu-btn" style="width:160px; justify-content:center; background:#2a9d8f;" onclick="submitTeacherSendHomework()">${isEditing ? '💾 Cập nhật & Gửi lại' : '🚀 Gửi'}</button>
                    </div>
                `;
                if (window.__pendingGvbmEditHw) {
                    let pending = window.__pendingGvbmEditHw;
                    window.__pendingGvbmEditHw = null;
                    if (document.getElementById('gvbmHwDriveInput')) document.getElementById('gvbmHwDriveInput').value = pending.driveLink || '';
                    if (document.getElementById('gvbmHwEditor')) document.getElementById('gvbmHwEditor').innerHTML = pending.contentHtml || '';
                }
                return;
            }

            // 1.3. Thẻ Thông báo KT (Mục B.1.3)
            if (currentView === 'gvbm_send_exam') {
                let isEditing = Boolean(teacherEditingDispatchDocId);
                let rulesHtml = teacherSendExamRules.map((r, idx) => {
                    let clsLabel = (Array.isArray(r.classes) && r.classes.length > 0) ? r.classes.join(', ') : 'chọn lớp';
                    let hasCls = Array.isArray(r.classes) && r.classes.length > 0;
                    let isKttx = (r.examType === 'HK1-KTTX' || r.examType === 'HK2-KTTX');
                    let isHk = (r.examType === 'HK1' || r.examType === 'HK2');
                    return `
                        <div class="teacher-rule-row">
                            <span style="font-size:0.78rem; font-weight:700; color:var(--primary);">Lớp:</span>
                            <button type="button" class="class-picker-trigger ${hasCls ? 'has-values' : ''}" onclick="openTeacherClassPickerModal('exam', ${idx})">
                                <span>${clsLabel}</span>
                                <i class="fa-solid fa-caret-down"></i>
                            </button>
                            <span style="font-size:0.78rem; font-weight:700; color:var(--primary);">Loại kiểm tra:</span>
                            <select onchange="teacherSendExamRules[${idx}].examType = this.value; renderContentB();" style="width:125px;">
                                <option value="" ${!r.examType ? 'selected' : ''}>-- Chọn --</option>
                                <option value="HK1-KTTX" ${r.examType === 'HK1-KTTX' ? 'selected' : ''}>HK1-KTTX</option>
                                <option value="HK1-ở lớp" ${r.examType === 'HK1-ở lớp' ? 'selected' : ''}>HK1-ở lớp</option>
                                <option value="Giữa HK1" ${r.examType === 'Giữa HK1' ? 'selected' : ''}>Giữa HK1</option>
                                <option value="HK1" ${r.examType === 'HK1' ? 'selected' : ''}>HK1</option>
                                <option value="HK2-KTTX" ${r.examType === 'HK2-KTTX' ? 'selected' : ''}>HK2-KTTX</option>
                                <option value="HK2-ở lớp" ${r.examType === 'HK2-ở lớp' ? 'selected' : ''}>HK2-ở lớp</option>
                                <option value="Giữa HK2" ${r.examType === 'Giữa HK2' ? 'selected' : ''}>Giữa HK2</option>
                                <option value="HK2" ${r.examType === 'HK2' ? 'selected' : ''}>HK2</option>
                            </select>
                            ${isKttx ? `<input type="number" min="1" max="20" placeholder="Lần" value="${r.round || ''}" onchange="teacherSendExamRules[${idx}].round = this.value" style="width:52px; text-align:center;">` : ''}
                            ${!isHk ? `<span style="font-size:0.78rem; font-weight:700; color:var(--primary);">Ngày kiểm tra:</span><input type="date" value="${r.examDate || ''}" onchange="teacherSendExamRules[${idx}].examDate = this.value" style="width:136px;">` : '<span style="font-size:0.74rem; color:var(--text-sub);">(Theo lịch thi tập trung)</span>'}
                            <button type="button" class="menu-btn" style="background:#2a9d8f; width:28px; height:28px; padding:0; justify-content:center; font-weight:bold;" onclick="addTeacherRuleRow('exam')" title="Thêm dòng lớp khác">+</button>
                            <button type="button" class="btn-clear-icon" onclick="removeOrClearTeacherRuleRow('exam', ${idx})" title="Xóa chọn / Xóa dòng">✖</button>
                        </div>
                    `;
                }).join('');

                b.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <h3 style="color:var(--primary); font-size:0.96rem;">📝 ${isEditing ? 'Chỉnh Sửa Thông Báo Kiểm Tra' : 'Gửi Thông Báo Kiểm Tra Đến Các Lớp'} (Môn: ${currentUser.subject})</h3>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                        ${rulesHtml}
                    </div>
                    <div style="background:var(--bg-item); border:1px solid var(--border-card); border-radius:8px; padding:10px; margin-top:6px; display:flex; flex-direction:column; gap:6px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                            <label style="font-weight:700; font-size:0.8rem; color:var(--primary);">Nội dung kiểm tra:</label>
                            <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 10px; font-size:0.75rem;" onclick="openRichUploadHelperModal('gvbmExamEditor')">📁 Tải file lên</button>
                        </div>
                        <input type="text" id="gvbmExamDriveInput" placeholder="Dán link Google Drive hoặc URL đề cương / tài liệu ôn tập..." onchange="notifyGoogleDriveSharePermission(this.value)">
                        <div class="editor-toolbar">
                            <button type="button" onclick="toggleFormat(this, 'bold')"><b>B</b></button>
                            <button type="button" onclick="toggleFormat(this, 'italic')"><i>I</i></button>
                            <button type="button" onclick="toggleFormat(this, 'underline')"><u>U</u></button>
                            <button type="button" onclick="toggleAlign(this, 'justifyLeft')">Canh trái</button>
                            <button type="button" onclick="toggleAlign(this, 'justifyCenter')">Canh giữa</button>
                            <label class="color-picker-label">🎨 Màu: <input type="color" onchange="changeTextColor(this.value)" value="#1d3557"></label>
                        </div>
                        <div id="gvbmExamEditor" class="rich-editor" contenteditable="true" style="min-height:110px; max-height:220px;"></div>
                    </div>
                    <div style="display:flex; justify-content:center; gap:12px; margin-top:8px;">
                        <button type="button" class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="teacherEditingDispatchDocId=null; switchView('gvbm_manage_dispatch')">Hủy</button>
                        <button type="button" id="btnSubmitGvbmExam" class="menu-btn" style="width:160px; justify-content:center; background:#2a9d8f;" onclick="submitTeacherSendExam()">${isEditing ? '💾 Cập nhật & Gửi lại' : '🚀 Gửi'}</button>
                    </div>
                `;
                if (window.__pendingGvbmEditExam) {
                    let pending = window.__pendingGvbmEditExam;
                    window.__pendingGvbmEditExam = null;
                    if (document.getElementById('gvbmExamDriveInput')) document.getElementById('gvbmExamDriveInput').value = pending.driveLink || '';
                    if (document.getElementById('gvbmExamEditor')) document.getElementById('gvbmExamEditor').innerHTML = pending.contentHtml || '';
                }
                return;
            }

            // 1.2 & G.2: Quản lý báo bài và KT (Chia 2 tab con: Báo bài đã gửi & Thông báo KT đã gửi)
            if (currentView === 'gvbm_manage_dispatch') {
                b.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                        <h3 style="color:var(--primary); font-size:0.96rem;">📋 Quản Lý Báo Bài Và Kiểm Tra Đã Gửi</h3>
                        <div style="display:flex; gap:6px;">
                            <button type="button" class="menu-btn ${teacherManageSubTab === 'hw' ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="teacherManageSubTab='hw'; renderContentB();">📚 Báo bài đã gửi</button>
                            <button type="button" class="menu-btn ${teacherManageSubTab === 'exam' ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="teacherManageSubTab='exam'; renderContentB();">📝 Thông báo KT đã gửi</button>
                        </div>
                    </div>
                    <div id="gvbmDispatchListContainer" style="display:flex; flex-direction:column; gap:6px;">
                        <p style="color:var(--text-sub); font-size:0.8rem;">⏳ Đang tải danh sách đã gửi...</p>
                    </div>
                `;
                let colName = teacherManageSubTab === 'hw' ? 'dispatched_homeworks' : 'dispatched_exams';
                db.collection("teachers").doc(currentUser.teacherId).collection(colName).orderBy("createdTimestamp", "desc").get()
                    .then(snap => {
                        let box = document.getElementById('gvbmDispatchListContainer');
                        if (!box) return;
                        if (snap.empty) {
                            box.innerHTML = `<p style="color:var(--text-sub); text-align:center; padding:20px;">Chưa có ${teacherManageSubTab === 'hw' ? 'báo bài' : 'thông báo kiểm tra'} nào được gửi.</p>`;
                            return;
                        }
                        let html = '';
                        snap.forEach(doc => {
                            let d = doc.data();
                            let plain = String(d.contentHtml || '').replace(/<[^>]*>/g, ' ').trim();
                            if (plain.length > 95) plain = plain.slice(0, 95) + '...';
                            html += `
                                <div class="card-item">
                                    <div class="card-info" style="flex:1;">
                                        <h4>[${d.subject || currentUser.subject}] Gửi tới: ${d.targetSummary || '-'}</h4>
                                        <div>${plain || '(Đính kèm tệp / liên kết)'}</div>
                                        <span>🕒 Gửi lúc: ${d.createdDateStr || ''} ${d.isUpdated ? '• ✏️ Đã chỉnh sửa' : ''}</span>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:5px;">
                                        <button type="button" class="menu-btn btn-edit" onclick="startEditTeacherDispatch('${teacherManageSubTab}', '${doc.id}')">Sửa</button>
                                        <button type="button" class="menu-btn btn-del" onclick="deleteTeacherDispatch('${teacherManageSubTab}', '${doc.id}')">Thu hồi</button>
                                    </div>
                                </div>
                            `;
                        });
                        box.innerHTML = html;
                    })
                    .catch(err => {
                        let box = document.getElementById('gvbmDispatchListContainer');
                        if (box) box.innerHTML = `<p style="color:#e63946;">Lỗi tải dữ liệu: ${err.message}</p>`;
                    });
                return;
            }
        }

        // -------------------- BGH: GỬI VÀ QUẢN LÝ THÔNG BÁO ĐẾN GV --------------------
        if (currentView === 'bgh_notices_hub' && currentUser && currentUser.role === 'bgh') {
            let levelInfo = detectSchoolLevelGrades();
            let isSendTab = (bghNoticeSubTab === 'send');

            // Lấy danh sách môn từ danh sách GVBM BGH đã đưa lên
            let subjectSet = new Set();
            schoolTeachers.forEach(t => { if (t.subject) subjectSet.add(capitalizeSubject(t.subject)); });
            let subjectList = Array.from(subjectSet).sort((a, b) => a.localeCompare(b, 'vi'));

            let gradeLabel = bghSelectedGrades.includes('ALL')
                ? `Tất cả khối cấp ${levelInfo.levelName} (${levelInfo.grades.join(', ')})`
                : `Khối ${bghSelectedGrades.join(', ')}`;

            b.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <h3 style="color:var(--primary); font-size:0.98rem;">📢 Gửi Và Quản Lý Thông Báo Đến Giáo Viên</h3>
                    <div style="display:flex; gap:6px;">
                        <button type="button" class="menu-btn ${isSendTab ? 'active-tab' : ''}" style="padding:5px 14px; font-size:0.78rem;" onclick="bghNoticeSubTab='send'; renderContentB();">✍️ Gửi thông báo</button>
                        <button type="button" class="menu-btn ${!isSendTab ? 'active-tab' : ''}" style="padding:5px 14px; font-size:0.78rem;" onclick="bghNoticeSubTab='manage'; renderContentB();">📋 Quản lý thông báo (${bghNotices.length})</button>
                    </div>
                </div>
            `;

            if (isSendTab) {
                let uploadedNamesHtml = bghNoticeUploadedFiles.length > 0
                    ? bghNoticeUploadedFiles.map((f, i) => `<span class="badge-cat" style="display:inline-flex; align-items:center; gap:4px;">📎 ${f.prefixedName} <a href="javascript:void(0)" style="color:#e63946; font-weight:900; text-decoration:none;" onclick="removeBghNoticeUploadedFile(${i})">✖</a></span>`).join(' ')
                    : '<span style="font-size:0.74rem; color:var(--text-sub);">Chưa có file tải lên từ máy.</span>';

                b.innerHTML += `
                    <div style="background:var(--bg-item); border:1px solid var(--border-card); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end;">
                            <div class="form-group" style="min-width:150px; flex:1; margin:0;">
                                <label>Người nhận:</label>
                                <select id="bghNoticeRecipientSelect" onchange="bghNoticeRecipient=this.value; renderContentB();">
                                    <option value="GVCN" ${bghNoticeRecipient === 'GVCN' ? 'selected' : ''}>GVCN</option>
                                    <option value="GVBM" ${bghNoticeRecipient === 'GVBM' ? 'selected' : ''}>GVBM</option>
                                    <option value="ALL" ${bghNoticeRecipient === 'ALL' ? 'selected' : ''}>Toàn trường (GVCN & GVBM)</option>
                                </select>
                            </div>

                            <div class="form-group" style="min-width:190px; flex:1.2; margin:0;">
                                <label>Khối (Nhận diện cấp ${levelInfo.levelName}):</label>
                                <button type="button" class="class-picker-trigger has-values" style="max-width:100%;" onclick="openBghGradePickerModal('create')">
                                    <span>${gradeLabel}</span>
                                    <i class="fa-solid fa-caret-down"></i>
                                </button>
                            </div>

                            <div class="form-group" style="width:165px; margin:0;">
                                <label>Hạn hoàn thành:</label>
                                <input type="date" id="bghNoticeDueDate" onkeydown="return false;">
                            </div>
                        </div>

                        ${bghNoticeRecipient === 'GVBM' ? `
                            <div class="form-group" style="margin:0;">
                                <label>Môn (lấy từ danh sách GVBM BGH đã đưa lên):</label>
                                <select id="bghNoticeSubjectSelect">
                                    <option value="">-- Tất cả các môn --</option>
                                    ${subjectList.map(sub => `<option value="${sub}">${sub}</option>`).join('')}
                                </select>
                            </div>
                        ` : ''}

                        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end;">
                            <div class="form-group" style="flex:1; min-width:220px; margin:0;">
                                <label>Tiêu đề:</label>
                                <input type="text" id="bghNoticeTitleInput" placeholder="BGH nhập tiêu đề thông báo">
                            </div>
                            <label class="remember-row" style="background:#ffe3e3; border:1px solid #ffa8a8; padding:6px 10px; border-radius:6px; color:#c92a2a; font-weight:800;">
                                <input type="checkbox" id="bghNoticeUrgentCheck">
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
                                <label class="color-picker-label">🎨 Màu: <input type="color" onchange="changeTextColor(this.value)" value="#1d3557"></label>
                            </div>
                            <div id="bghNoticeContentEditor" class="rich-editor" contenteditable="true" style="min-height:105px;"></div>
                        </div>

                        <div style="display:flex; flex-direction:column; gap:4px; background:var(--bg-sub); padding:8px; border-radius:8px; border:1px solid var(--border-card);">
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <span style="font-weight:700; font-size:0.78rem; color:var(--primary);">Đính kèm:</span>
                                <input type="file" id="inpBghNoticeAttachFiles" accept=".doc,.docx,.pdf,image/*" multiple style="display:none;" onchange="handleBghNoticeFilesUpload(this)">
                                <button type="button" class="menu-btn" style="background:#457b9d; padding:5px 10px; font-size:0.75rem;" onclick="document.getElementById('inpBghNoticeAttachFiles').click()">📁 Tải file (DOCX, PDF, Ảnh)</button>
                                <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">${uploadedNamesHtml}</div>
                            </div>
                            <div class="drive-hint-banner">
                                💡 Đề xuất: Với file dung lượng lớn hoặc nhiều trang, BGH nên tải lên Google Drive và dán Link Drive/URL vào ô bên dưới để giáo viên xem/tải nhanh nhất (tải trực tiếp tối đa ≤ 700 KB/lần).
                            </div>
                        </div>

                        <div class="form-group" style="margin:0;">
                            <label>Link Drive / URL đính kèm:</label>
                            <input type="text" id="bghNoticeDriveUrlInput" placeholder="Dán link Google Drive hoặc URL tài liệu..." onchange="notifyGoogleDriveSharePermission(this.value)">
                        </div>

                        <div style="display:flex; justify-content:center; gap:12px; margin-top:4px;">
                            <button type="button" class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="resetBghNoticeForm()">Hủy</button>
                            <button type="button" id="btnSendBghNotice" class="menu-btn" style="width:165px; justify-content:center; background:#2a9d8f;" onclick="submitBghNewNotice()">🚀 Gửi thông báo</button>
                        </div>
                    </div>
                `;
            } else {
                b.innerHTML += `
                    <div class="bgh-table-wrap" style="flex:1;">
                        <table class="bgh-table">
                            <thead>
                                <tr>
                                    <th style="width:14%;">Ngày gửi</th>
                                    <th style="width:14%;">Ngày hoàn thành</th>
                                    <th style="width:14%;">Người nhận</th>
                                    <th style="width:12%;">Khối</th>
                                    <th style="width:30%;">Tiêu đề</th>
                                    <th style="width:16%;">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${bghNotices.length === 0 ? '<tr><td colspan="6" style="padding:22px; color:var(--text-sub);">Ban Giám Hiệu chưa gửi thông báo nào.</td></tr>' : ''}
                                ${bghNotices.map(n => {
                                    let gTxt = (Array.isArray(n.grades) && !n.grades.includes('ALL')) ? n.grades.join(', ') : `Tất cả (${levelInfo.levelName})`;
                                    let rTxt = n.recipient === 'ALL' ? 'Toàn trường' : (n.recipient === 'GVBM' ? `GVBM${n.subject ? ' (' + n.subject + ')' : ''}` : 'GVCN');
                                    let uBadge = n.isUrgent ? '<span class="badge-status-locked" style="margin-right:4px;">🚨 KHẨN</span>' : '';
                                    return `
                                        <tr>
                                            <td>${n.createdDateStr || '-'}</td>
                                            <td>${n.dueDate ? formatIsoToDDMMYYYY(n.dueDate) : '-'}</td>
                                            <td><b>${rTxt}</b></td>
                                            <td>${gTxt}</td>
                                            <td style="text-align:left; font-weight:700;">${uBadge}${n.title || ''}</td>
                                            <td>
                                                <div style="display:flex; justify-content:center; gap:5px;">
                                                    <button type="button" class="menu-btn btn-edit" style="padding:4px 8px; font-size:0.74rem; margin:0;" onclick="openBghEditNoticeModal('${n.docId}')" title="Chỉnh sửa thông báo">✏️</button>
                                                    <button type="button" class="menu-btn btn-del" style="padding:4px 8px; font-size:0.74rem;" onclick="deleteBghNoticeItem('${n.docId}')" title="Xóa thông báo">🗑️</button>
                                                </div>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            }
            return;
        }

        // -------------------- GIAO DIỆN BAN GIÁM HIỆU --------------------
        if (currentView === 'bgh_settings' && currentUser && currentUser.role === 'bgh') {
            b.innerHTML = `
                <div style="max-width:480px; margin: 12px auto; width:100%; display:flex; flex-direction:column; gap:10px; background:var(--bg-item); padding:16px; border-radius:10px; border:1px solid var(--border-card);">
                    <h3 style="color:var(--primary); font-size: 1rem; border-bottom:1.5px solid var(--border-card); padding-bottom:6px;">⚙️ Cấu Hình Thông Tin Trường & Niên Khóa</h3>
                    <div class="form-group">
                        <label>Tên trường hiển thị trên toàn hệ thống:</label>
                        <input type="text" id="bghSchoolNameInput" value="${schoolSettings.schoolName}" placeholder="Ví dụ: THCS RẠNG ĐÔNG - TP. HỒ CHÍ MINH">
                    </div>
                    <div class="form-group">
                        <label>Niên khóa hiện tại:</label>
                        <input type="text" id="bghSchoolYearInput" value="${schoolSettings.schoolYear}" placeholder="Ví dụ: Niên khóa 2026 – 2027">
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:6px;">
                        <button type="button" class="menu-btn btn-del" onclick="switchView('bgh_dashboard')">Quay lại</button>
                        <button type="button" class="menu-btn" style="background:#2a9d8f;" onclick="saveBghSchoolSettings()">💾 Lưu Cấu Hình</button>
                    </div>
                </div>
            `;
            return;
        }

        // Mục A (Cách 1): Gộp Quản lý phân công & Tài khoản GV vào 1 bảng điều khiển 2 Tab (GVCN & GVBM)
        if ((currentView === 'bgh_dashboard' || currentView === 'bgh_manage_accounts') && currentUser && currentUser.role === 'bgh') {
            let isGvbmTab = (bghAccountManagerTab === 'gvbm');

            let previewHtml = '';
            if (!isGvbmTab && bghImportPreviewList.length > 0) {
                previewHtml = `
                    <div style="margin-top:6px; padding:8px; background:var(--bg-sub); border:1.5px dashed var(--accent); border-radius:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                            <span style="font-size:0.8rem; font-weight:700; color:var(--primary);">📋 Xem trước ${bghImportPreviewList.length} lớp GVCN từ file Excel:</span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="menu-btn btn-del" style="padding:4px 10px; font-size:0.74rem;" onclick="bghImportPreviewList=[]; renderContentB();">Hủy file</button>
                                <button type="button" id="btnCommitBghExcel" class="menu-btn" style="background:#2a9d8f; padding:5px 12px; font-size:0.76rem;" onclick="commitBghImportedClasses()">🚀 Khởi Tạo & Xuất Excel Bàn Giao</button>
                            </div>
                        </div>
                        <div class="bgh-table-wrap" style="max-height:160px;">
                            <table class="bgh-table">
                                <thead><tr><th>STT</th><th>Mã lớp</th><th>Tên lớp</th><th>Họ tên GVCN</th><th>Mật khẩu dự kiến</th></tr></thead>
                                <tbody>
                                    ${bghImportPreviewList.map((r, idx) => `
                                        <tr>
                                            <td>${idx + 1}</td>
                                            <td><b>${r.classId}</b></td>
                                            <td>${r.className}</td>
                                            <td>${r.gvcnName}</td>
                                            <td><code style="font-weight:bold; color:#e63946;">${r.tempPass}</code></td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }

            let teacherPreviewHtml = '';
            if (isGvbmTab && bghTeacherImportPreviewList.length > 0) {
                teacherPreviewHtml = `
                    <div style="margin-top:6px; padding:8px; background:var(--bg-sub); border:1.5px dashed var(--accent); border-radius:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                            <span style="font-size:0.8rem; font-weight:700; color:var(--primary);">👩‍🏫 Xem trước ${bghTeacherImportPreviewList.length} tài khoản GVBM từ file Excel:</span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="menu-btn btn-del" style="padding:4px 10px; font-size:0.74rem;" onclick="bghTeacherImportPreviewList=[]; renderContentB();">Hủy file</button>
                                <button type="button" id="btnCommitBghTeacherExcel" class="menu-btn" style="background:#2a9d8f; padding:5px 12px; font-size:0.76rem;" onclick="commitBghImportedTeachers()">🚀 Khởi Tạo & Xuất Excel GVBM</button>
                            </div>
                        </div>
                        <div class="bgh-table-wrap" style="max-height:160px;">
                            <table class="bgh-table">
                                <thead><tr><th>STT</th><th>Họ tên GVBM</th><th>Môn giảng dạy</th><th>ID tự sinh (XY)</th><th>Mật khẩu dự kiến</th></tr></thead>
                                <tbody>
                                    ${bghTeacherImportPreviewList.map((t, idx) => `
                                        <tr>
                                            <td>${idx + 1}</td>
                                            <td>${t.teacherName}</td>
                                            <td><b>${t.subject}</b></td>
                                            <td><code style="font-weight:bold; color:var(--primary);">${t.teacherId}</code></td>
                                            <td><code style="font-weight:bold; color:#e63946;">${t.tempPass}</code></td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }

            let toolbarHtml = !isGvbmTab
                ? `
                    <button type="button" class="menu-btn" style="background:#457b9d; padding:5px 10px; font-size:0.75rem;" onclick="downloadBghSampleExcel()">📥 Tải file Excel mẫu</button>
                    <input type="file" id="bghExcelFileInput" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleBghExcelFileSelect(this)">
                    <button type="button" class="menu-btn" style="background:#2a9d8f; padding:5px 10px; font-size:0.75rem;" onclick="document.getElementById('bghExcelFileInput').click()">📤 Nhập Excel phân công đầu năm</button>
                    <button type="button" class="menu-btn" style="padding:5px 10px; font-size:0.75rem;" onclick="exportBghAccountsExcel()">📊 Xuất Excel tài khoản GVCN</button>
                    <button type="button" class="menu-btn btn-del" style="padding:5px 10px; font-size:0.75rem;" onclick="openBghResetYearModal()">🗑️ Dọn dữ liệu cuối năm</button>
                `
                : `
                    <button type="button" class="menu-btn" style="background:#457b9d; padding:5px 10px; font-size:0.75rem;" onclick="downloadBghTeacherSampleExcel()">📥 Tải file Excel mẫu GVBM</button>
                    <input type="file" id="bghTeacherExcelFileInput" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleBghTeacherExcelFileSelect(this)">
                    <button type="button" class="menu-btn" style="background:#2a9d8f; padding:5px 10px; font-size:0.75rem;" onclick="document.getElementById('bghTeacherExcelFileInput').click()">📤 Nhập Excel danh sách GVBM</button>
                    <button type="button" class="menu-btn" style="padding:5px 10px; font-size:0.75rem;" onclick="exportBghTeachersExcel()">📊 Xuất Excel tài khoản GVBM</button>
                `;

            let mainTableHtml = !isGvbmTab
                ? `
                    <table class="bgh-table">
                        <thead>
                            <tr>
                                <th style="width:8%;">Lớp</th>
                                <th style="width:22%;">Họ tên GVCN</th>
                                <th style="width:14%;">Tài khoản / Pass</th>
                                <th style="width:12%;">Trạng thái</th>
                                <th style="width:44%;">Thao tác quản lý</th>
                            </tr>
                        </thead>
                        <tbody id="bghClassesTableBody">
                            ${schoolClasses.length === 0 ? '<tr><td colspan="5" style="padding:20px; color:var(--text-sub);">Chưa có lớp nào. BGH hãy bấm <b>"📤 Nhập Excel phân công đầu năm"</b> để khởi tạo danh sách lớp!</td></tr>' : ''}
                            ${schoolClasses.map(c => {
                                let statusBadge = c.isLocked
                                    ? '<span class="badge-status-locked">🔒 Đang khóa</span>'
                                    : '<span class="badge-status-active">✅ Hoạt động</span>';
                                let lockBtn = c.isLocked
                                    ? `<button type="button" class="menu-btn" style="background:#2a9d8f; padding:3px 7px; font-size:0.7rem;" onclick="bghToggleLockClass('${c.classId}', false)">🔓 Mở khóa</button>`
                                    : `<button type="button" class="menu-btn btn-del" style="padding:3px 7px; font-size:0.7rem;" onclick="bghToggleLockClass('${c.classId}', true)">🔒 Khóa pass</button>`;
                                return `
                                    <tr data-search="${c.classId} ${c.className || ''} ${c.gvcnName || ''}">
                                        <td><a href="?lop=${c.classId}" style="font-weight:900; color:var(--primary); text-decoration:underline;">${c.className || c.classId}</a></td>
                                        <td style="text-align:left; font-weight:600;">${c.gvcnName || '-'}</td>
                                        <td><div style="font-size:0.72rem;">TK: <b>gvcn</b></div><div style="font-size:0.72rem; color:#e63946; font-weight:700;">${c.tempPass || '***'}</div></td>
                                        <td>${statusBadge}</td>
                                        <td>
                                            <div style="display:flex; justify-content:center; gap:4px; flex-wrap:wrap;">
                                                <button type="button" class="menu-btn" style="background:#457b9d; padding:3px 7px; font-size:0.7rem;" onclick="copyClassDirectLink('${c.classId}')" title="Copy đường dẫn lớp">🔗 Link</button>
                                                <button type="button" class="menu-btn btn-edit" style="padding:3px 7px; font-size:0.7rem; margin:0;" onclick="openBghEditClassModal('${c.classId}')">✏️ Sửa</button>
                                                <button type="button" class="menu-btn" style="background:#6d28d9; padding:3px 7px; font-size:0.7rem;" onclick="bghReissueGvcnPassword('${c.classId}')">🔄 Cấp lại pass</button>
                                                ${lockBtn}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                `
                : `
                    <table class="bgh-table">
                        <thead>
                            <tr>
                                <th style="width:6%;">STT</th>
                                <th style="width:22%;">Họ tên GVBM</th>
                                <th style="width:13%;">Môn dạy</th>
                                <th style="width:13%;">ID / Pass</th>
                                <th style="width:11%;">Trạng thái</th>
                                <th style="width:35%;">Thao tác & Tạo mới MK</th>
                            </tr>
                        </thead>
                        <tbody id="bghClassesTableBody">
                            ${schoolTeachers.length === 0 ? '<tr><td colspan="6" style="padding:20px; color:var(--text-sub);">Chưa có dữ liệu GVBM. BGH hãy bấm <b>"📤 Nhập Excel danh sách GVBM"</b> để khởi tạo tài khoản!</td></tr>' : ''}
                            ${schoolTeachers.map((t, idx) => {
                                let statusBadge = t.isLocked
                                    ? '<span class="badge-status-locked">🔒 Đang khóa</span>'
                                    : '<span class="badge-status-active">✅ Hoạt động</span>';
                                let lockBtn = t.isLocked
                                    ? `<button type="button" class="menu-btn" style="background:#2a9d8f; padding:3px 7px; font-size:0.7rem;" onclick="bghToggleLockTeacher('${t.teacherId}', false)">🔓 Mở</button>`
                                    : `<button type="button" class="menu-btn btn-del" style="padding:3px 7px; font-size:0.7rem;" onclick="bghToggleLockTeacher('${t.teacherId}', true)">🔒 Khóa</button>`;
                                return `
                                    <tr data-search="${t.teacherId} ${t.teacherName || ''} ${t.subject || ''}">
                                        <td>${idx + 1}</td>
                                        <td style="text-align:left; font-weight:600;">${t.teacherName || '-'}</td>
                                        <td><b>${t.subject || '-'}</b></td>
                                        <td><div style="font-size:0.72rem;">ID: <b style="color:var(--primary);">${t.teacherId}</b></div><div style="font-size:0.72rem; color:#e63946; font-weight:700;">${t.tempPass || '***'}</div></td>
                                        <td>${statusBadge}</td>
                                        <td>
                                            <div style="display:flex; justify-content:center; align-items:center; gap:5px; flex-wrap:wrap;">
                                                <button type="button" class="menu-btn btn-edit" style="padding:3px 7px; font-size:0.7rem; margin:0;" onclick="openBghEditTeacherModal('${t.teacherId}')">✏️ Sửa</button>
                                                <a href="javascript:void(0)" style="color:var(--primary); font-weight:800; font-size:0.74rem; text-decoration:underline;" onclick="bghReissueTeacherPassword('${t.teacherId}', true)">Tạo mới MK</a>
                                                <button type="button" class="menu-btn" style="background:#2a9d8f; padding:3px 7px; font-size:0.7rem;" onclick="copyTeacherCredentials('${t.teacherId}', '${t.tempPass || ''}')">📋 Copy</button>
                                                ${lockBtn}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                `;

            b.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <h3 style="color:var(--primary); font-size:0.98rem;">👑 Bảng Điều Khiển Ban Giám Hiệu</h3>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="menu-btn ${!isGvbmTab ? 'active-tab' : ''}" style="padding:5px 14px; font-size:0.78rem;" onclick="bghAccountManagerTab='gvcn'; renderContentB();">👑 Quản lý Lớp & GVCN (${schoolClasses.length})</button>
                        <button type="button" class="menu-btn ${isGvbmTab ? 'active-tab' : ''}" style="padding:5px 14px; font-size:0.78rem;" onclick="bghAccountManagerTab='gvbm'; renderContentB();">👩‍🏫 Quản lý GVBM (${schoolTeachers.length})</button>
                    </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                    ${toolbarHtml}
                </div>
                ${previewHtml}
                ${teacherPreviewHtml}
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin:6px 0; flex-wrap:wrap;">
                    <span style="font-size:0.8rem; font-weight:700; color:var(--text-sub);">${!isGvbmTab ? `Tổng số lớp đang quản lý: <b>${schoolClasses.length}</b> lớp` : `Tổng số giáo viên bộ môn: <b>${schoolTeachers.length}</b> GVBM`}</span>
                    <input type="text" placeholder="${!isGvbmTab ? '🔍 Lọc nhanh theo tên lớp hoặc tên GVCN...' : '🔍 Lọc nhanh theo tên GVBM, môn hoặc ID...'}" style="width:260px; max-width:100%;" oninput="filterBghAdminTable(this.value)">
                </div>
                <div class="bgh-table-wrap" style="flex:1; min-height:180px;">
                    ${mainTableHtml}
                </div>
            `;
            return;
        }

        // Trang chủ Toàn trường dành cho Phụ huynh, Học sinh, Giáo viên chọn lớp
        b.innerHTML = `
            ${getAdaptiveGreetingBanner(false)}
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:4px;">
                <h3 style="color:var(--primary); font-size:0.98rem;">🏫 Chọn Lớp Để Xem Thông Tin Học Tập</h3>
                <input type="text" id="hubClassSearchInput" placeholder="🔍 Nhập tên lớp hoặc tên GVCN..." style="width:260px; max-width:100%;" oninput="filterSchoolClassesGrid(this.value)">
            </div>
            ${schoolClasses.length === 0 ? '<div style="text-align:center; padding:30px; color:var(--text-sub);">Hệ thống đang cập nhật danh sách các lớp. Ban Giám Hiệu vui lòng đăng nhập để nạp danh sách phân công lớp!</div>' : ''}
            <div class="class-grid-wrap">
                ${schoolClasses.map(c => `
                    <div class="class-hub-card" data-search="${c.classId} ${c.className || ''} ${c.gvcnName || ''}" onclick="window.location.href='?lop=${encodeURIComponent(c.classId)}'">
                        <div class="c-title">
                            <span>Lớp ${c.className || c.classId}</span>
                            <i class="fa-solid fa-graduation-cap" style="opacity:0.75;"></i>
                        </div>
                        <div class="c-gvcn">👩‍🏫 GVCN: ${c.gvcnName || 'Đang cập nhật'}</div>
                        <div class="c-enter">Vào trang lớp ${c.className || c.classId} ➡️</div>
                    </div>
                `).join('')}
            </div>
        `;
        return;
    }

    // ========================================================
    // CHẾ ĐỘ 2: CỔNG THÔNG TIN TỪNG LỚP (?lop=...)
    // ========================================================
    let displayClassName = currentClassMeta.className || CURRENT_CLASS_ID;


        // -------------------- THẺ "THÔNG BÁO TỪ BGH" (DÙNG CHUNG CHO GVBM & GVCN) --------------------
        if (currentView === 'bgh_notices_view' && currentUser && (currentUser.role === 'gvbm' || currentUser.role === 'admin')) {
            let myList = getMyBghNotices();
            let myKey = getTeacherActorKey();
            b.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <h3 style="color:var(--primary); font-size:0.98rem;">🏛️ Thông Báo Từ Ban Giám Hiệu</h3>
                    <span style="font-size:0.76rem; color:var(--text-sub);">Tổng số: <b>${myList.length}</b> thông báo</span>
                </div>
                <div class="exam-table-wrap">
                    <table class="exam-table">
                        <thead>
                            <tr>
                                <th style="width:8%;">STT</th>
                                <th style="width:17%;">Ngày gửi</th>
                                <th style="width:17%;">Hạn hoàn thành</th>
                                <th style="width:38%;">Nội dung</th>
                                <th style="width:20%;">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${myList.length === 0 ? '<tr><td colspan="5" style="padding:22px; color:var(--text-sub);">Hiện chưa có thông báo nào từ Ban Giám Hiệu.</td></tr>' : ''}
                            ${myList.map((n, idx) => {
                                let isRead = Array.isArray(n.readBy) && n.readBy.includes(myKey);
                                let rowCls = n.isUrgent ? 'row-bgh-urgent' : 'row-normal';
                                let titlePrefix = n.isUrgent ? '🚨 KHẨN: ' : '';
                                let statusHtml = isRead
                                    ? '<span class="badge-status-active">✔️ Đã xem</span>'
                                    : '<span class="badge-status-warn">⏳ Chưa xem</span>';
                                return `
                                    <tr class="${rowCls}">
                                        <td>${idx + 1}</td>
                                        <td><b>${n.createdDateStr || '-'}</b></td>
                                        <td><b>${n.dueDate ? formatIsoToDDMMYYYY(n.dueDate) : 'Không giới hạn'}</b></td>
                                        <td style="text-align:left; padding:7px 8px;">
                                            <div style="font-weight:700; margin-bottom:3px;">${titlePrefix}${n.title || ''}</div>
                                            <a href="javascript:void(0)" style="color:inherit; font-weight:800; text-decoration:underline; font-size:0.8rem;" onclick="openBghNoticeDetailModal('${n.docId}')">Xem</a>
                                        </td>
                                        <td>${statusHtml}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
            return;
        }

    if (currentView === 'welcome_dashboard') {
        let h = new Date().getHours(), isTeacher = (currentUser && (currentUser.role === 'admin' || currentUser.name.includes('GVCN') || currentUser.name.includes('admin')));
        let x = isTeacher ? 'thầy/cô' : 'bạn';
        let y = (h < 12) ? 'ngày tràn đầy năng lượng và vui vẻ!' : (h < 18 ? 'buổi chiều đầy phấn khởi, tươi vui!' : 'buổi tối bình an và một giấc ngủ ngon!');
        let bgStyle = (h < 12) ? 'linear-gradient(135deg, #fff9db 0%, #ffe8cc 50%, #d8f5a2 100%)' : (h < 18 ? 'linear-gradient(135deg, #e3fafc 0%, #c5f6fa 50%, #d0ebff 100%)' : 'linear-gradient(135deg, #f3f0ff 0%, #e5dbff 50%, #dbe4ff 100%)');
        let textColor = (h < 12) ? '#d9480f' : (h < 18 ? '#0c8599' : '#5f3dc4');
        b.innerHTML = `<div class="welcome-card-box" style="background:${bgStyle};"><div class="welcome-greeting-text" style="color:${textColor};">Xin chào ${x}, chúc ${x} một ${y}</div></div>`;
        return;
    }

    if (currentView === 'home') {
        b.innerHTML = `<div style="flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center; width:100%; padding:10px 15px;">${getAdaptiveGreetingBanner(true)}<div style="width:100%; max-width:900px; display:flex; flex-direction:column; align-items:center; gap:6px;">${getCrossNotificationBanners('home')}</div></div>`;
        return;
    }

    // 1. DANH SÁCH THÔNG BÁO (GIỮ THIẾT KẾ V6 + GHIM LÊN ĐẦU)
    if (currentView === 'noti_list') {
        let sortedNotis = [...notifications].sort((a, b) => {
            if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
            return (b.id || 0) - (a.id || 0);
        });
        let sliceNotis = sortedNotis.slice(notiPageOffset, notiPageOffset + 5);
        b.innerHTML = `
            ${getAdaptiveGreetingBanner(false)}
            ${getCrossNotificationBanners('noti_list')}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                <h3 style="color:var(--primary); font-size: 0.95rem;">📢 Danh sách thông báo</h3>
                <button class="menu-btn" style="padding:4px 8px; font-size:0.75rem; flex-shrink:0;" onclick="openSearchModal()">🔍 Tìm kiếm</button>
            </div>
        `;
        if (sliceNotis.length === 0) b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:20px;">Chưa có thông báo nào.</p>';
        else {
            sliceNotis.forEach(item => {
                let div = document.createElement('div');
                div.className = `card-item ${item.isPinned ? 'pinned-item' : ''}`;
                let pinBadge = item.isPinned ? `<span class="badge-pin">📌 ĐÃ GHIM</span>` : '';
                div.innerHTML = `<div class="card-info" style="cursor:pointer; flex:1;" onclick="showFullDetail(${item.id})"><h4>${pinBadge}Thông báo số ${item.id}: ${item.title}</h4><span>📅 ${item.date} | ✍️ ${formatAuthorDisplay(item.author)}</span></div>`;
                b.appendChild(div);
            });
            let nav = document.createElement('div'); nav.className = 'pagination-bar';
            if (notiPageOffset > 0) nav.innerHTML += `<button class="menu-btn" style="padding:4px 8px; font-size:0.75rem;" onclick="changePage(-5)">⬅️ Trở về</button>`;
            if (notiPageOffset + 5 < sortedNotis.length) nav.innerHTML += `<button class="menu-btn" style="padding:4px 8px; font-size:0.75rem;" onclick="changePage(5)">Xem tiếp ➡️</button>`;
            b.appendChild(nav);
        }
    }
    // 2. XEM BÁO BÀI THEO NGÀY (MỤC D.4 & E: CHỌN NGÀY -> BẢNG 3 CỘT MÔN | NỘI DUNG CHUẨN BỊ (XEM) | NGƯỜI ĐĂNG)
    else if (currentView === 'homework_list') {
        if (!selectedViewHomeworkDate) {
            selectedViewHomeworkDate = getDefaultNextSchoolDayIso();
        }
        let dayItems = dailyHomeworkItems.filter(d => d.dueDate === selectedViewHomeworkDate);

        // Nếu có môn khẩn được bấm từ banner -> đưa lên đầu và tô đỏ
        dayItems.sort((a, b) => {
            let aUrg = (highlightedUrgentSubject && normalizeVietnameseText(a.subject) === normalizeVietnameseText(highlightedUrgentSubject)) || isDailyHomeworkUrgent(a);
            let bUrg = (highlightedUrgentSubject && normalizeVietnameseText(b.subject) === normalizeVietnameseText(highlightedUrgentSubject)) || isDailyHomeworkUrgent(b);
            if (aUrg !== bUrg) return bUrg ? 1 : -1;
            return (b.updatedTimestamp || b.createdTimestamp || 0) - (a.updatedTimestamp || a.createdTimestamp || 0);
        });

        b.innerHTML = `
            ${getAdaptiveGreetingBanner(false)}
            ${getCrossNotificationBanners('homework_list')}
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px; background:var(--bg-item); padding:8px 10px; border-radius:8px; border:1px solid var(--border-card);">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <label style="font-weight:800; font-size:0.86rem; color:var(--primary);">📚 Xem báo bài của ngày:</label>
                    <input type="date" value="${selectedViewHomeworkDate}" onchange="selectedViewHomeworkDate=this.value; highlightedUrgentSubject=''; renderContentB();" style="font-weight:700; color:var(--primary);">
                </div>
                <span style="font-size:0.75rem; color:var(--text-sub);">Chuẩn bị bài cho ngày <b>${formatIsoToDDMMYYYY(selectedViewHomeworkDate)}</b></span>
            </div>
            <div class="exam-table-wrap">
                <table class="exam-table">
                    <thead>
                        <tr>
                            <th style="width:26%;">Môn</th>
                            <th style="width:44%;">Nội dung chuẩn bị</th>
                            <th style="width:30%;">Người đăng</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${dayItems.length === 0 ? `
                            <tr>
                                <td colspan="3" style="padding:20px 12px; text-align:center; color:var(--text-main); font-style:italic; line-height:1.5;">
                                    “Học sinh học và làm bài tập (nếu có), xem tài liệu học tập để chuẩn bị cho bài mới.”
                                </td>
                            </tr>
                        ` : dayItems.map(it => {
                            let isUrg = (highlightedUrgentSubject && normalizeVietnameseText(it.subject) === normalizeVietnameseText(highlightedUrgentSubject)) || isDailyHomeworkUrgent(it);
                            let rowCls = isUrg ? 'row-pastel-red' : 'row-normal';
                            let urgBadge = isUrg ? `<div style="font-size:0.66rem; color:#c92a2a; font-weight:800;">🚨 ${it.isUpdated ? 'Mới cập nhật' : 'Đăng gấp'}</div>` : '';
                            return `
                                <tr class="${rowCls}">
                                    <td><b>${it.subject || '(Chung)'}</b>${urgBadge}</td>
                                    <td>
                                        <button type="button" class="btn-view-exam-link" onclick="openSingleStudentHomeworkPopup('${it.docId}')">Xem</button>
                                    </td>
                                    <td><b>${it.senderDisplay || it.senderName || 'GV'}</b></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    // 3. XEM LỊCH KIỂM TRA (MỤC F: BỘ LỌC THEO MÔN, HẠN KT, LOẠI BÀI KT + LÀM NỔI BẬT MÔN KHẨN)
    else if (currentView === 'exam_schedule_view') {
        let validExams = getValidExams();

        // Tạo danh sách Môn từ danh sách GVBM toàn trường BGH đưa lên + các môn đang có trong lịch kiểm tra của lớp
        let subjectSet = new Set();
        schoolTeachers.forEach(t => { if (t.subject && t.subject !== 'Bộ môn') subjectSet.add(capitalizeSubject(t.subject)); });
        validExams.forEach(e => { if (e.subject && e.examDate !== 'Theo lịch thi') subjectSet.add(capitalizeSubject(e.subject)); });
        let allSubjects = Array.from(subjectSet).sort((a, b) => a.localeCompare(b, 'vi'));

        let displayRows = [];
        let hkParents = validExams.filter(e => e.examDate === 'Theo lịch thi');
        let usedChildIds = new Set();

        hkParents.forEach(hk => {
            let hkLabel = hk.examType || 'HK';
            displayRows.push({
                isHkOverview: true,
                rowClass: 'row-hk-overview',
                dateText: 'Tập trung',
                subjectText: `Toàn bộ lịch thi tập trung ${hkLabel}`,
                rawSubject: '',
                diffDays: 999,
                typeText: hkLabel,
                createdDate: hk.createdDate || '',
                author: hk.author || 'GVCN',
                onClickView: `openHkFullScheduleModal('${hk.docId}')`
            });

            let children = validExams
                .filter(c => c.parentHkDocId === hk.docId)
                .sort((a, b) => new Date(a.examDate) - new Date(b.examDate));

            children.forEach(ch => {
                usedChildIds.add(ch.docId);
                let diff = getDayDiffFromToday(ch.examDate);
                let isUrgSub = highlightedUrgentExamSubject && normalizeVietnameseText(ch.subject) === normalizeVietnameseText(highlightedUrgentExamSubject);
                let rClass = (diff === 1 || isUrgSub) ? 'row-pastel-red' : ((diff === 2) ? 'row-pastel-yellow' : ((diff === 3) ? 'row-pastel-green' : 'row-normal'));
                displayRows.push({
                    isHkOverview: false,
                    rowClass: rClass,
                    dateText: formatDateToDDMMYY(ch.examDate),
                    subjectText: ch.subject || '-',
                    rawSubject: ch.subject || '',
                    diffDays: diff,
                    typeText: ch.examType || hkLabel,
                    createdDate: ch.createdDate || '',
                    author: ch.author || 'GVCN',
                    onClickView: `openExamDetailModal('${ch.docId}')`
                });
            });
        });

        validExams
            .filter(item => item.examDate !== 'Theo lịch thi' && !usedChildIds.has(item.docId))
            .forEach(item => {
                let diff = getDayDiffFromToday(item.examDate);
                let isUrgSub = highlightedUrgentExamSubject && normalizeVietnameseText(item.subject) === normalizeVietnameseText(highlightedUrgentExamSubject);
                let rClass = (diff === 1 || isUrgSub) ? 'row-pastel-red' : ((diff === 2) ? 'row-pastel-yellow' : ((diff === 3) ? 'row-pastel-green' : 'row-normal'));
                displayRows.push({
                    isHkOverview: false,
                    rowClass: rClass,
                    dateText: formatDateToDDMMYY(item.examDate),
                    subjectText: item.subject || '-',
                    rawSubject: item.subject || '',
                    diffDays: diff,
                    typeText: item.examType || '-',
                    createdDate: item.createdDate || '',
                    author: item.author || 'GVCN',
                    onClickView: `openExamDetailModal('${item.docId}')`
                });
            });

        // Áp dụng bộ lọc đa chiều (Mục F)
        let filteredRows = displayRows.filter(row => {
            if (examFilterSubject && !row.isHkOverview) {
                if (normalizeVietnameseText(row.rawSubject) !== normalizeVietnameseText(examFilterSubject)) return false;
            }
            if (examFilterUrgency && !row.isHkOverview) {
                if (examFilterUrgency === '1' && row.diffDays !== 1) return false;
                if (examFilterUrgency === '2' && row.diffDays !== 2) return false;
                if (examFilterUrgency === '3' && row.diffDays !== 3) return false;
                if (examFilterUrgency === 'gt3' && row.diffDays <= 3) return false;
            }
            if (examFilterType) {
                if (!String(row.typeText || '').toLowerCase().includes(examFilterType.toLowerCase())) return false;
            }
            return true;
        });

        let examTypesList = ['HK1-KTTX', 'HK1-ở lớp', 'Giữa HK1', 'HK1', 'HK2-KTTX', 'HK2-ở lớp', 'Giữa HK2', 'HK2'];

        b.innerHTML = `
            ${getAdaptiveGreetingBanner(false)}
            ${getCrossNotificationBanners('exam_schedule_view')}
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:6px;">
                <h3 style="color:var(--primary); font-size: 0.95rem;">📅 Lịch Kiểm Tra Lớp ${displayClassName}</h3>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <span class="row-hk-overview" style="display:inline-block; width:12px; height:12px; border-radius:3px; border-width:1px !important;"></span> <span style="font-size:0.7rem; color:var(--text-sub);">Tập trung</span>
                    <span style="display:inline-block; width:12px; height:12px; border-radius:3px; background:#ffe3e3; border:1px solid #ffa8a8;"></span> <span style="font-size:0.7rem; color:var(--text-sub);">Còn 1 ngày / Khẩn</span>
                    <span style="display:inline-block; width:12px; height:12px; border-radius:3px; background:#fff3bf; border:1px solid #ffe066;"></span> <span style="font-size:0.7rem; color:var(--text-sub);">Còn 2 ngày</span>
                    <span style="display:inline-block; width:12px; height:12px; border-radius:3px; background:#d3f9d8; border:1px solid #8ce99a;"></span> <span style="font-size:0.7rem; color:var(--text-sub);">Còn 3 ngày</span>
                </div>
            </div>

            <!-- THANH LỌC ĐA CHIỀU (MỤC F) -->
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; background:var(--bg-item); padding:7px 9px; border-radius:8px; border:1px solid var(--border-card); margin-bottom:6px;">
                <span style="font-size:0.75rem; font-weight:700; color:var(--primary);">Xem lịch KT theo Môn:</span>
                <select onchange="examFilterSubject=this.value; highlightedUrgentExamSubject=''; renderContentB();" style="min-width:110px;">
                    <option value="">-- chọn --</option>
                    ${allSubjects.map(s => `<option value="${s}" ${examFilterSubject === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>

                <span style="font-size:0.75rem; font-weight:700; color:var(--primary);">Hạn KT:</span>
                <select onchange="examFilterUrgency=this.value; renderContentB();" style="min-width:115px;">
                    <option value="">-- chọn --</option>
                    <option value="1" ${examFilterUrgency === '1' ? 'selected' : ''}>Còn 1 ngày</option>
                    <option value="2" ${examFilterUrgency === '2' ? 'selected' : ''}>Còn 2 ngày</option>
                    <option value="3" ${examFilterUrgency === '3' ? 'selected' : ''}>Còn 3 ngày</option>
                    <option value="gt3" ${examFilterUrgency === 'gt3' ? 'selected' : ''}>Trên 3 ngày</option>
                </select>

                <span style="font-size:0.75rem; font-weight:700; color:var(--primary);">Loại bài KT:</span>
                <select onchange="examFilterType=this.value; renderContentB();" style="min-width:115px;">
                    <option value="">-- chọn --</option>
                    ${examTypesList.map(t => `<option value="${t}" ${examFilterType === t ? 'selected' : ''}>${t}</option>`).join('')}
                </select>

                ${(examFilterSubject || examFilterUrgency || examFilterType) ? `<button type="button" class="btn-clear-icon" onclick="examFilterSubject=''; examFilterUrgency=''; examFilterType=''; highlightedUrgentExamSubject=''; renderContentB();" title="Xóa bộ lọc">✖</button>` : ''}
            </div>

            <div class="exam-table-wrap">
                <table class="exam-table">
                    <thead><tr><th style="width:18%;">Ngày</th><th style="width:28%;">Môn</th><th style="width:18%;">Loại KT</th><th style="width:36%;">Nội dung kiểm tra</th></tr></thead>
                    <tbody>
                        ${filteredRows.length === 0 ? '<tr><td colspan="4" style="text-align:center; color:var(--text-sub); padding:20px;">Không có lịch kiểm tra nào phù hợp bộ lọc.</td></tr>' : ''}
                        ${filteredRows.map(row => `
                            <tr class="${row.rowClass}">
                                <td><b>${row.dateText}</b></td>
                                <td><b>${row.subjectText}</b></td>
                                <td>${row.typeText}</td>
                                <td>
                                    <button type="button" class="btn-view-exam-link" onclick="${row.onClickView}">Xem</button>
                                    <div style="font-size:0.68rem; color:#6c757d; margin-top:3px;">📅 ${row.createdDate || '-'} | ✍️ ${formatAuthorDisplay(row.author)}</div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    // --------------------------------------------------------
    // GIAO DIỆN HỌC SINH: THẺ "HỒ SƠ HỌC TẬP" (PHƯƠNG ÁN B: 4 MỤC ĐẦU)
    // --------------------------------------------------------
    else if (currentView === 'hs_study_profile' && currentUser && currentUser.role === 'hs') {
        let prof = studentProfiles.find(p => (p.hsId || '').toUpperCase() === (currentUser.loginId || '').toUpperCase());
        if (!prof) {
            b.innerHTML = `<div style="padding:20px; text-align:center; color:var(--text-sub);">Chưa có dữ liệu hồ sơ học tập cho mã ID <b>${currentUser.loginId}</b>. GVCN sẽ cập nhật sớm!</div>`;
            return;
        }
        b.innerHTML = `
            <div style="background:var(--bg-item); padding:14px; border-radius:10px; border:1.5px solid var(--border-card); display:flex; flex-direction:column; gap:10px;">
                <div style="border-bottom:1.5px solid var(--border-card); padding-bottom:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                    <div>
                        <h3 style="color:var(--primary); font-size:1rem;">📂 Hồ Sơ Học Tập Cá Nhân — Lớp ${displayClassName}</h3>
                        <span style="font-size:0.75rem; color:var(--text-sub);">Trường: <b>${schoolSettings.schoolName}</b> • GVCN: <b>${currentClassMeta.gvcnName}</b></span>
                    </div>
                    <span class="badge-status-active">🎒 Mã ID Học sinh: ${prof.hsId}</span>
                </div>

                <div class="info-form-grid" style="background:var(--bg-sub); padding:10px; border-radius:8px; border:1px solid var(--border-card); font-size:0.82rem;">
                    <div><b>Mã ID Học sinh:</b> <code style="color:var(--primary); font-weight:800;">${prof.hsId}</code></div>
                    <div><b>Mã ID Phụ huynh liên kết:</b> <code>${prof.phId || '-'}</code></div>
                    <div><b>Lớp:</b> ${displayClassName}</div>
                    <div><b>Ngày cập nhật hồ sơ:</b> ${prof.updatedDate || 'Mới cập nhật'}</div>
                </div>

                <div style="display:flex; flex-direction:column; gap:8px; font-size:0.83rem;">
                    <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                        <div style="font-weight:800; color:var(--primary); margin-bottom:3px;">1. Tình hình chuyên cần (Số lần nghỉ phép / vắng: ${prof.leaveCount || 0} lần):</div>
                        <div>${prof.leaveDetails || 'Chuyên cần đầy đủ'}</div>
                    </div>
                    <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                        <div style="font-weight:800; color:var(--primary); margin-bottom:3px;">2. Tình hình học tập và rèn luyện:</div>
                        <div>${prof.studyNote || 'Đang theo dõi bình thường'}</div>
                    </div>
                    <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                        <div style="font-weight:800; color:#047857; margin-bottom:3px;">3. Tuyên dương, khen thưởng:</div>
                        <div>${prof.awardsText || 'Chưa có ghi nhận'}</div>
                    </div>
                    <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                        <div style="font-weight:800; color:#b91c1c; margin-bottom:3px;">4. Nhắc nhở, vi phạm nội quy:</div>
                        <div>${prof.warnsText || 'Không vi phạm'}</div>
                    </div>
                </div>
            </div>
        `;
    }
    // --------------------------------------------------------
    // GIAO DIỆN PHỤ HUYNH: THẺ "HỒ SƠ HỌC SINH" (2 THẺ CON: HỒ SƠ HỌC TẬP & ĐƠN XIN PHÉP)
    // --------------------------------------------------------
    else if (currentView === 'ph_student_profile' && currentUser && currentUser.role === 'ph') {
        let prof = studentProfiles.find(p => (p.phId || '').toUpperCase() === (currentUser.loginId || '').toUpperCase());
        let isStudySub = (phProfileSubTab === 'study');

        b.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                <h3 style="color:var(--primary); font-size:0.98rem;">📂 Hồ Sơ Học Sinh — Lớp ${displayClassName}</h3>
                <div style="display:flex; gap:6px;">
                    <button type="button" class="menu-btn ${isStudySub ? 'active-tab' : ''}" style="padding:5px 14px; font-size:0.78rem;" onclick="phProfileSubTab='study'; renderContentB();">📊 Hồ sơ học tập</button>
                    <button type="button" class="menu-btn ${!isStudySub ? 'active-tab' : ''}" style="padding:5px 14px; font-size:0.78rem;" onclick="phProfileSubTab='leave'; renderContentB();">📝 Đơn xin phép</button>
                </div>
            </div>
        `;

        if (isStudySub) {
            if (!prof) {
                b.innerHTML += `<div style="padding:20px; text-align:center; color:var(--text-sub);">Chưa có dữ liệu hồ sơ học tập cho tài khoản PH <b>${currentUser.loginId}</b>.</div>`;
                return;
            }
            b.innerHTML += `
                <div style="background:var(--bg-item); padding:14px; border-radius:10px; border:1.5px solid var(--border-card); display:flex; flex-direction:column; gap:10px;">
                    <div class="info-form-grid" style="background:var(--bg-sub); padding:10px; border-radius:8px; border:1px solid var(--border-card); font-size:0.82rem;">
                        <div><b>Mã ID Học sinh:</b> <code style="color:var(--primary); font-weight:800;">${prof.hsId}</code></div>
                        <div><b>Mã ID Phụ huynh:</b> <code style="color:var(--primary); font-weight:800;">${prof.phId}</code></div>
                        <div><b>Lớp:</b> ${displayClassName} • <b>GVCN:</b> ${currentClassMeta.gvcnName}</div>
                        <div><b>Ngày cập nhật dữ liệu:</b> ${prof.updatedDate || 'Mới cập nhật'}</div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:8px; font-size:0.83rem;">
                        <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                            <div style="font-weight:800; color:var(--primary); margin-bottom:3px;">1. Tình hình chuyên cần (Số lần nghỉ phép / vắng: ${prof.leaveCount || 0} lần):</div>
                            <div>${prof.leaveDetails || 'Chuyên cần đầy đủ'}</div>
                        </div>
                        <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                            <div style="font-weight:800; color:var(--primary); margin-bottom:3px;">2. Tình hình học tập và rèn luyện:</div>
                            <div>${prof.studyNote || 'Đang theo dõi bình thường'}</div>
                        </div>
                        <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                            <div style="font-weight:800; color:#047857; margin-bottom:3px;">3. Tuyên dương, khen thưởng:</div>
                            <div>${prof.awardsText || 'Chưa có ghi nhận'}</div>
                        </div>
                        <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                            <div style="font-weight:800; color:#b91c1c; margin-bottom:3px;">4. Nhắc nhở, vi phạm nội quy:</div>
                            <div>${prof.warnsText || 'Không vi phạm'}</div>
                        </div>
                        <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                            <div style="font-weight:800; color:var(--primary); margin-bottom:3px;">5. Nội dung GVCN lưu ý quan tâm, hỗ trợ:</div>
                            <div>${prof.supportNote || 'Không có lưu ý đặc biệt'}</div>
                        </div>
                        <div style="border:1px solid var(--border-card); border-radius:8px; padding:9px 11px; background:var(--bg-item);">
                            <div style="font-weight:800; color:var(--primary); margin-bottom:3px;">6. Lịch sử trao đổi giữa GVCN và Phụ huynh:</div>
                            <div>${prof.commsText || 'Chưa có trao đổi'}</div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // Thẻ con 2: Đơn xin phép (giống giao diện offline & tự động cộng dồn chuyên cần vào student_profiles)
            if (!Array.isArray(phLeaveDateRows) || phLeaveDateRows.length === 0) {
                phLeaveDateRows = [{ id: Date.now(), date: '', session: 'Cả ngày' }];
            }
            let validDates = phLeaveDateRows.filter(r => r.date).sort((a, b) => a.date.localeCompare(b.date));
            let fromVN = validDates.length > 0 ? formatIsoToDDMMYYYY(validDates[0].date) : '...';
            let toVN = validDates.length > 0 ? formatIsoToDDMMYYYY(validDates[validDates.length - 1].date) : '...';

            let savedLocalParName = '';
            let savedLocalStuName = '';
            try {
                savedLocalParName = localStorage.getItem(`ph_local_parname_${currentUser.loginId}`) || '';
                savedLocalStuName = localStorage.getItem(`ph_local_stuname_${currentUser.loginId}`) || '';
            } catch (e) {}

            let dynamicLeaveHtml = '';
            if (phLeaveFormType === 'nghihoc') {
                let rowsHtml = phLeaveDateRows.map((row, idx) => `
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; background:var(--bg-sub); padding:6px 8px; border-radius:7px; border:1px solid var(--border-card);">
                        <span style="font-size:0.78rem; font-weight:700; color:var(--primary); min-width:56px;">Ngày ${idx + 1}:</span>
                        <input type="date" value="${row.date || ''}" onchange="phLeaveDateRows[${idx}].date = this.value; renderContentB();" style="width:136px;">
                        <span style="font-size:0.78rem; font-weight:700;">Buổi:</span>
                        <select onchange="phLeaveDateRows[${idx}].session = this.value; renderContentB();" style="width:120px;">
                            <option value="Cả ngày" ${row.session === 'Cả ngày' ? 'selected' : ''}>Cả ngày</option>
                            <option value="Buổi sáng" ${row.session === 'Buổi sáng' ? 'selected' : ''}>Buổi sáng</option>
                            <option value="Buổi chiều" ${row.session === 'Buổi chiều' ? 'selected' : ''}>Buổi chiều</option>
                        </select>
                        <button type="button" class="menu-btn" style="background:#2a9d8f; width:28px; height:28px; padding:0; justify-content:center; font-weight:bold;" onclick="phLeaveDateRows.push({id:Date.now(), date:'', session:'Cả ngày'}); renderContentB();" title="Thêm ngày">+</button>
                        <button type="button" class="btn-clear-icon" onclick="if(phLeaveDateRows.length>1){phLeaveDateRows.splice(${idx},1);}else{phLeaveDateRows[0].date='';} renderContentB();" title="Xóa">✖</button>
                    </div>
                `).join('');

                let detailLines = validDates.length > 0
                    ? validDates.map(d => `<div style="padding-left:10px; font-size:0.8rem;">• Ngày <b>${formatIsoToDDMMYYYY(d.date)}</b>: Nghỉ <b>${d.session}</b></div>`).join('')
                    : `<div style="padding-left:10px; font-size:0.78rem; color:var(--text-sub); font-style:italic;">(Chọn ngày và buổi ở trên để tự động tính khoảng ngày nghỉ)</div>`;

                dynamicLeaveHtml = `
                    <div style="display:flex; flex-direction:column; gap:6px; margin-top:4px;">
                        <label style="font-weight:700; font-size:0.8rem; color:var(--primary);">Chọn ngày và buổi xin nghỉ:</label>
                        ${rowsHtml}
                    </div>
                    <div style="background:var(--bg-sub); border:1.5px dashed var(--accent); border-radius:8px; padding:10px; margin-top:4px;">
                        <div style="font-size:0.84rem; font-weight:700;">📌 Nghỉ học từ ngày <span style="color:var(--primary); text-decoration:underline;">${fromVN}</span> đến ngày <span style="color:var(--primary); text-decoration:underline;">${toVN}</span></div>
                        ${detailLines}
                    </div>
                    <div class="form-group" style="margin-top:4px;">
                        <label>Lý do xin nghỉ học (*):</label>
                        <textarea id="onlineLeaveReasonInput" rows="2" placeholder="Nhập lý do xin phép nghỉ học..."></textarea>
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap; margin-top:4px;">
                        <button type="button" id="btnSubmitOnlineLeave" class="menu-btn" style="background:#2a9d8f; padding:7px 16px;" onclick="submitOnlineParentLeaveForm()">✔️ Gửi & Tải đơn xin phép</button>
                    </div>
                `;
            } else if (phLeaveFormType === 'vaotre') {
                dynamicLeaveHtml = `
                    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; background:var(--bg-sub); padding:10px; border-radius:8px; border:1px solid var(--border-card); margin-top:4px;">
                        <span style="font-size:0.82rem; font-weight:700;">Vào trễ tiết thứ:</span>
                        <select id="onlineLatePeriod" style="width:72px;">
                            <option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option>
                        </select>
                        <span style="font-size:0.82rem; font-weight:700;">Buổi:</span>
                        <select id="onlineLateSession" style="width:110px;">
                            <option value="Sáng">Sáng</option><option value="Chiều">Chiều</option>
                        </select>
                        <span style="font-size:0.82rem; font-weight:700;">Ngày vào trễ:</span>
                        <input type="date" id="onlineLateDate" value="${getTodayIsoString()}" style="width:136px;">
                    </div>
                    <div class="form-group" style="margin-top:4px;">
                        <label>Lý do xin vào trễ (*):</label>
                        <textarea id="onlineLeaveReasonInput" rows="2" placeholder="Nhập lý do xin phép vào trễ..."></textarea>
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap; margin-top:4px;">
                        <button type="button" id="btnSubmitOnlineLeave" class="menu-btn" style="background:#2a9d8f; padding:7px 16px;" onclick="submitOnlineParentLeaveForm()">✔️ Gửi & Tải đơn xin phép</button>
                    </div>
                `;
            }

            b.innerHTML += `
                <div style="background:var(--bg-item); padding:14px; border-radius:10px; border:1.5px solid var(--border-card); display:flex; flex-direction:column; gap:8px;">
                    <div style="font-size:0.76rem; color:#2b8a3e; font-weight:700;">✔️ Khi bấm Gửi đơn, hệ thống tự động cập nhật số lượt nghỉ & chi tiết ngày nghỉ vào Hồ sơ chuyên cần của con em bạn để GVCN tải về tổng hợp.</div>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        <div class="form-group" style="flex:1; min-width:180px;">
                            <label>Họ và tên Phụ huynh (*):</label>
                            <input type="text" id="onlineLeaveParentName" value="${savedLocalParName}" placeholder="Nhập họ và tên phụ huynh...">
                        </div>
                        <div class="form-group" style="flex:1; min-width:180px;">
                            <label>Họ và tên Học sinh (*):</label>
                            <input type="text" id="onlineLeaveStudentName" value="${savedLocalStuName}" placeholder="Nhập họ và tên học sinh...">
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Chọn hình thức xin phép (*):</label>
                        <select onchange="phLeaveFormType=this.value; renderContentB();" style="max-width:280px; font-weight:700; color:var(--primary);">
                            <option value="" ${phLeaveFormType === '' ? 'selected' : ''}>-- Chọn hình thức xin phép --</option>
                            <option value="nghihoc" ${phLeaveFormType === 'nghihoc' ? 'selected' : ''}>1. Nghỉ học</option>
                            <option value="vaotre" ${phLeaveFormType === 'vaotre' ? 'selected' : ''}>2. Vào trễ</option>
                        </select>
                    </div>
                    ${dynamicLeaveHtml}
                </div>
            `;
        }
    }
    // --------------------------------------------------------
    // GIAO DIỆN GVCN: THẺ "QUẢN LÝ VÀ LIÊN LẠC PH-HS" (MỤC J)
    // --------------------------------------------------------
    else if (currentView === 'gvcn_ph_hs_contact' && currentUser && currentUser.role === 'admin') {
        let isAccMode = (gvcnContactSubMode === 'accounts');
        b.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h3 style="color:var(--primary); font-size:0.98rem;">📞 Quản Lý Và Liên Lạc PH-HS Lớp ${displayClassName}</h3>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <input type="file" id="inpGvcnUploadAccountsExcel" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleGvcnUploadPhHsAccountsExcel(this)">
                    <button type="button" id="btnGvcnUploadPhHsAcc" class="menu-btn ${isAccMode ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="gvcnContactSubMode='accounts'; renderContentB(); document.getElementById('inpGvcnUploadAccountsExcel').click();">📤 Tải lên tài khoản PH-HS</button>
                    <button type="button" class="menu-btn ${!isAccMode ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="gvcnContactSubMode='status'; renderContentB();">📋 Cập nhật tình hình HS</button>
                </div>
            </div>
        `;

        if (!isAccMode) {
            b.innerHTML += `
                <div style="background:var(--bg-sub); border:1.5px dashed var(--accent); border-radius:9px; padding:10px; margin-bottom:8px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                    <div style="font-size:0.78rem; color:var(--text-main);">
                        <b>Đồng bộ 2 chiều với phần mềm Offline:</b> Tải lên file <code>PhieuLienLac_Online_Lop_${displayClassName}.xlsx</code> để PH/HS xem hồ sơ học tập, hoặc tải về file đã cộng dồn lượt nghỉ phép từ PH.
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <input type="file" id="inpGvcnUploadStudyProfileExcel" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleGvcnUploadStudyProfileExcel(this)">
                        <button type="button" id="btnGvcnUploadStudyProf" class="menu-btn" style="background:#2a9d8f; padding:6px 12px; font-size:0.76rem;" onclick="document.getElementById('inpGvcnUploadStudyProfileExcel').click()">📤 Tải lên hồ sơ học tập của HS</button>
                        <button type="button" class="menu-btn" style="background:#d97706; padding:6px 12px; font-size:0.76rem;" onclick="downloadGvcnAttendanceUpdatedExcel()">📥 Tải về chuyên cần của HS</button>
                    </div>
                </div>
            `;
        }

        b.innerHTML += `
            <div style="font-size:0.78rem; color:var(--text-sub); margin-bottom:4px;">Tổng số hồ sơ tài khoản PH-HS đang lưu trên hệ thống: <b>${studentProfiles.length}</b> học sinh</div>
            <div class="bgh-table-wrap" style="flex:1;">
                <table class="bgh-table">
                    <thead>
                        <tr>
                            <th style="width:7%;">STT</th>
                            <th style="width:16%;">ID của HS</th>
                            <th style="width:14%;">Pass HS</th>
                            <th style="width:16%;">ID của PH</th>
                            <th style="width:14%;">Pass PH</th>
                            <th style="width:13%;">Số lần nghỉ</th>
                            <th style="width:20%;">Cập nhật hồ sơ</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${studentProfiles.length === 0 ? '<tr><td colspan="7" style="padding:20px; color:var(--text-sub);">Chưa có dữ liệu tài khoản PH-HS. GVCN hãy bấm nút <b>"📤 Tải lên tài khoản PH-HS"</b> và chọn file Excel xuất từ ứng dụng Quản lý Offline!</td></tr>' : ''}
                        ${studentProfiles.map((p, idx) => `
                            <tr>
                                <td>${p.stt || (idx + 1)}</td>
                                <td><b style="color:var(--primary);">${p.hsId || '-'}</b></td>
                                <td><code>${p.hsPass || '-'}</code></td>
                                <td><b style="color:var(--primary);">${p.phId || '-'}</b></td>
                                <td><code>${p.phPass || '-'}</code></td>
                                <td><span class="stat-ratio-badge">${p.leaveCount || 0} lần</span></td>
                                <td style="font-size:0.74rem;">${p.updatedDate || 'Đã cấp TK'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    // --------------------------------------------------------
    // GIAO DIỆN GVCN: THẺ "THỐNG KÊ" LƯỢT XEM CỦA HS & PH
    // --------------------------------------------------------
    else if (currentView === 'gvcn_view_stats' && currentUser && currentUser.role === 'admin') {
        let totalStudents = studentProfiles.length;
        let rows = [];

        if (gvcnStatsCategory === 'noti') {
            rows = [...notifications]
                .sort((a, b) => (b.id || 0) - (a.id || 0))
                .map(n => ({
                    docId: n.docId,
                    date: n.date || '-',
                    title: `Thông báo số ${n.id}: ${n.title}`,
                    hsViewed: Array.isArray(n.viewedHsIds) ? n.viewedHsIds : [],
                    phViewed: Array.isArray(n.viewedPhIds) ? n.viewedPhIds : []
                }));
        } else if (gvcnStatsCategory === 'hw') {
            rows = [...dailyHomeworkItems]
                .sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0))
                .map(d => ({
                    docId: d.docId,
                    date: d.createdDateStr || formatIsoToDDMMYYYY(d.dueDate),
                    title: `Báo bài ngày ${formatIsoToDDMMYYYY(d.dueDate)}${d.subject ? ' - Môn ' + d.subject : ''}`,
                    hsViewed: Array.isArray(d.viewedHsIds) ? d.viewedHsIds : [],
                    phViewed: Array.isArray(d.viewedPhIds) ? d.viewedPhIds : []
                }));
        } else if (gvcnStatsCategory === 'exam') {
            rows = [...examSchedules]
                .sort((a, b) => String(a.examDate || '').localeCompare(String(b.examDate || '')))
                .map(e => ({
                    docId: e.docId,
                    date: e.createdDate || '-',
                    title: `[${e.examDate === 'Theo lịch thi' ? 'Tập trung' : formatDateToDDMMYY(e.examDate)}] ${e.subject || e.examType} (${e.examType})`,
                    hsViewed: Array.isArray(e.viewedHsIds) ? e.viewedHsIds : [],
                    phViewed: Array.isArray(e.viewedPhIds) ? e.viewedPhIds : []
                }));
        } else if (gvcnStatsCategory === 'tkb') {
            if (scheduleUrl) {
                rows = [{
                    docId: 'schedule',
                    date: scheduleMeta.updatedDate || 'Hiện hành',
                    title: `Thời khóa biểu lớp ${displayClassName}`,
                    hsViewed: Array.isArray(scheduleMeta.viewedHsIds) ? scheduleMeta.viewedHsIds : [],
                    phViewed: Array.isArray(scheduleMeta.viewedPhIds) ? scheduleMeta.viewedPhIds : []
                }];
            }
        }

        window.__currentStatsRowsCache = rows;

        b.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h3 style="color:var(--primary); font-size:0.98rem;">📊 Thống Kê Lượt Xem Của Học Sinh & Phụ Huynh</h3>
                <div style="display:flex; align-items:center; gap:8px;">
                    <label style="font-weight:800; font-size:0.82rem; color:var(--primary);">Thống kê số lượt xem:</label>
                    <select onchange="gvcnStatsCategory=this.value; renderContentB();" style="min-width:165px; font-weight:700;">
                        <option value="noti" ${gvcnStatsCategory === 'noti' ? 'selected' : ''}>Thông báo</option>
                        <option value="hw" ${gvcnStatsCategory === 'hw' ? 'selected' : ''}>Báo bài</option>
                        <option value="exam" ${gvcnStatsCategory === 'exam' ? 'selected' : ''}>Lịch KT</option>
                        <option value="tkb" ${gvcnStatsCategory === 'tkb' ? 'selected' : ''}>Thời khóa biểu</option>
                    </select>
                </div>
            </div>

            ${totalStudents === 0 ? `<div class="drive-hint-banner" style="margin-bottom:6px;">⚠️ Lớp chưa nạp danh sách tài khoản PH-HS nên mẫu số đang là 0. Hãy tải file Excel tài khoản ở mục <b>Quản lý và liên lạc PH-HS</b> để tính đúng sĩ số.</div>` : ''}

            <div class="bgh-table-wrap" style="flex:1;">
                <table class="bgh-table">
                    <thead>
                        <tr>
                            <th style="width:17%;">Ngày đăng</th>
                            <th style="width:37%;">Tiêu đề</th>
                            <th style="width:13%;">Số lượt HS</th>
                            <th style="width:13%;">Số lượt PH</th>
                            <th style="width:20%;">Xuất file ID chưa xem</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.length === 0 ? '<tr><td colspan="5" style="padding:22px; color:var(--text-sub);">Chưa có dữ liệu trong danh mục thống kê này.</td></tr>' : ''}
                        ${rows.map((r, idx) => `
                            <tr>
                                <td>${r.date}</td>
                                <td style="text-align:left; font-weight:700;">${r.title}</td>
                                <td><span class="stat-ratio-badge">${r.hsViewed.length}/${totalStudents}</span></td>
                                <td><span class="stat-ratio-badge">${r.phViewed.length}/${totalStudents}</span></td>
                                <td>
                                    <button type="button" class="menu-btn" style="background:#2a9d8f; padding:4px 10px; font-size:0.74rem; margin:0 auto;" onclick="exportUnviewedIdsExcel(${idx})">📥 Xuất Excel</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    else if (currentView === 'admin_exam_schedule') {
        b.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
                <h3 style="color:var(--primary); font-size: 0.95rem; white-space:nowrap;">📝 Lịch Kiểm Tra</h3>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button class="menu-btn" style="${adminExamSubTab === 'add' ? 'background:var(--primary); border:1px solid #ffffff;' : 'background:#2a9d8f;'} padding:6px 12px; font-size:0.78rem;" onclick="setAdminExamTab('add')">➕ Thêm lịch kiểm tra</button>
                    <button class="menu-btn" style="${adminExamSubTab === 'edit' ? 'background:var(--primary); border:1px solid #ffffff;' : 'background:#e76f51;'} padding:6px 12px; font-size:0.78rem;" onclick="setAdminExamTab('edit')">📝 Điều chỉnh lịch kiểm tra</button>
                </div>
            </div>
            <div id="adminExamContentArea" style="width:100%; display:flex; flex-direction:column; gap:8px;"></div>
        `;
        renderAdminExamSubView();
    }
    // 4. BIỂU MẪU & KHẢO SÁT TRỰC TUYẾN (GIAO DIỆN PH/HS)
    else if (currentView === 'forms_user_list') {
        b.innerHTML = `
            ${getAdaptiveGreetingBanner(false)}
            ${getCrossNotificationBanners('forms_user_list')}
            <h3 style="color:var(--primary); font-size: 0.96rem; margin-bottom:6px;">📊 Khảo Sát & Biểu Mẫu Lớp</h3>
        `;
        if (!canViewClassDetailContent()) {
            b.innerHTML += `<div style="margin-bottom:6px;"><span class="guest-lock-pill">🔒 Chế độ Khách chỉ xem tiêu đề. Vui lòng đăng nhập bằng tài khoản HS hoặc PH để xem chi tiết & tham gia khảo sát.</span></div>`;
            (surveys || []).forEach(srv => {
                b.innerHTML += `<div class="card-item"><div class="card-info" style="cursor:pointer; flex:1;" onclick="requireClassLoginPrompt()"><h4>📊 [Khảo sát] ${srv.title}</h4><span>🔒 Nhấn để đăng nhập tham gia</span></div></div>`;
            });
            (formsList || []).forEach(f => {
                b.innerHTML += `<div class="card-item"><div class="card-info" style="cursor:pointer; flex:1;" onclick="requireClassLoginPrompt()"><h4>📄 [Biểu mẫu] ${f.title}</h4><span>✍️ Đăng bởi: ${formatAuthorDisplay(f.author)} • 🔒 Nhấn để đăng nhập tải về</span></div></div>`;
            });
            if ((!surveys || surveys.length === 0) && (!formsList || formsList.length === 0)) {
                b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:20px;">Chưa có khảo sát hoặc biểu mẫu nào.</p>';
            }
            return;
        }

        if (!surveys || surveys.length === 0) {
            b.innerHTML += '<p style="color:var(--text-sub); font-size:0.82rem; margin-bottom:10px;">Hiện chưa có cuộc khảo sát trực tuyến nào.</p>';
        } else {
            let sortedSurveys = [...surveys].sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
            sortedSurveys.forEach(srv => {
                let responses = Array.isArray(srv.responses) ? srv.responses : [];
                let totalVotes = responses.length;
                let options = Array.isArray(srv.options) ? srv.options : [];
                let inputType = srv.allowMultiple ? 'checkbox' : 'radio';

                let optsHtml = options.map((opt, idx) => {
                    let cnt = responses.filter(r => Array.isArray(r.selectedIndices) && r.selectedIndices.includes(idx)).length;
                    let pct = totalVotes > 0 ? Math.round((cnt / totalVotes) * 100) : 0;
                    return `
                        <div style="display:flex; flex-direction:column; gap:3px; padding:6px 8px; background:var(--bg-sub); border-radius:7px; border:1px solid var(--border-card);">
                            <label style="display:flex; justify-content:space-between; align-items:center; gap:8px; cursor:${srv.isClosed ? 'default' : 'pointer'}; font-size:0.82rem; font-weight:700;">
                                <span style="display:flex; align-items:center; gap:6px;">
                                    ${!srv.isClosed ? `<input type="${inputType}" name="srvOpt_${srv.docId}" value="${idx}" style="width:15px; height:15px; cursor:pointer;">` : ''}
                                    <span>${opt}</span>
                                </span>
                                <span style="font-size:0.75rem; color:var(--primary);">${cnt} HS (${pct}%)</span>
                            </label>
                            <div class="survey-bar-track"><div class="survey-bar-fill" style="width:${pct}%;"></div></div>
                        </div>
                    `;
                }).join('');

                let voteBoxHtml = srv.isClosed
                    ? `<div style="font-size:0.76rem; color:#c92a2a; font-weight:700; text-align:center; padding:4px;">🔒 Cuộc khảo sát này đã chốt kết quả (${totalVotes} học sinh đã tham gia).</div>`
                    : `
                        <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-top:4px; padding-top:6px; border-top:1px dashed var(--border-card);">
                            <input type="text" id="srvStudentName_${srv.docId}" placeholder="Nhập họ và tên học sinh..." style="flex:1; min-width:170px;">
                            ${srv.allowNote ? `<input type="text" id="srvStudentNote_${srv.docId}" placeholder="Ghi chú thêm (nếu có)..." style="flex:1; min-width:150px;">` : ''}
                            <button type="button" class="menu-btn" style="background:#2a9d8f; padding:6px 14px; font-size:0.78rem;" onclick="submitUserSurveyVote('${srv.docId}')">✔️ Gửi bình chọn</button>
                        </div>
                    `;

                b.innerHTML += `
                    <div class="survey-card" style="margin-bottom:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
                            <div>
                                <h4 style="color:var(--primary); font-size:0.92rem;">${srv.title}</h4>
                                ${srv.description ? `<p style="font-size:0.78rem; color:var(--text-sub); margin-top:2px;">${srv.description}</p>` : ''}
                            </div>
                            <span class="${srv.isClosed ? 'badge-status-locked' : 'badge-status-active'}">${srv.isClosed ? '🔒 Đã chốt' : '🟢 Đang mở'} • ${totalVotes} phản hồi</span>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:5px;">${optsHtml}</div>
                        ${voteBoxHtml}
                    </div>
                `;
            });
        }

        b.innerHTML += `<h3 style="color:var(--primary); font-size: 0.95rem; margin:8px 0 6px 0;">📂 Danh Sách Biểu Mẫu Tải Về</h3>`;
        if (!formsList || formsList.length === 0) b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:10px;">Chưa có biểu mẫu nào.</p>';
        else {
            formsList.forEach(f => {
                let isWeb = f.url.includes('.html') || (f.url.includes('http') && !f.url.includes('drive.google.com/file') && !f.url.includes('uc?export=download'));
                let btn = isWeb ? `<a href="${f.url}" target="_blank" class="menu-btn" style="background:#2a9d8f; padding:5px 12px; font-size:0.78rem; text-decoration:none;">👁️ Duyệt biểu mẫu</a>` : `<a href="${parseGoogleDrivePdfDownload(f.url) || f.url}" target="_blank" class="menu-btn" style="padding:5px 12px; font-size:0.78rem; text-decoration:none;">📥 Tải biểu mẫu</a>`;
                b.innerHTML += `<div class="card-item"><div class="card-info" style="flex:1;"><h4>📄 ${f.title}</h4><span>✍️ Đăng bởi: ${formatAuthorDisplay(f.author)}</span></div><div>${btn}</div></div>`;
            });
        }
    }
    // 5. QUẢN LÝ BIỂU MẪU & KHẢO SÁT (GIAO DIỆN GVCN - 2 TAB)
    else if (currentView === 'admin_forms') {
        let isSurveyTab = (adminFormSurveyTab === 'survey');
        b.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h3 style="color:var(--primary); font-size: 0.96rem;">📊 Quản Lý Biểu Mẫu & Khảo Sát</h3>
                <div style="display:flex; gap:6px;">
                    <button type="button" class="menu-btn ${isSurveyTab ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="adminFormSurveyTab='survey'; renderContentB();">📊 Khảo sát nhanh (${surveys.length})</button>
                    <button type="button" class="menu-btn ${!isSurveyTab ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="adminFormSurveyTab='forms'; renderContentB();">📄 Biểu mẫu đính kèm (${formsList.length})</button>
                </div>
            </div>
        `;

        if (isSurveyTab) {
            let sortedSurveys = [...surveys].sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
            b.innerHTML += `
                <div style="background:var(--bg-item); padding:12px; border-radius:8px; border:1px solid var(--border-card); margin-bottom:10px;">
                    <h4 style="color:var(--primary); font-size:0.86rem; margin-bottom:6px;">➕ Tạo cuộc khảo sát / đăng ký mới</h4>
                    <div class="form-group"><label>Câu hỏi / Tiêu đề khảo sát:</label><input type="text" id="surveyTitleInput" placeholder="VD: Khảo sát tình hình trang bị SGK năm học 2026-2027"></div>
                    <div class="form-group"><label>Mô tả ngắn (không bắt buộc):</label><input type="text" id="surveyDescInput" placeholder="Hướng dẫn phụ huynh lựa chọn..."></div>
                    <div class="form-group">
                        <label>Các phương án lựa chọn:</label>
                        <div id="surveyOptionsContainer" style="display:flex; flex-direction:column; gap:5px;">
                            <div class="survey-opt-row" style="display:flex; gap:6px; align-items:center;">
                                <input type="text" class="survey-opt-input" placeholder="Phương án 1 (VD: Có đủ)..." style="flex:1;">
                                <button type="button" class="btn-clear-icon" onclick="removeSurveyOptionInput(this)">✖</button>
                            </div>
                            <div class="survey-opt-row" style="display:flex; gap:6px; align-items:center;">
                                <input type="text" class="survey-opt-input" placeholder="Phương án 2 (VD: Chưa có đủ)..." style="flex:1;">
                                <button type="button" class="btn-clear-icon" onclick="removeSurveyOptionInput(this)">✖</button>
                            </div>
                        </div>
                        <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 10px; font-size:0.74rem; margin-top:4px; align-self:flex-start;" onclick="addSurveyOptionInput()">➕ Thêm phương án</button>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center; margin:6px 0;">
                        <label class="remember-row"><input type="checkbox" id="surveyAllowMulti"> <span>Cho phép chọn nhiều phương án</span></label>
                        <label class="remember-row"><input type="checkbox" id="surveyAllowNote" checked> <span>Kèm ô nhập ghi chú ngắn cho PH/HS</span></label>
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:6px;">
                        <button type="button" id="btnCreateSurvey" class="menu-btn" style="background:#2a9d8f; padding:6px 16px;" onclick="createNewSurvey()">🚀 Phát hành khảo sát</button>
                    </div>
                </div>

                <h4 style="color:var(--primary); font-size:0.88rem; margin-bottom:6px;">📋 Danh sách khảo sát & Thống kê kết quả:</h4>
                ${sortedSurveys.length === 0 ? '<p style="color:var(--text-sub); font-size:0.8rem;">Chưa có cuộc khảo sát nào.</p>' : ''}
                ${sortedSurveys.map(srv => {
                    let responses = Array.isArray(srv.responses) ? srv.responses : [];
                    let totalVotes = responses.length;
                    let options = Array.isArray(srv.options) ? srv.options : [];
                    let barsHtml = options.map((opt, idx) => {
                        let cnt = responses.filter(r => Array.isArray(r.selectedIndices) && r.selectedIndices.includes(idx)).length;
                        let pct = totalVotes > 0 ? Math.round((cnt / totalVotes) * 100) : 0;
                        return `
                            <div style="display:flex; flex-direction:column; gap:2px;">
                                <div style="display:flex; justify-content:space-between; font-size:0.78rem; font-weight:700;">
                                    <span>${opt}</span>
                                    <span style="color:var(--primary);">${cnt} HS (${pct}%)</span>
                                </div>
                                <div class="survey-bar-track"><div class="survey-bar-fill" style="width:${pct}%;"></div></div>
                            </div>
                        `;
                    }).join('');

                    return `
                        <div class="survey-card" style="margin-bottom:8px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                                <h4 style="color:var(--primary); font-size:0.9rem;">${srv.title}</h4>
                                <span class="${srv.isClosed ? 'badge-status-locked' : 'badge-status-active'}">${srv.isClosed ? '🔒 Đã chốt' : '🟢 Đang mở'} • ${totalVotes} phản hồi</span>
                            </div>
                            <div style="display:flex; flex-direction:column; gap:5px;">${barsHtml}</div>
                            <div style="display:flex; flex-wrap:wrap; gap:6px; justify-content:flex-end; margin-top:4px; padding-top:6px; border-top:1px solid var(--border-card);">
                                <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 9px; font-size:0.73rem;" onclick="openSurveyResponsesModal('${srv.docId}', 'ALL')">👁️ Chi tiết người chọn (${totalVotes})</button>
                                <button type="button" class="menu-btn" style="background:#2a9d8f; padding:4px 9px; font-size:0.73rem;" onclick="exportSurveyExcel('${srv.docId}')">📊 Xuất Excel (.xlsx)</button>
                                <button type="button" class="menu-btn" style="background:#f59e0b; padding:4px 9px; font-size:0.73rem;" onclick="toggleSurveyClosedState('${srv.docId}', ${!srv.isClosed})">${srv.isClosed ? '🔓 Mở lại' : '🔒 Chốt'}</button>
                                <button type="button" class="menu-btn btn-del" style="padding:4px 9px; font-size:0.73rem;" onclick="deleteSurveyItem('${srv.docId}')">🗑️ Xóa</button>
                            </div>
                        </div>
                    `;
                }).join('')}
            `;
        } else {
            b.innerHTML += `
                <div style="background:white; padding:14px; border-radius:8px; border:1px solid var(--border-card); margin-bottom:12px;">
                    <div class="form-group"><label>Tên biểu mẫu:</label><input type="text" id="formTitleInput" placeholder="Nhập tên biểu mẫu..."></div>
                    <div class="form-group"><label>Dán link Drive / URL của biểu mẫu:</label><input type="text" id="formUrlInput" placeholder="Dán link biểu mẫu..." onchange="notifyGoogleDriveSharePermission(this.value)"></div>
                    <div style="display:flex; justify-content:center; gap:8px; margin-top:8px;">
                        <button class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="switchView('home')">Hủy</button>
                        <button class="menu-btn" id="btnSubmitForm" style="width:140px; justify-content:center; background:#2a9d8f;" onclick="submitNewForm()">🚀 Đăng Biểu Mẫu</button>
                    </div>
                </div>
                <h4 style="color:var(--primary); font-size:0.88rem; margin-bottom:6px;">Danh sách biểu mẫu hiện có:</h4>
                <div id="adminFormsListContainer" style="display:flex; flex-direction:column; gap:6px;"></div>
            `;
            renderAdminFormsList();
        }
    }
    else if (currentView === 'schedule_view') {
        b.innerHTML = `${getAdaptiveGreetingBanner(false)}<h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">📅 Thời khóa biểu lớp ${displayClassName}</h3>`;
        if (!canViewClassDetailContent()) {
            b.innerHTML += `
                <div class="card-item" style="flex-direction:column; align-items:flex-start; gap:8px; margin-top:6px;">
                    <h4>📅 Thời khóa biểu chính thức lớp ${displayClassName} ${scheduleUrl ? '(Đã cập nhật)' : '(Chưa cập nhật)'}</h4>
                    <span class="guest-lock-pill">🔒 Nội dung chi tiết bị ẩn — Vui lòng đăng nhập tài khoản Học sinh hoặc Phụ huynh để xem và tải TKB.</span>
                    <button type="button" class="menu-btn" style="background:var(--grad-primary);" onclick="switchView('login')">🔑 Đăng nhập ngay</button>
                </div>
            `;
            return;
        }
        if (scheduleUrl && typeof recordStudentParentView === 'function') {
            recordStudentParentView('tkb', 'schedule');
        }
        let popAlerts = getCrossNotificationBanners('popup');
        if (popAlerts) setTimeout(() => openSmartAlertModal(popAlerts), 250);
        if (!scheduleUrl) b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:20px;">Chưa cập nhật Thời khóa biểu.</p>';
        else {
            let pS = parseGoogleDriveLink(scheduleUrl);
            b.innerHTML += `
                <div style="display:flex; flex-direction:column; background:white; padding:10px; border-radius:8px; width:100%;">
                    <div style="display:flex; flex-direction:column; align-items:flex-start; margin-bottom:8px; gap:4px;">
                        <span style="font-size:0.82rem; color:#e63946; font-weight:700;">👉 Bạn click vào ảnh TKB để phóng to cho dễ xem hơn nhé!</span>
                        <a href="${pS}" download="ThoiKhoaBieu_${displayClassName}.png" class="btn-download" target="_blank">📥 Tải thời khóa biểu</a>
                    </div>
                    <div style="width:100%; text-align:center;">
                        <img src="${pS}" decoding="async" alt="Thời khóa biểu" style="width:100%; max-width:100%; height:auto; max-height:72vh; object-fit:contain; border-radius:6px; cursor:pointer; display:block; margin:0 auto;" onclick="openZoomModal('${pS}')" title="Click để phóng to TKB">
                    </div>
                </div>`;
        }
    }
    else if (currentView === 'admin_schedule') {
        b.innerHTML = `
            <h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">📅 Đăng / Cập nhật Thời khóa biểu</h3>
            <div style="display:flex; flex:1; gap:12px; overflow:hidden; min-height:0;">
                <div style="flex:1; width:50%; border-radius:8px; border:1px solid var(--border-card); background:#f8f9fa; display:flex; flex-direction:column; overflow:hidden;">
                    <div style="background:#e9ecef; padding:5px 8px; font-size:0.75rem; font-weight:bold; color:var(--primary);">🖼️ Preview TKB (Click để phóng to)</div>
                    <div id="schedulePreviewArea" style="width:100%; min-height:160px; display:flex; align-items:center; justify-content:center; padding:8px;">${scheduleUrl ? `<img src="${parseGoogleDriveLink(scheduleUrl)}" decoding="async" style="width:100%; max-width:100%; height:auto; max-height:320px; object-fit:contain; border-radius:6px; cursor:pointer; display:block; margin:0 auto;" onclick="openZoomModal('${parseGoogleDriveLink(scheduleUrl)}')">` : '<span style="color:var(--text-sub); font-size:0.8rem;">Chưa có ảnh TKB.</span>'}</div>
                </div>
                <div style="flex:1; width:50%; display:flex; flex-direction:column; justify-content:center; background:white; padding:12px; border-radius:8px; border:1px solid var(--border-card);">
                    <div class="form-group"><label>Dán link ảnh TKB (Drive/URL):</label><input type="text" id="scheduleLinkInput" value="${scheduleUrl.startsWith('http') ? scheduleUrl : ''}" oninput="previewScheduleLink()" onchange="notifyGoogleDriveSharePermission(this.value)"></div>
                    <div class="form-group" style="margin-top:6px;"><label>Hoặc tải ảnh từ máy (tự động nén rõ nét):</label><input type="file" id="scheduleFileInput" accept="image/*" onchange="previewScheduleFileWithCheck(this)"></div>
                    <div style="display:flex; justify-content:center; gap:8px; margin-top:14px;">
                        <button class="menu-btn btn-del" style="flex:1; justify-content:center;" onclick="switchView(currentUser.role === 'admin' ? 'admin_manage_noti' : 'sub_manage_noti')">Hủy</button>
                        <button class="menu-btn" id="btnSubmitTKB" style="flex:1; justify-content:center; background:#2a9d8f;" onclick="saveSchedule()">Đăng</button>
                        <button class="menu-btn btn-del" style="flex:1; justify-content:center;" onclick="deleteSchedule()">Xóa</button>
                    </div>
                </div>
            </div>
        `;
    }
    // 6. CHI TIẾT THÔNG BÁO (VÁ LỖI HIỂN THỊ & TẢI FILE PDF TỪ MÁY TÍNH)
    else if (currentView === 'full_detail') {
        let item = notifications.find(n => n.id === window.currentDetailId);
        if (!item) { switchView('noti_list'); return; }
        let urls = Array.isArray(item.mediaUrl) ? item.mediaUrl : (typeof item.mediaUrl === 'string' && item.mediaUrl ? item.mediaUrl.split('\n').filter(u => u.trim()) : []);
        let imageUrls = [];
        let extraPdfUrls = [];
        urls.forEach(u => {
            let trimmed = u.trim();
            if (trimmed.startsWith('data:application/pdf') || trimmed.toLowerCase().endsWith('.pdf')) {
                extraPdfUrls.push(trimmed);
            } else {
                imageUrls.push(trimmed);
            }
        });
        if (item.pdfUrl) extraPdfUrls.unshift(item.pdfUrl);

        let pagesHtml = imageUrls.length > 0 ? `<div class="doc-page-container">` + imageUrls.map((u, idx) => {
            let pU = parseGoogleDriveLink(u);
            return `<div class="doc-page-item"><img src="${pU}" decoding="async" class="doc-page-img" onclick="openZoomModal('${pU}')"><div class="doc-page-footer"><span style="font-size:0.75rem; font-weight:bold; color:var(--primary);">Trang ${idx + 1} / ${imageUrls.length}</span><a href="${pU}" download="anh_${item.id}_${idx + 1}.png" class="btn-download" target="_blank">📥 Download</a></div></div>`;
        }).join('') + `</div>` : '';

        let pdfHtml = extraPdfUrls.map((pLink, pIdx) => {
            let embedUrl = parseGoogleDrivePdfEmbed(pLink);
            let dlUrl = parseGoogleDrivePdfDownload(pLink);
            return `<div class="pdf-viewer-container"><div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-weight:bold; font-size:0.85rem; color:var(--primary);">📄 Tài liệu PDF đính kèm ${extraPdfUrls.length > 1 ? (pIdx + 1) : ''}:</span><a href="${dlUrl}" download="ThongBao_${item.id}.pdf" target="_blank" class="btn-download">📥 Tải về PDF</a></div><iframe src="${embedUrl}" class="pdf-iframe" allow="autoplay"></iframe></div>`;
        }).join('');

        b.innerHTML = `${getAdaptiveGreetingBanner(false)}${getCrossNotificationBanners('full_detail')}<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;"><button class="menu-btn" style="padding:5px 10px; font-size:0.8rem;" onclick="switchView('noti_list')">⬅️ Quay lại</button><span style="font-size:0.75rem; color:var(--text-sub);">📅 ${item.date}</span></div><div style="background:white; padding:14px; border-radius:8px;"><h3 style="color:var(--primary); margin-bottom:4px; font-size:1.05rem;">Thông báo số ${item.id}: ${item.title} <span class="badge-cat">${item.category || 'Chung'}</span></h3><p style="font-size:0.78rem; color:var(--accent); margin-bottom:10px;">Đăng bởi: <b>${formatAuthorDisplay(item.author)}</b></p><hr style="border:0; border-top:1px solid var(--border-card); margin-bottom:10px;">${item.content && item.content !== "<br>" ? `<div style="font-size:0.92rem; line-height:1.6; margin-bottom:8px;">${item.content}</div>` : ''}${pagesHtml}${pdfHtml}</div>`;
    }
    else if (currentView === 'album_list') {
        b.innerHTML = `${getAdaptiveGreetingBanner(false)}<h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">🖼️ Góc kỷ niệm</h3>`;
        if (!canViewClassDetailContent()) {
            b.innerHTML += `<div style="margin-bottom:6px;"><span class="guest-lock-pill">🔒 Chế độ Khách chỉ xem tiêu đề Album. Đăng nhập để xem hình ảnh chi tiết.</span></div>`;
            if (albums.length === 0) b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:20px;">Chưa có ảnh kỷ niệm nào.</p>';
            else {
                albums.forEach((alb, idx) => {
                    b.innerHTML += `<div class="card-item"><div class="card-info" style="cursor:pointer; flex:1;" onclick="requireClassLoginPrompt()"><h4>🖼️ [Album ${idx + 1}] ${alb.title}</h4><span>✍️ Đăng bởi: ${formatAuthorDisplay(alb.author)} • 🔒 Nhấn để đăng nhập xem ảnh</span></div></div>`;
                });
            }
            return;
        }
        let popAlerts = getCrossNotificationBanners('popup');
        if (popAlerts) setTimeout(() => openSmartAlertModal(popAlerts), 250);
        if (albums.length === 0) b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:20px;">Chưa có ảnh kỷ niệm nào.</p>';
        else {
            if (albumIndex >= albums.length) albumIndex = 0; if (albumIndex < 0) albumIndex = albums.length - 1;
            let alb = albums[albumIndex], pA = parseGoogleDriveLink(alb.mediaUrl);
            let mediaRender = (alb.type === 'video' || (alb.mediaUrl && alb.mediaUrl.endsWith('.mp4'))) ? `<video controls style="width:100%; max-height:480px; border-radius:6px;"><source src="${pA}" type="video/mp4"></video>` : `<img src="${pA}" decoding="async" style="width:100%; max-height:480px; object-fit:contain; border-radius:6px; cursor:pointer;" onclick="openZoomModal('${pA}')">`;
            b.innerHTML += `<div style="background:white; padding:12px; border-radius:8px; text-align:center; display:block; width:100%;"><h4 style="color:var(--primary); margin-bottom:4px;">${alb.title}</h4><p style="font-size:0.75rem; color:var(--text-sub); margin-bottom:8px;">Đăng bởi: ${formatAuthorDisplay(alb.author)} (${albumIndex + 1} / ${albums.length})</p><div style="width:100%; display:block; text-align:center;">${mediaRender}</div></div><div class="pagination-bar" style="margin-top:8px;"><button class="menu-btn" style="padding:6px 14px; font-size:0.82rem;" onclick="changeAlbum(-1)" ${albumIndex === 0 ? 'disabled style="opacity:0.5;"' : ''}>⬅️ Ảnh trước</button><button class="menu-btn" style="padding:6px 14px; font-size:0.82rem;" onclick="changeAlbum(1)" ${albumIndex === albums.length - 1 ? 'disabled style="opacity:0.5;"' : ''}>Ảnh sau ➡️</button></div>`;
        }
    }
    else if (currentView === 'login') {
        b.innerHTML = `
            <div style="max-width:300px; margin: 20px auto; width:100%; display:flex; flex-direction:column; gap:8px;">
                <h3 style="color:var(--primary); text-align:center; font-size: 1rem;">🔑 Đăng Nhập Lớp ${displayClassName}</h3>
                <div class="form-group">
                    <label>Tên tài khoản (GVCN nhập <b>gvcn</b>, HS/PH nhập mã ID):</label>
                    <input type="text" id="loginUser" placeholder="VD: gvcn, 11A3HS2356, 11A3PH8419...">
                </div>
                <div class="form-group">
                    <label>Mật khẩu:</label>
                    <div class="password-wrapper">
                        <input type="password" id="loginPass" placeholder="Nhập mật khẩu..." onkeydown="if(event.key==='Enter') handleLogin()">
                        <button type="button" class="toggle-password" onclick="togglePasswordVisibility()">👁️</button>
                    </div>
                </div>
                <label class="remember-row">
                    <input type="checkbox" id="loginRememberMe">
                    <span>Ghi nhớ đăng nhập (Không tích nếu dùng máy mượn)</span>
                </label>
                <button type="button" id="btnConfirmLogin" class="menu-btn" style="justify-content:center; margin-top:4px; background: var(--grad-primary);" onclick="handleLogin()">Xác Nhận</button>
            </div>
        `;
    }
    // 7. ĐĂNG / SỬA THÔNG BÁO MỚI (CÓ CHỦ ĐỀ, GHIM & HỖ TRỢ FILE PDF/ẢNH TỪ MÁY)
    else if (currentView === 'admin_post' || currentView === 'sub_post') {
        let isEditing = editingNotiId !== null, editTitle = tempPostTitle, editContent = tempPostContent, editPdf = tempPostPdf, editCat = tempPostCategory, editPinned = false;
        if (isEditing && !tempPostTitle && !tempPostContent) {
            let item = notifications.find(n => n.id === editingNotiId);
            if (item) {
                editTitle = item.title; editContent = item.content; editPdf = item.pdfUrl || ""; editCat = item.category || "Chung"; editPinned = Boolean(item.isPinned);
                currentMultiLinks = Array.isArray(item.mediaUrl) ? [...item.mediaUrl] : (item.mediaUrl ? item.mediaUrl.split('\n').filter(l => l.trim()) : []);
            }
        }
        let cats = ['Chung', 'Họp phụ huynh', 'Học tập - Thi cử', 'Thu chi - Đồng phục', 'Hoạt động phong trào'];
        b.innerHTML = `
            <h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">${isEditing ? '✏️ Chỉnh Sửa Thông Báo' : '✍️ Đăng Thông Báo Mới'}</h3>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <div class="form-group" style="flex:2; min-width:200px;"><label>Tiêu đề:</label><input type="text" id="postTitle" value="${editTitle}" placeholder="Tiêu đề..."></div>
                <div class="form-group" style="flex:1; min-width:150px;">
                    <label>Chủ đề:</label>
                    <select id="postCategorySelect">
                        ${cats.map(c => `<option value="${c}" ${editCat === c ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                </div>
            </div>
            <label class="remember-row" style="margin-bottom:4px;"><input type="checkbox" id="postPinCheckbox" ${editPinned ? 'checked' : ''}> <span>📌 Ghim thông báo này lên đầu danh sách</span></label>
            <div class="form-group"><label>Nội dung:</label><div class="editor-toolbar"><button type="button" onclick="toggleFormat(this, 'bold')"><b>B</b></button><button type="button" onclick="toggleFormat(this, 'italic')"><i>I</i></button><button type="button" onclick="toggleFormat(this, 'underline')"><u>U</u></button><button type="button" onclick="toggleAlign(this, 'justifyLeft')">Canh trái</button><button type="button" onclick="toggleAlign(this, 'justifyCenter')">Canh giữa</button><button type="button" onclick="toggleAlign(this, 'justifyRight')">Canh phải</button><button type="button" onclick="toggleAlign(this, 'justifyFull')">Canh đều</button><label class="color-picker-label">🎨 Màu: <input type="color" onchange="changeTextColor(this.value)" value="#1d3557"></label></div><div id="postContent" class="rich-editor" contenteditable="true">${editContent}</div></div>
            <div class="form-group" style="display:flex; flex-direction:row; align-items:center; flex-wrap:wrap; gap:6px;">
                <div style="flex:1; min-width:180px; display:flex; flex-direction:column; gap:3px;">
                    <label>Tải ảnh hoặc file PDF từ máy (PDF ≤ 750KB):</label>
                    <input type="file" id="postMediaFile" accept="image/*,application/pdf" multiple onchange="checkDirectFileSizeLimit(this)">
                </div>
                <button type="button" class="menu-btn" style="background:#2a9d8f; align-self:flex-end; padding:6px 10px; font-size:0.75rem; white-space:nowrap;" onclick="switchView('admin_multi_noti')">🖼️ Dán nhiều link Drive</button>
            </div>
            <div class="form-group"><label>Hoặc đường dẫn Google Drive file PDF:</label><input type="text" id="postPdfInput" value="${editPdf}" placeholder="Link Drive PDF..." onchange="notifyGoogleDriveSharePermission(this.value)"></div>
            <div style="display:flex; justify-content:center; gap:12px; margin-top:6px;"><button class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="switchView('home')">Hủy</button><button class="menu-btn" style="width:140px; justify-content:center; background:#2a9d8f;" onclick="submitNotification()">${isEditing ? 'Lưu Thay Đổi' : 'Đăng Ngay'}</button></div>
        `;
    }
    else if (currentView === 'admin_multi_noti') {
        b.innerHTML = `<h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">Đăng link ảnh (Thông báo)</h3><div style="display:flex; flex:1; gap:12px; overflow:hidden;"><div style="flex:1.2; display:flex; flex-direction:column; background:white; padding:12px; border-radius:8px; border:1px solid var(--border-card);"><div id="multiNotiLinksContainer" style="display:flex; flex-direction:column; gap:6px; max-height:250px; overflow-y:auto; flex:1;"></div><div style="display:flex; justify-content:center; gap:8px; margin-top:6px;"><button class="menu-btn btn-del" onclick="switchView(currentUser.role === 'admin' ? 'admin_post' : 'sub_post')">Quay lại</button><button class="menu-btn" style="background:#2a9d8f;" onclick="submitMultiNotiImages()">🚀 Xong & Tiếp tục</button></div></div><div style="flex:1; border-radius:8px; border:1px solid var(--border-card); background:#f8f9fa; display:flex; flex-direction:column; overflow:hidden;"><div style="background:#e9ecef; padding:5px 8px; font-size:0.75rem; font-weight:bold;">🖼️ Preview</div><div id="multiNotiPreviewBox" style="flex:1; display:flex; align-items:center; justify-content:center; padding:8px;"><span style="font-size:0.8rem; color:var(--text-sub);">Chưa có ảnh</span></div></div></div>`;
        initMultiNotiRows();
    }
    // 8. ĐĂNG BÁO BÀI (MỤC C: GVCN CÓ 2 THẺ "GVCN ĐĂNG MỚI" & "TỔNG HỢP BÁO BÀI CỦA GVBM"; CÁN BỘ LỚP GỬI GỘP VÀO TỔNG HỢP)
    else if (currentView === 'admin_homework') {
        if (currentUser && currentUser.role === 'admin') {
            let isSummary = (gvcnHwSubMode === 'summary');
            let headerToggleHtml = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <h3 style="color:var(--primary); font-size: 0.96rem;">📖 Quản Lý & Đăng Báo Bài Lớp ${displayClassName}</h3>
                    <div style="display:flex; gap:6px;">
                        <button type="button" class="menu-btn ${isSummary ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="gvcnHwSubMode='summary'; renderContentB();">📋 Tổng hợp báo bài của GVBM</button>
                        <button type="button" class="menu-btn ${!isSummary ? 'active-tab' : ''}" style="padding:5px 12px; font-size:0.76rem;" onclick="gvcnHwSubMode='new'; renderContentB();">✍️ GVCN đăng mới</button>
                    </div>
                </div>
            `;

            if (!isSummary) {
                let defaultSub = currentUser.subject || '';
                let subSet = new Set();
                schoolTeachers.forEach(t => { if (t.subject && t.subject !== 'Bộ môn') subSet.add(capitalizeSubject(t.subject)); });
                if (defaultSub) subSet.add(capitalizeSubject(defaultSub));
                let subOptions = Array.from(subSet).sort((a, b) => a.localeCompare(b, 'vi'));
                b.innerHTML = `
                    ${headerToggleHtml}
                    <div style="background:var(--bg-item); border:1px solid var(--border-card); border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; flex-wrap:wrap; gap:8px;">
                            <div class="form-group" style="flex:1; min-width:160px;">
                                <label>Môn học (tự nhận diện theo phân công hoặc nhập tay):</label>
                                <input type="text" id="gvcnNewHwSubject" value="${defaultSub}" placeholder="VD: Toán, Vật lí, Sinh hoạt lớp..." oninput="this.value = capitalizeSubject(this.value)">
                            </div>
</div>
                            <div class="form-group" style="width:170px;">
                                <label>Ngày hoàn thành:</label>
                                <input type="date" id="gvcnNewHwDueDate" value="${getDefaultNextSchoolDayIso()}">
                            </div>
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                            <label style="font-weight:700; font-size:0.8rem; color:var(--primary);">Nội dung báo bài:</label>
                            <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 10px; font-size:0.75rem;" onclick="openRichUploadHelperModal('gvcnNewHwEditor')">📁 Tải file lên</button>
                        </div>
                        <input type="text" id="gvcnNewHwDriveInput" placeholder="Dán link Google Drive hoặc URL tài liệu (nếu có)..." onchange="notifyGoogleDriveSharePermission(this.value)">
                        <div class="editor-toolbar">
                            <button type="button" onclick="toggleFormat(this, 'bold')"><b>B</b></button>
                            <button type="button" onclick="toggleFormat(this, 'italic')"><i>I</i></button>
                            <button type="button" onclick="toggleFormat(this, 'underline')"><u>U</u></button>
                            <button type="button" onclick="toggleAlign(this, 'justifyLeft')">Canh trái</button>
                            <button type="button" onclick="toggleAlign(this, 'justifyCenter')">Canh giữa</button>
                            <label class="color-picker-label">🎨 Màu: <input type="color" onchange="changeTextColor(this.value)" value="#1d3557"></label>
                        </div>
                        <div id="gvcnNewHwEditor" class="rich-editor" contenteditable="true" style="min-height:105px;"></div>
                        <div style="display:flex; justify-content:center; gap:12px; margin-top:4px;">
                            <button type="button" class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="gvcnHwSubMode='summary'; renderContentB();">Hủy</button>
                            <button type="button" class="menu-btn" style="width:150px; justify-content:center; background:#2a9d8f;" onclick="submitGvcnSubjectHomework()">🚀 Gửi Báo Bài</button>
                        </div>
                    </div>
                `;
            } else {
                // Gom nhóm theo Ngày báo bài dự kiến (expectedPublishDate)
                let groupedMap = {};
                dailyHomeworkItems.forEach(it => {
                    let exp = it.expectedPublishDate || shiftIsoDate(it.dueDate, -1) || 'Chưa rõ';
                    if (!groupedMap[exp]) groupedMap[exp] = [];
                    groupedMap[exp].push(it);
                });
                let sortedExpDates = Object.keys(groupedMap).sort((a, b) => b.localeCompare(a));

                b.innerHTML = `
                    ${headerToggleHtml}
                    <div class="exam-table-wrap" style="flex:1;">
                        <table class="exam-table">
                            <thead>
                                <tr>
                                    <th style="width:22%;">Ngày báo bài dự kiến</th>
                                    <th style="width:24%;">Môn</th>
                                    <th style="width:26%;">Nội dung báo bài</th>
                                    <th style="width:28%;">Người đăng</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${sortedExpDates.length === 0 ? '<tr><td colspan="4" style="padding:20px; color:var(--text-sub);">Chưa có dữ liệu báo bài nào từ GVBM, GVCN hoặc Cán bộ lớp.</td></tr>' : ''}
                                ${sortedExpDates.map(expDate => {
                                    let list = groupedMap[expDate];
                                    let dueIso = shiftIsoDate(expDate, 1);
                                    let subLinesHtml = list.map(x => `<div style="padding:3px 0; border-bottom:1px dashed var(--border-card);">${x.subject ? `<b>${x.subject}</b>` : '<span style="color:var(--text-sub); font-style:italic;">(Trống)</span>'}</div>`).join('');
                                    let senderLinesHtml = list.map(x => `<div style="padding:3px 0; border-bottom:1px dashed var(--border-card);">${x.senderDisplay || x.senderName || 'GVBM'}</div>`).join('');
                                    return `
                                        <tr>
                                            <td>
                                                <b>${formatIsoToDDMMYYYY(expDate)}</b>
                                                <div style="font-size:0.68rem; color:var(--text-sub);">(Chuẩn bị cho ${formatIsoToDDMMYYYY(dueIso)})</div>
                                            </td>
                                            <td style="padding:4px;">${subLinesHtml}</td>
                                            <td>
                                                <button type="button" class="btn-view-exam-link" onclick="openGvcnSummaryDayPopup('${expDate}')">Xem (${list.length} mục)</button>
                                            </td>
                                            <td style="padding:4px;">${senderLinesHtml}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            }
        } else {
            // Giao diện Cán bộ lớp (nhấn Đăng -> tự gộp vào Tổng hợp báo bài của GVBM)
            b.innerHTML = `
                <h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">📖 Đăng Báo Bài (Gửi Vào Bảng Tổng Hợp Lớp)</h3>
                <div class="form-group"><label>Tiêu đề:</label><input type="text" id="hwTitle" value="${getCalculatedHomeworkTitle()}" readonly style="font-weight:bold; color:var(--primary);"></div>
                <div class="form-group"><label>Nội dung:</label><div class="editor-toolbar"><button type="button" onclick="toggleFormat(this, 'bold')"><b>B</b></button><button type="button" onclick="toggleFormat(this, 'italic')"><i>I</i></button><button type="button" onclick="toggleFormat(this, 'underline')"><u>U</u></button><button type="button" onclick="toggleAlign(this, 'justifyLeft')">Canh trái</button><button type="button" onclick="toggleAlign(this, 'justifyCenter')">Canh giữa</button><button type="button" onclick="toggleAlign(this, 'justifyRight')">Canh phải</button><button type="button" onclick="toggleAlign(this, 'justifyFull')">Canh đều</button><label class="color-picker-label">🎨 Màu: <input type="color" onchange="changeTextColor(this.value)" value="#1d3557"></label></div><div id="hwContent" class="rich-editor" contenteditable="true">${tempHwContent}</div></div>
                <div class="form-group">
                    <label>Tải ảnh hoặc PDF từ máy (PDF ≤ 750KB):</label>
                    <input type="file" id="hwMediaFile" accept="image/*,application/pdf" multiple onchange="checkDirectFileSizeLimit(this)">
                </div>
                <div class="form-group"><label>Link Drive file PDF:</label><input type="text" id="hwPdfInput" value="${tempHwPdf}" placeholder="Link Drive PDF..." onchange="notifyGoogleDriveSharePermission(this.value)"></div>
                <div style="display:flex; justify-content:center; gap:12px; margin-top:6px;"><button class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="switchView('home')">Hủy</button><button class="menu-btn" style="width:140px; justify-content:center; background:#2a9d8f;" onclick="submitHomework(event)">Đăng</button></div>
            `;
        }
    }
    // 9. ĐĂNG ẢNH KỶ NIỆM (HỖ TRỢ CHỌN NHIỀU ẢNH TRỰC TIẾP TỪ ĐIỆN THOẠI/MÁY + LINK DRIVE)
    else if (currentView === 'admin_album' || currentView === 'sub_album') {
        let isAlbEditing = editingAlbumId !== null, albTitleVal = tempAlbumTitle; 
        if (isAlbEditing && !tempAlbumTitle) {
            let albItem = albums.find(a => a.docId === editingAlbumId || a.id === editingAlbumId);
            if (albItem) { albTitleVal = albItem.title.replace(/\s\(\d+\/\d+\)$/, ''); currentAlbumLinks = [albItem.mediaUrl]; }
        }
        b.innerHTML = `
            <h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">📷 ${isAlbEditing ? 'Chỉnh Sửa Album' : 'Đăng Ảnh Kỷ Niệm'}</h3>
            <div class="form-group"><label>Tên Album:</label><input type="text" id="albumBatchTitle" value="${albTitleVal}" placeholder="Tên album (VD: Hoạt động 20/11)..."></div>
            ${!isAlbEditing ? `
                <div class="form-group">
                    <label>📱 Chọn nhiều ảnh trực tiếp từ điện thoại / máy tính (tự động nén rõ nét):</label>
                    <input type="file" id="albumLocalFilesInput" accept="image/*" multiple onchange="previewAlbumLocalFiles(this)">
                </div>
            ` : ''}
            <div style="display:flex; flex:1; gap:12px; overflow:hidden;"><div style="flex:1.2; display:flex; flex-direction:column; background:white; padding:10px; border-radius:8px; border:1px solid var(--border-card);"><label style="font-weight:600; font-size:0.75rem;">Hoặc dán link ảnh (Drive/URL):</label><div id="multiAlbumLinksContainer" style="display:flex; flex-direction:column; gap:6px; flex:1; max-height:210px; overflow-y:auto;"></div></div><div style="flex:1; border-radius:8px; border:1px solid var(--border-card); background:#f8f9fa; display:flex; flex-direction:column; overflow:hidden;"><div style="background:#e9ecef; padding:5px 8px; font-size:0.75rem; font-weight:bold;">🖼️ Preview</div><div id="multiAlbumPreviewBox" style="flex:1; display:flex; align-items:center; justify-content:center; padding:8px;"><span style="font-size:0.8rem; color:var(--text-sub);">Chưa có ảnh</span></div></div></div>
            <div style="display:flex; justify-content:center; gap:12px; margin-top:8px;"><button class="menu-btn btn-del" style="flex:1; max-width:180px; justify-content:center;" onclick="switchView(currentUser.role === 'admin' ? 'admin_manage_album' : 'home')">Hủy</button><button class="menu-btn btn-del" style="flex:1; max-width:180px; justify-content:center;" onclick="clearAlbumInputs()">🗑️ Xóa Tất Cả</button><button class="menu-btn" style="flex:1; max-width:180px; justify-content:center; background:#2a9d8f;" onclick="submitDynamicBatchAlbum()">${isAlbEditing ? '💾 Lưu' : '🚀 Đăng'}</button></div>
        `;
        initMultiAlbumRows();
    }
    else if (currentView === 'admin_banner') {
        b.innerHTML = `
            <h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:6px;">✨ Đăng Ảnh Banner</h3>
            <div class="form-group"><label>Tải ảnh từ điện thoại / máy tính (tự động nén rõ nét):</label><input type="file" id="bannerFileInput" accept="image/*" onchange="previewBannerFileWithCheck(this)"></div>
            <div style="display:flex; flex:1; gap:12px; overflow:hidden;"><div style="flex:1.2; display:flex; flex-direction:column; background:white; padding:10px; border-radius:8px; border:1px solid var(--border-card);"><label style="font-weight:600; font-size:0.75rem;">Link ảnh banner (Drive/URL):</label><div id="multiBannerLinksContainer" style="display:flex; flex-direction:column; gap:6px; flex:1; max-height:230px; overflow-y:auto;"></div></div><div style="flex:1; border-radius:8px; border:1px solid var(--border-card); background:#f8f9fa; display:flex; flex-direction:column; overflow:hidden;"><div style="background:#e9ecef; padding:5px 8px; font-size:0.75rem; font-weight:bold;">🖼️ Preview</div><div id="multiBannerPreviewBox" style="flex:1; display:flex; align-items:center; justify-content:center; padding:8px;"><span style="font-size:0.8rem; color:var(--text-sub);">Chưa có ảnh</span></div></div></div>
            <div style="display:flex; justify-content:center; gap:12px; margin-top:8px;"><button class="menu-btn btn-del" style="flex:1; max-width:180px; justify-content:center;" onclick="switchView('home')">Hủy</button><button class="menu-btn btn-del" style="flex:1; max-width:180px; justify-content:center;" onclick="clearBanners()">🗑️ Xóa Tất Cả</button><button class="menu-btn" style="flex:1; max-width:180px; justify-content:center; background:#2a9d8f;" onclick="saveDynamicBanners()">🚀 Lưu Danh Sách</button></div>
        `;
        currentBannerLinks = banners.length > 0 ? [...banners] : [];
        initMultiBannerRows();
    }
    else if (currentView === 'admin_manage_album') {
        b.innerHTML = `<h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:8px;">📁 Danh Sách Album Kỷ Niệm</h3>`;
        if (albums.length === 0) b.innerHTML += '<p style="color:var(--text-sub); text-align:center; margin-top:20px;">Chưa có album nào.</p>';
        else {
            albums.forEach((alb, idx) => {
                b.innerHTML += `<div class="card-item"><div class="card-info" style="flex:1;"><h4>[Album ${idx + 1}] ${alb.title}</h4><span>✍️ Đăng bởi: ${formatAuthorDisplay(alb.author)}</span></div><div style="display:flex; align-items:center; gap:5px;"><button class="menu-btn btn-edit" onclick="startEditAlbum('${alb.docId}')">Sửa</button><button class="menu-btn btn-del" onclick="deleteAlbumItem('${alb.docId}')">Xóa</button></div></div>`;
            });
        }
    }
    else if (currentView === 'admin_create_acc') {
        b.innerHTML = `
            <div style="max-width:380px; margin: 10px auto; width:100%; display:flex; flex-direction:column; gap:8px;">
                <h3 style="color:var(--primary); text-align:center; font-size: 1rem;">➕ Tạo tài khoản cán bộ lớp</h3>
                <div class="form-group"><label>Họ tên đầy đủ:</label><input type="text" id="newStudentName" placeholder="Nhập họ tên..."></div>
                <div class="form-group"><label>Tên tài khoản (viết liền không dấu, VD: loptruong):</label><input type="text" id="newAccName" placeholder="Tên đăng nhập..."></div>
                <div style="display:flex; justify-content:center; gap:12px; margin-top:4px;"><button class="menu-btn btn-del" style="width:140px; justify-content:center;" onclick="switchView('admin_manage_noti')">Hủy</button><button class="menu-btn" style="width:140px; justify-content:center; background:#2a9d8f;" onclick="saveOrUpdateAccount()">Tạo mới</button></div>
                <div style="margin-top:6px;"><label style="font-weight:600; font-size:0.75rem; color:var(--primary);">Thông tin vừa tạo:</label><div style="display:flex; align-items:center; gap:6px; margin-top:2px;"><input type="text" id="resAccountInfo" readonly value="${lastCreatedAccountInfo}" style="flex:1; font-weight:bold; color:#e63946; padding:6px 8px; border-radius:6px; font-size:0.82rem;"><button class="menu-btn" style="padding:6px 10px; background:#2a9d8f; font-size:0.78rem;" onclick="copyAccountInfo()">📋 Copy</button></div></div>
            </div>
        `;
    }
    else if (currentView === 'admin_del_acc') {
        b.innerHTML = `<h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:8px;">🗑️ Danh Sách Tài Khoản Cán Bộ Lớp</h3>`;
        let filtered = subAccounts.filter(acc => acc.name.toLowerCase() !== 'admin' && acc.name.toLowerCase() !== 'gvcn');
        if (filtered.length === 0) b.innerHTML += '<p style="color:var(--text-sub);">Chưa có tài khoản cán bộ lớp nào.</p>';
        else {
            filtered.forEach((acc, idx) => {
                b.innerHTML += `<div class="card-item"><div class="card-info" style="flex:1;"><h4>STT ${idx + 1}: ${acc.studentName || 'Chưa cập nhật'}</h4><span>👤 <b>TK:</b> ${acc.name} | 🔑 <b>Pass:</b> ${acc.pass}</span></div><button class="menu-btn btn-del" onclick="deleteAccountByName('${acc.name}', '${acc.docId}')">Xóa</button></div>`;
            });
        }
    }
    // 10. QUẢN LÝ TẬP TRUNG 4 TAB CHO GVCN (THÔNG BÁO + GHIM | BÁO BÀI | LỊCH KT | TKB)
    else if (currentView === 'admin_manage_noti' || currentView === 'sub_manage_noti') {
        let isAdmin = (currentUser.role === 'admin' || currentUser.name.includes('GVCN') || currentUser.name.includes('Admin'));

        if (isAdmin) {
            b.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
                    <h3 style="color:var(--primary); font-size: 0.96rem;">📜 Quản Lý Nội Dung Đã Đăng</h3>
                    <div style="display:flex; gap:5px; flex-wrap:wrap;">
                        <button type="button" class="menu-btn ${adminManageHubTab === 'noti' ? 'active-tab' : ''}" style="padding:4px 10px; font-size:0.74rem;" onclick="adminManageHubTab='noti'; renderContentB();">📢 Thông báo (${notifications.length})</button>
                        <button type="button" class="menu-btn ${adminManageHubTab === 'hw' ? 'active-tab' : ''}" style="padding:4px 10px; font-size:0.74rem;" onclick="adminManageHubTab='hw'; renderContentB();">📚 Báo bài (${dailyHomeworkItems.length})</button>
                        <button type="button" class="menu-btn ${adminManageHubTab === 'exam' ? 'active-tab' : ''}" style="padding:4px 10px; font-size:0.74rem;" onclick="adminManageHubTab='exam'; renderContentB();">📝 Lịch KT (${examSchedules.length})</button>
                        <button type="button" class="menu-btn ${adminManageHubTab === 'tkb' ? 'active-tab' : ''}" style="padding:4px 10px; font-size:0.74rem;" onclick="adminManageHubTab='tkb'; renderContentB();">📅 TKB</button>
                    </div>
                </div>
            `;

            if (adminManageHubTab === 'noti') {
                let notiList = [...notifications].sort((a, b) => {
                    if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
                    return (b.id || 0) - (a.id || 0);
                });
                if (notiList.length === 0) b.innerHTML += '<p style="color:var(--text-sub);">Chưa có thông báo nào.</p>';
                else {
                    notiList.forEach(item => {
                        let pinBadge = item.isPinned ? `<span class="badge-pin">📌 ĐÃ GHIM</span>` : '';
                        b.innerHTML += `
                            <div class="card-item ${item.isPinned ? 'pinned-item' : ''}">
                                <div class="card-info" style="flex:1;">
                                    <h4>${pinBadge}[📢 Thông báo ${item.id}] ${item.title} <span class="badge-cat">${item.category || 'Chung'}</span></h4>
                                    <span>📅 ${item.date} | ✍️ ${formatAuthorDisplay(item.author)}</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                                    <button type="button" class="menu-btn btn-pin ${item.isPinned ? 'is-pinned' : ''}" onclick="togglePinNotification('${item.docId}', ${!item.isPinned})">${item.isPinned ? 'Bỏ ghim' : '📌 Ghim'}</button>
                                    <button type="button" class="menu-btn btn-edit" onclick="startEdit(${item.id})">Sửa</button>
                                    <button type="button" class="menu-btn btn-del" onclick="deleteNotification('${item.docId}', ${item.id})">Xóa</button>
                                </div>
                            </div>
                        `;
                    });
                }
            } else if (adminManageHubTab === 'hw') {
                let sortedDaily = [...dailyHomeworkItems].sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || ''));
                if (sortedDaily.length === 0) b.innerHTML += '<p style="color:var(--text-sub);">Chưa có mục báo bài nào trong bảng tổng hợp.</p>';
                else {
                    sortedDaily.forEach(it => {
                        b.innerHTML += `
                            <div class="card-item">
                                <div class="card-info" style="flex:1;">
                                    <h4>[Ngày học ${formatIsoToDDMMYYYY(it.dueDate)}] ${it.subject || '(Ghi chú chung)'}</h4>
                                    <span>✍️ ${it.senderDisplay || it.senderName} • 🕒 ${it.createdDateStr || ''}</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:5px;">
                                    <button type="button" class="menu-btn" style="background:#457b9d; padding:4px 8px; font-size:0.74rem;" onclick="openSingleStudentHomeworkPopup('${it.docId}')">Xem</button>
                                    <button type="button" class="menu-btn btn-del" onclick="deleteDailyHomeworkItem('${it.docId}')">Xóa</button>
                                </div>
                            </div>
                        `;
                    });
                }
            } else if (adminManageHubTab === 'exam') {
                let editableExams = [...examSchedules].sort((a, b) => String(a.examDate || '').localeCompare(String(b.examDate || '')));
                if (editableExams.length === 0) b.innerHTML += '<p style="color:var(--text-sub);">Chưa có lịch kiểm tra nào.</p>';
                else {
                    editableExams.forEach(item => {
                        let dateLabel = (item.examDate === 'Theo lịch thi') ? 'Theo lịch thi' : formatDateToDDMMYY(item.examDate);
                        b.innerHTML += `
                            <div class="card-item">
                                <div class="card-info" style="flex:1;">
                                    <h4>[${dateLabel}] ${item.subject || item.examType} - ${item.examType}</h4>
                                    <span>📅 Ngày đăng: ${item.createdDate || '-'} | ✍️ ${formatAuthorDisplay(item.author)}</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:5px;">
                                    <button type="button" class="menu-btn btn-edit" onclick="openEditExamModal('${item.docId}')">Sửa</button>
                                    <button type="button" class="menu-btn btn-del" onclick="deleteExistingExam('${item.docId}')">Xóa</button>
                                </div>
                            </div>
                        `;
                    });
                }
            } else if (adminManageHubTab === 'tkb') {
                b.innerHTML += `
                    <div style="background:var(--bg-item); border:1px solid var(--border-card); border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                            <span style="font-weight:700; color:var(--primary);">Trạng thái TKB hiện tại: ${scheduleUrl ? '✅ Đã đăng TKB' : '⚠️ Chưa có TKB'}</span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="menu-btn" style="background:#2a9d8f;" onclick="switchView('admin_schedule')">✏️ Cập nhật / Đăng TKB mới</button>
                                ${scheduleUrl ? `<button type="button" class="menu-btn btn-del" onclick="deleteSchedule()">🗑️ Xóa TKB</button>` : ''}
                            </div>
                        </div>
                        ${scheduleUrl ? `<div style="text-align:center;"><img src="${parseGoogleDriveLink(scheduleUrl)}" style="max-width:100%; max-height:360px; object-fit:contain; border-radius:6px; cursor:pointer;" onclick="openZoomModal('${parseGoogleDriveLink(scheduleUrl)}')"></div>` : ''}
                    </div>
                `;
            }
        } else {
            let notiList = notifications.filter(n => n.author === currentUser.name).sort((a,b) => b.id - a.id);
            let cbDailyList = dailyHomeworkItems.filter(d => d.senderDisplay === (currentUser.accName || currentUser.name));
            b.innerHTML = `<h3 style="color:var(--primary); font-size: 0.95rem; margin-bottom:8px;">📜 Thông Báo & Báo Bài Đã Đăng</h3>`;
            if (notiList.length === 0 && cbDailyList.length === 0) b.innerHTML += '<p style="color:var(--text-sub);">Không có bài đăng nào.</p>';
            notiList.forEach(item => {
                let canEdit = !item.timestamp || (Date.now() - item.timestamp < 30 * 60 * 1000);
                b.innerHTML += `<div class="card-item"><div class="card-info" style="flex:1;"><h4>[📢 Thông báo ${item.id}] ${item.title}</h4><span>📅 ${item.date}</span></div><div style="display:flex; align-items:center; gap:5px;">${canEdit ? `<button class="menu-btn btn-edit" onclick="startEdit(${item.id})">Sửa</button>` : ''}<button class="menu-btn btn-del" onclick="deleteNotification('${item.docId}', ${item.id})">Xóa</button></div></div>`;
            });
            cbDailyList.forEach(it => {
                b.innerHTML += `<div class="card-item"><div class="card-info" style="flex:1;"><h4>[📚 Báo bài ngày ${formatIsoToDDMMYYYY(it.dueDate)}]</h4><span>🕒 ${it.createdDateStr || ''}</span></div><button class="menu-btn btn-del" onclick="deleteDailyHomeworkItem('${it.docId}')">Xóa</button></div>`;
            });
        }
    }
    else if (currentView === 'trash_noti') {
        b.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><h3 style="color:var(--primary); font-size: 1rem;">📁 Thùng Rác</h3><button class="menu-btn btn-del" style="padding:4px 8px; font-size:0.75rem;" onclick="deleteSelectedTrash()">Xóa vĩnh viễn đã chọn</button></div>`;
        if (trashBin.length === 0) b.innerHTML += '<p style="color:var(--text-sub);">Thùng rác trống.</p>';
        else {
            trashBin.forEach((item, idx) => {
                let isHw = (item.isHomework === true || (item.title && item.title.startsWith("BÁO BÀI")));
                b.innerHTML += `<div class="card-item" style="border-left-color:#e63946;"><div style="display:flex; align-items:center; gap:8px; flex:1;"><input type="checkbox" class="trash-check" data-docid="${item.docId}"><div class="card-info" style="cursor:pointer; flex:1;" onclick="showTrashDetail(${idx})"><h4>${isHw ? `[📚 Báo bài] ${item.title}` : `[📢 Thông báo ${item.id}] ${item.title}`}</h4><span>🗑️ Xóa bởi: ${item.deletedBy} lúc ${item.deletedAt}</span></div></div><button class="menu-btn btn-restore" onclick="restoreNotification('${item.docId}')">Khôi phục</button></div>`;
            });
        }
    }
    // Thanh nhắc chế độ GVCN xem với vai trò PH-HS (luôn hiển thị ở đầu khung B)
    if (currentUser && currentUser.role === 'admin' && gvcnPreviewAsPhHs) {
        let bannerDiv = document.createElement('div');
        bannerDiv.style.cssText = "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:#ccfbf1; border:1.5px solid #2dd4bf; color:#115e59; padding:7px 11px; border-radius:8px; margin-bottom:6px; font-size:0.78rem; font-weight:700; flex-shrink:0;";
        bannerDiv.innerHTML = `
            <span>👁️ Bạn đang xem giao diện của Phụ huynh & Học sinh lớp <b>${displayClassName}</b> (Thông báo, Báo bài, TKB, Lịch KT, Album)</span>
            <button type="button" class="menu-btn btn-del" style="padding:4px 10px; font-size:0.74rem;" onclick="toggleGvcnPreviewAsPhHs()">🔙 Quay lại GVCN</button>
        `;
        b.insertBefore(bannerDiv, b.firstChild);
    }
}
