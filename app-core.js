// ==========================================
// XÁC THỰC BẢN QUYỀN NỘI BỘ HỆ THỐNG
// Author: Nguyen Trung Hieu (MrHieu298 / MrZ298)
// Contact: lythayhieu@gmail.com
// ==========================================
const __SYSTEM_COPYRIGHT_META__ = Object.freeze({
    owner: "Nguyen Trung Hieu",
    handle: "MrZ298",
    contact: "lythayhieu@gmail.com",
    school: "thcs-rang-dong",
    year: 2026
});
(function verifySystemCopyrightIntegrity() {
    if (__SYSTEM_COPYRIGHT_META__.contact !== "lythayhieu@gmail.com") {
        throw new Error("Copyright metadata mismatch");
    }
    window.__PORTAL_OWNER__ = __SYSTEM_COPYRIGHT_META__.owner;
    window.__PORTAL_CONTACT__ = __SYSTEM_COPYRIGHT_META__.contact;
})();

// ==========================================
// CẤU HÌNH TRUNG TÂM TOÀN TRƯỜNG (KHUÔN MẪU NHÂN BẢN V6)
// Khi triển khai cho trường mới, CHỈ CẦN SỬA KHỐI SCHOOL_CONFIG NÀY!
// ==========================================
const SCHOOL_CONFIG = {
    schoolCode: "thcs-rang-dong",
    defaultSchoolName: "THCS RẠNG ĐÔNG - TP. HỒ CHÍ MINH",
    defaultSchoolYear: "Niên khóa 2026 – 2027",
    authDomainSuffix: "rangdong.edu.vn",
    bghEmail: "bgh@rangdong.edu.vn",
    admin298Email: "admin298@rangdong.edu.vn",
    firebaseConfig: {
        apiKey: "AIzaSyCpVd_q4b5lHMIVF2uQM63V3Prk6-2oxK0",
        authDomain: "webloprangdong.firebaseapp.com",
        projectId: "webloprangdong",
        storageBucket: "webloprangdong.firebasestorage.app",
        messagingSenderId: "126424286189",
        appId: "1:126424286189:web:4e219ac690007295afdde4",
        measurementId: "G-8HCFH1C35B"
    }
};

// ==========================================
// BẢO VỆ GIAO DIỆN & KHỞI TẠO FIREBASE + AUTH
// ==========================================
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
    if (e.keyCode === 123 || e.key === 'F12') e.preventDefault();
    if (e.ctrlKey && e.shiftKey && ['I','i','J','j','C','c'].includes(e.key)) e.preventDefault();
    if (e.ctrlKey && ['u','U','s','S'].includes(e.key)) e.preventDefault();
});

firebase.initializeApp(SCHOOL_CONFIG.firebaseConfig);
firebase.firestore().settings({ cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED });
const db = firebase.firestore();
const auth = firebase.auth();
try {
    auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
} catch (e) {}

// Kết nối phụ khởi tạo tức thì (chế độ NONE) để BGH tạo tài khoản GVCN/GVBM & GVCN tạo tài khoản Cán bộ lớp không làm văng phiên hiện tại
async function getSecondaryAuth() {
    let secApp = (firebase.apps || []).find(a => a.name === "SecondaryProvisioningApp");
    if (!secApp) {
        secApp = firebase.initializeApp(SCHOOL_CONFIG.firebaseConfig, "SecondaryProvisioningApp");
    }
    let secAuth = secApp.auth();
    try {
        await secAuth.setPersistence(firebase.auth.Auth.Persistence.NONE);
    } catch (e) {}
    return secAuth;
}

// ==========================================
// XÁC ĐỊNH CHẾ ĐỘ TOÀN TRƯỜNG HAY TỪNG LỚP (?lop=...)
// ==========================================
function normalizeClassId(raw) {
    if (!raw) return "";
    return String(raw).trim()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/Đ/g, "D")
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .toUpperCase();
}

function normalizeVietnameseText(str) {
    if (!str) return "";
    return String(str).toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").trim();
}

const _urlParams = new URLSearchParams(window.location.search);
const CURRENT_CLASS_ID = normalizeClassId(_urlParams.get('lop') || window.__INITIAL_CLASS_ID__ || "");
const IS_SCHOOL_HUB = !CURRENT_CLASS_ID;
const STORAGE_PREFIX = `school_${SCHOOL_CONFIG.schoolCode}_`;

function getClassDocRef(classId = CURRENT_CLASS_ID) {
    if (!classId) throw new Error("Thiếu mã lớp (classId)!");
    return db.collection("classes").doc(classId);
}
function getClassColRef(subCollectionName, classId = CURRENT_CLASS_ID) {
    return getClassDocRef(classId).collection(subCollectionName);
}

// ==========================================
// BIẾN TRẠNG THÁI TOÀN CỤC (V6)
// ==========================================
let schoolSettings = {
    schoolName: SCHOOL_CONFIG.defaultSchoolName,
    schoolYear: SCHOOL_CONFIG.defaultSchoolYear
};
let schoolClasses = [];
let schoolTeachers = []; // Danh sách GVBM toàn trường (collection "teachers")
let currentClassMeta = {
    classId: CURRENT_CLASS_ID,
    className: CURRENT_CLASS_ID,
    gvcnName: "Đang cập nhật...",
    authEmail: CURRENT_CLASS_ID ? `gvcn.${CURRENT_CLASS_ID.toLowerCase()}@${SCHOOL_CONFIG.authDomainSuffix}` : "",
    isLocked: false
};

let notifications = [], homeworks = [], dailyHomeworkItems = [], surveys = [], albums = [], banners = [], formsList = [], subAccounts = [], trashBin = [], scheduleUrl = "";
let scheduleMeta = { scheduleUrl: "", updatedDate: "", updatedTimestamp: 0, viewedHsIds: [], viewedPhIds: [] };
let bghNotices = []; // Thông báo từ BGH gửi GVCN / GVBM
let studentProfiles = []; // Hồ sơ học tập & tài khoản HS/PH ẩn danh của lớp (classes/{id}/student_profiles)
let examSchedules = [], tempExamList = [], adminExamSubTab = '', editingExamDocId = null, tempExamFileUrl = '', isEditingModalActive = false, isEditingTempModalActive = false;
let tempHkSubjectList = [], editingHkSubIndex = null, editingTempExamIndex = null;
let currentUser = null, currentView = 'home', loginTargetMode = 'bgh';
let notiPageOffset = 0, homeworkPageOffset = 0, albumIndex = 0, editingNotiId = null, editingAlbumId = null;
let currentMultiLinks = [], currentHwMultiLinks = [], currentAlbumLinks = [], currentBannerLinks = [];
let tempPostTitle = "", tempPostContent = "", tempPostPdf = "", tempPostCategory = "Chung", tempHwContent = "", tempHwPdf = "", tempAlbumTitle = "";
let menuState = { adminAccSub: false, adminNotiSub: false, adminMediaSub: false, adminFormSurveySub: false };
let isMobileSidebarOpen = false;
let lastCreatedAccountInfo = "Chưa có thông tin tài khoản được tạo...";

// Biến cho BGH Import & Quản lý tài khoản GV
let bghImportPreviewList = [];
let bghTeacherImportPreviewList = [];
let bghAccountManagerTab = 'gvcn'; // 'gvcn' | 'gvbm'

// Biến cho GVBM & Giao diện Gửi báo bài / Thông báo KT đa dòng
let teacherAssignedClassesEditing = false;
let teacherSendHwRules = []; // [{ id, classes: [], dueDate: '' }]
let teacherSendExamRules = []; // [{ id, classes: [], examType: '', round: '', examDate: '' }]
let teacherEditingDispatchDocId = null;
let teacherManageSubTab = 'hw'; // 'hw' | 'exam'
let activeClassPickerRuleIndex = null;
let activeClassPickerMode = 'hw'; // 'hw' | 'exam'
let activeRichUploadTargetId = null;

// Biến cho Xem báo bài theo ngày, Lọc thông báo, Lọc lịch KT & Khảo sát
let selectedViewHomeworkDate = '';
let highlightedUrgentSubject = '';
let highlightedUrgentExamSubject = '';
let selectedNotiCategoryFilter = '';
let examFilterSubject = '';
let examFilterUrgency = '';
let examFilterType = '';
let adminManageHubTab = 'noti'; // 'noti' | 'hw' | 'exam' | 'tkb'
let adminFormSurveyTab = 'survey'; // 'survey' | 'forms'
let gvcnHwSubMode = 'summary'; // 'summary' | 'new'
let activePopupExpectedDate = '';
let activeSurveyResponsesDocId = null;
let surveyResponseOptionFilter = 'ALL';

// Biến cho BGH gửi/quản lý thông báo & GVCN/GVBM xem thông báo BGH
let bghNoticeSubTab = 'send'; // 'send' | 'manage'
let bghNoticeRecipient = 'GVCN'; // 'GVBM' | 'GVCN' | 'ALL'
let bghSelectedGrades = ['ALL']; // ['ALL'] hoặc ['6', '7', ...]
let bghNoticeUploadedFiles = []; // [{ name, dataUrl, mimeType, size }]
let bghEditNoticeUploadedFiles = [];
let bghEditSelectedGrades = ['ALL'];
let bghGradePickerContext = 'create'; // 'create' | 'edit'
let activeBghNoticeDocId = null;

// Biến cho GVCN Quản lý & liên lạc PH-HS + Thống kê lượt xem + Portal HS/PH
let gvcnContactSubMode = 'accounts'; // 'accounts' | 'status'
let gvcnStatsCategory = 'noti'; // 'noti' | 'hw' | 'exam' | 'tkb'
let phProfileSubTab = 'study'; // 'study' | 'leave'
let phLeaveFormType = ''; // '' | 'nghihoc' | 'vaotre'
let phLeaveDateRows = [{ id: Date.now(), date: '', session: 'Cả ngày' }];

// Trạng thái giả lập vai trò tối cao admin298 & Chế độ GVCN xem trước giao diện PH-HS
const ADMIN298_SESSION_KEY = STORAGE_PREFIX + 'admin298_sim_session';
let admin298SimSession = null; // { active: true, role: 'BGH'|'GVBM'|'GVCN'|'HS'|'PH', classId: '', teacherId: '' }
let gvcnPreviewAsPhHs = false;

function loadAdmin298Session() {
    try {
        let raw = sessionStorage.getItem(ADMIN298_SESSION_KEY) || localStorage.getItem(ADMIN298_SESSION_KEY);
        if (raw) {
            let parsed = JSON.parse(raw);
            if (parsed && parsed.active) admin298SimSession = parsed;
        }
    } catch (e) {}
}
function saveAdmin298Session(obj) {
    admin298SimSession = obj;
    try {
        if (obj) {
            let serialized = JSON.stringify(obj);
            sessionStorage.setItem(ADMIN298_SESSION_KEY, serialized);
            localStorage.setItem(ADMIN298_SESSION_KEY, serialized);
        } else {
            sessionStorage.removeItem(ADMIN298_SESSION_KEY);
            localStorage.removeItem(ADMIN298_SESSION_KEY);
        }
    } catch (e) {}
}
loadAdmin298Session();

// ==========================================
// CẬP NHẬT HEADER & TIÊU ĐỀ TRANG ĐỘNG
// ==========================================
function syncHeaderDisplay() {
    let line1 = document.getElementById('headerTitleLine1');
    let line2 = document.getElementById('headerTitleLine2');
    let line3 = document.getElementById('headerTitleLine3');
    let backBtn = document.getElementById('btnBackToSchool');
    let alertTitle = document.getElementById('smartAlertModalTitle');

    if (IS_SCHOOL_HUB) {
        document.title = `${schoolSettings.schoolName} - Cổng Thông Tin Các Lớp`;
        if (line1) line1.innerText = schoolSettings.schoolName.toUpperCase();
        if (line2) line2.innerText = `CỔNG THÔNG TIN CÁC LỚP (${schoolSettings.schoolYear})`;
        if (line3) {
            if (currentUser && currentUser.role === 'gvbm') {
                line3.style.display = 'inline-block';
                line3.innerText = `GVBM: ${currentUser.name} (${currentUser.subject || 'Bộ môn'})`;
            } else {
                line3.style.display = 'none';
            }
        }
        if (backBtn) backBtn.style.display = 'none';
        if (alertTitle) alertTitle.innerText = `🔔 Nhắc Nhở & Cảnh Báo`;
    } else {
        let cName = currentClassMeta.className || CURRENT_CLASS_ID;
        document.title = `Cổng Thông Tin Lớp ${cName} - ${schoolSettings.schoolName}`;
        if (line1) line1.innerText = `CỔNG THÔNG TIN LỚP ${cName.toUpperCase()}`;
        if (line2) line2.innerText = `${schoolSettings.schoolName} • ${schoolSettings.schoolYear}`;
        if (line3) {
            line3.style.display = 'inline-block';
            line3.innerText = `GVCN: ${currentClassMeta.gvcnName || 'Chưa phân công'}`;
        }
        if (backBtn) backBtn.style.display = 'inline-flex';
        if (alertTitle) alertTitle.innerText = `🔔 Nhắc Nhở & Cảnh Báo Lớp ${cName}`;
    }
}

function handleHeaderTitleClick() {
    if (IS_SCHOOL_HUB && currentUser && currentUser.role === 'bgh') {
        switchView('bgh_dashboard');
    } else if (IS_SCHOOL_HUB && currentUser && currentUser.role === 'gvbm') {
        switchView('gvbm_send_hw');
    } else {
        switchView('home');
    }
}

// ==========================================
// QUẢN LÝ BỘ 12 THEME GIAO DIỆN
// ==========================================
const THEME_LABELS = {
    nordic: 'Nordic',
    sky: 'Sky Pop',
    matcha: 'Matcha',
    sage: 'Sage',
    peach: 'Peach',
    sakura: 'Sakura',
    lavender: 'Lavender',
    lemon: 'Lemon',
    warm: 'Warm',
    choco: 'Latte',
    cyber: 'Cyber',
    midnight: 'Midnight'
};
let currentThemeKey = 'nordic';
let isMobileThemeOpen = false;
let isMobileAccountOpen = false;

function initSavedTheme() {
    let saved = 'nordic';
    try { saved = localStorage.getItem(STORAGE_PREFIX + 'theme') || localStorage.getItem('school_portal_theme') || 'nordic'; } catch (e) {}
    if (!THEME_LABELS[saved]) saved = 'nordic';
    applyAppTheme(saved, THEME_LABELS[saved], false);
}

function closeAllThemeDropdowns() {
    isMobileThemeOpen = false;
    document.querySelectorAll('.theme-dropdown-menu').forEach(m => m.classList.remove('open'));
    let mBtn = document.getElementById('btnMobileThemeSelect');
    if (mBtn) mBtn.classList.remove('is-open');
}

function closeMobileAccountDropdown() {
    isMobileAccountOpen = false;
    let accMenu = document.getElementById('accountDropdownMobile');
    if (accMenu) accMenu.classList.remove('open');
    let accBtn = document.getElementById('btnMobileAccountSelect');
    if (accBtn) accBtn.classList.remove('is-open');
}

function closeAllMobileOverlays() {
    if (typeof toggleMobileSidebarMenu === 'function' && isMobileSidebarOpen) {
        toggleMobileSidebarMenu(false);
    }
    closeAllThemeDropdowns();
    closeMobileAccountDropdown();
}

function toggleThemeDropdown(e, target = 'desktop') {
    if (e) e.stopPropagation();
    if (typeof isMobileSidebarOpen !== 'undefined' && isMobileSidebarOpen) {
        toggleMobileSidebarMenu(false);
    }
    closeMobileAccountDropdown();

    let targetId = target === 'mobile' ? 'themeDropdownMobile' : 'themeDropdownDesktop';
    let menu = document.getElementById(targetId);
    let wasOpen = menu && menu.classList.contains('open');
    closeAllThemeDropdowns();
    if (menu && !wasOpen) {
        menu.classList.add('open');
        if (target === 'mobile') {
            isMobileThemeOpen = true;
            let mBtn = document.getElementById('btnMobileThemeSelect');
            if (mBtn) mBtn.classList.add('is-open');
            let bd = document.getElementById('mobileMenuBackdrop');
            if (bd) bd.classList.add('open');
        }
    } else {
        let bd = document.getElementById('mobileMenuBackdrop');
        if (bd && !isMobileSidebarOpen && !isMobileAccountOpen) bd.classList.remove('open');
    }
}

function toggleMobileAccountDropdown(e) {
    if (e) e.stopPropagation();
    if (typeof isMobileSidebarOpen !== 'undefined' && isMobileSidebarOpen) {
        toggleMobileSidebarMenu(false);
    }
    closeAllThemeDropdowns();

    let menu = document.getElementById('accountDropdownMobile');
    let btn = document.getElementById('btnMobileAccountSelect');
    let bd = document.getElementById('mobileMenuBackdrop');
    let wasOpen = menu && menu.classList.contains('open');

    closeMobileAccountDropdown();
    if (menu && !wasOpen) {
        menu.classList.add('open');
        isMobileAccountOpen = true;
        if (btn) btn.classList.add('is-open');
        if (bd) bd.classList.add('open');
    } else if (bd && !isMobileSidebarOpen && !isMobileThemeOpen) {
        bd.classList.remove('open');
    }
}

function applyAppTheme(themeKey, labelText, closeMenu = true) {
    currentThemeKey = themeKey;
    document.documentElement.setAttribute('data-theme', themeKey);
    try {
        localStorage.setItem(STORAGE_PREFIX + 'theme', themeKey);
        localStorage.setItem('school_portal_theme', themeKey);
    } catch (e) {}
    let displayLabel = labelText || THEME_LABELS[themeKey] || 'Nordic';
    document.querySelectorAll('.theme-label-text').forEach(el => {
        el.innerText = displayLabel;
    });
    document.querySelectorAll('.theme-option-item').forEach(btn => {
        btn.classList.toggle('active-theme', btn.dataset.themeKey === themeKey);
    });
    if (closeMenu) {
        closeAllThemeDropdowns();
        let bd = document.getElementById('mobileMenuBackdrop');
        if (bd && !isMobileSidebarOpen && !isMobileAccountOpen) bd.classList.remove('open');
    }
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.theme-switcher-wrap') && !e.target.closest('.mobile-theme-wrap')) {
        closeAllThemeDropdowns();
    }
    if (!e.target.closest('.mobile-account-wrap')) {
        closeMobileAccountDropdown();
    }
    if (!isMobileSidebarOpen && !isMobileThemeOpen && !isMobileAccountOpen) {
        let bd = document.getElementById('mobileMenuBackdrop');
        if (bd) bd.classList.remove('open');
    }
});
initSavedTheme();

// ==========================================
// TỰ ĐỘNG KIỂM TRA CẬP NHẬT QUA HEADER INDEX.HTML
// ==========================================
let lastSigCheckTime = 0;
async function checkIndexSignatureUpdate(force = false) {
    if (window.location.protocol === 'file:') return;
    let now = Date.now();
    if (!force && (now - lastSigCheckTime < 15000)) return;
    lastSigCheckTime = now;
    try {
        let resp = await fetch('index.html?nocache=' + now, { method: 'HEAD', cache: 'no-store' });
        if (!resp.ok) return;
        let serverSig = resp.headers.get('etag') || resp.headers.get('last-modified') || '';
        if (!serverSig) return;
        let localSig = '';
        try { localSig = localStorage.getItem('school_portal_index_sig') || ''; } catch (e) {}
        if (!localSig) {
            try { localStorage.setItem('school_portal_index_sig', serverSig); } catch (e) {}
            return;
        }
        if (localSig !== serverSig) {
            try { localStorage.setItem('school_portal_index_sig', serverSig); } catch (e) {}
            let url = new URL(window.location.href);
            url.searchParams.set('v', Date.now());
            window.location.replace(url.toString());
        }
    } catch (e) {}
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkIndexSignatureUpdate(true);
});
window.addEventListener('pageshow', (e) => {
    if (e.persisted) checkIndexSignatureUpdate(true);
});
setInterval(() => {
    if (document.visibilityState === 'visible') checkIndexSignatureUpdate(false);
}, 60000);

// ==========================================
// HIỆU ỨNG CANVAS NỀN
// ==========================================
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.onresize = resizeCanvas;
resizeCanvas();
for (let i = 0; i < 30; i++) {
    particles.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, radius: Math.random() * 2 + 1, speedX: (Math.random() - 0.5) * 0.3, speedY: (Math.random() - 0.5) * 0.3 });
}
function animateCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let curTh = document.documentElement.getAttribute('data-theme'); let isDark = (curTh === 'midnight' || curTh === 'cyber');
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(2, 132, 199, 0.14)';
    particles.forEach(p => {
        p.x += p.speedX; p.y += p.speedY;
        if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    });
    requestAnimationFrame(animateCanvas);
}
animateCanvas();

// ==========================================
// TIỆN ÍCH XỬ LÝ LINK DRIVE, NGÀY THÁNG & NÉN ẢNH TRÌNH DUYỆT
// ==========================================
function parseGoogleDriveLink(url) {
    if (!url) return ""; url = url.trim(); if (url.startsWith('data:')) return url;
    let match = url.match(/(?:\/d\/|id=)([a-zA-Z0-9_-]+)/);
    return (match && match[1]) ? `https://lh3.googleusercontent.com/d/${match[1]}` : url;
}

function parseGoogleDrivePdfEmbed(url) {
    if (!url) return ""; url = url.trim();
    if (url.startsWith('data:application/pdf')) return url;
    let match = url.match(/(?:\/d\/|id=)([a-zA-Z0-9_-]+)/);
    return (match && match[1]) ? `https://drive.google.com/file/d/${match[1]}/preview` : url;
}

function parseGoogleDrivePdfDownload(url) {
    if (!url) return ""; url = url.trim();
    if (url.startsWith('data:application/pdf')) return url;
    let match = url.match(/(?:\/d\/|id=)([a-zA-Z0-9_-]+)/);
    return (match && match[1]) ? `https://drive.google.com/uc?export=download&id=${match[1]}` : url;
}

// Cảnh báo khi BGH, GVBM, GVCN hay Cán bộ lớp dán link Google Drive
let __lastDriveShareWarnAt = 0;
function notifyGoogleDriveSharePermission(urlVal) {
    if (!urlVal) return;
    let v = String(urlVal).trim().toLowerCase();
    if (v.includes('drive.google.com') || v.includes('docs.google.com')) {
        let now = Date.now();
        if (now - __lastDriveShareWarnAt > 2500) {
            __lastDriveShareWarnAt = now;
            setTimeout(() => {
                alert("Bạn vui lòng cài đặt chế độ Xem cho file trên Google Drive");
            }, 80);
        }
    }
}

document.addEventListener('paste', (e) => {
    let target = e.target;
    if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA')) return;
    let pasted = (e.clipboardData || window.clipboardData) ? (e.clipboardData || window.clipboardData).getData('text') : '';
    if (pasted && (pasted.toLowerCase().includes('drive.google.com') || pasted.toLowerCase().includes('docs.google.com'))) {
        notifyGoogleDriveSharePermission(pasted);
    }
});

// Nhận diện thông minh cấp học của trường (Tiểu học: 1-5, THCS: 6-9, THPT: 10-12)
function detectSchoolLevelGrades() {
    let sNorm = normalizeVietnameseText(schoolSettings.schoolName || SCHOOL_CONFIG.defaultSchoolName || '');
    if (sNorm.includes('tieu hoc') || sNorm.includes('cap 1') || sNorm.includes('primary')) {
        return { levelName: 'Tiểu học', grades: ['1', '2', '3', '4', '5'] };
    }
    if (sNorm.includes('thcs') || sNorm.includes('trung hoc co so') || sNorm.includes('cap 2')) {
        return { levelName: 'THCS', grades: ['6', '7', '8', '9'] };
    }
    if (sNorm.includes('thpt') || sNorm.includes('trung hoc pho thong') || sNorm.includes('cap 3')) {
        return { levelName: 'THPT', grades: ['10', '11', '12'] };
    }
    // Suy luận từ danh sách lớp đã nạp (nếu tên trường chưa ghi rõ cấp)
    if (Array.isArray(schoolClasses) && schoolClasses.length > 0) {
        let nums = schoolClasses.map(c => {
            let m = String(c.className || c.classId || '').match(/^(\d{1,2})/);
            return m ? parseInt(m[1], 10) : 0;
        }).filter(n => n >= 1 && n <= 12);
        if (nums.length > 0) {
            let maxG = Math.max(...nums);
            if (maxG <= 5) return { levelName: 'Tiểu học', grades: ['1', '2', '3', '4', '5'] };
            if (maxG <= 9) return { levelName: 'THCS', grades: ['6', '7', '8', '9'] };
            return { levelName: 'THPT', grades: ['10', '11', '12'] };
        }
    }
    return { levelName: 'THCS', grades: ['6', '7', '8', '9'] };
}

function getCurrentClassGradeNumber() {
    let m = String(currentClassMeta.className || CURRENT_CLASS_ID || '').match(/^(\d{1,2})/);
    return m ? m[1] : '';
}

function getTeacherActorKey() {
    if (!currentUser) return '';
    if (currentUser.role === 'gvbm' && currentUser.teacherId) return `gvbm_${currentUser.teacherId}`;
    if (!IS_SCHOOL_HUB && currentUser.role === 'admin') return `gvcn_${CURRENT_CLASS_ID}`;
    return '';
}

function isBghNoticeRelevantToCurrentUser(notice) {
    if (!notice || !currentUser) return false;
    let recip = notice.recipient || 'ALL';
    let grades = Array.isArray(notice.grades) ? notice.grades : ['ALL'];
    let levelInfo = detectSchoolLevelGrades();
    let effectiveGrades = grades.includes('ALL') ? levelInfo.grades : grades;

    if (currentUser.role === 'gvbm') {
        if (recip !== 'ALL' && recip !== 'GVBM') return false;
        if (notice.subject && currentUser.subject) {
            if (normalizeVietnameseText(notice.subject) !== normalizeVietnameseText(currentUser.subject)) return false;
        }
        if (!grades.includes('ALL') && Array.isArray(currentUser.assignedClasses) && currentUser.assignedClasses.length > 0) {
            let teacherGrades = new Set(currentUser.assignedClasses.map(c => {
                let m = String(c).match(/^(\d{1,2})/);
                return m ? m[1] : '';
            }).filter(Boolean));
            if (teacherGrades.size > 0) {
                let matchG = effectiveGrades.some(g => teacherGrades.has(g));
                if (!matchG) return false;
            }
        }
        return true;
    }

    if (!IS_SCHOOL_HUB && currentUser.role === 'admin') {
        if (recip !== 'ALL' && recip !== 'GVCN') return false;
        let myGrade = getCurrentClassGradeNumber();
        if (myGrade && !grades.includes('ALL') && !effectiveGrades.includes(myGrade)) return false;
        return true;
    }

    return false;
}

function getMyBghNotices() {
    return bghNotices
        .filter(n => isBghNoticeRelevantToCurrentUser(n))
        .sort((a, b) => {
            if (Boolean(b.isUrgent) !== Boolean(a.isUrgent)) return b.isUrgent ? 1 : -1;
            return (b.updatedTimestamp || b.createdTimestamp || 0) - (a.updatedTimestamp || a.createdTimestamp || 0);
        });
}

function isStudentOrParentLoggedIn() {
    return Boolean(!IS_SCHOOL_HUB && currentUser && (currentUser.role === 'hs' || currentUser.role === 'ph'));
}

function canViewClassDetailContent() {
    if (IS_SCHOOL_HUB) return true;
    if (gvcnPreviewAsPhHs) return true;
    if (!currentUser) return false;
    return ['admin', 'sub', 'hs', 'ph'].includes(currentUser.role);
}

function requireClassLoginPrompt() {
    alert("🔒 Nội dung chi tiết chỉ dành cho Học sinh, Phụ huynh và Giáo viên của lớp. Vui lòng đăng nhập để xem!");
    switchView('login');
}

// Ghi nhận lượt đã xem của HS (xHSy) và PH (xPHy)
async function recordStudentParentView(category, docId) {
    if (IS_SCHOOL_HUB || !currentUser || !docId) return;
    if (currentUser.role !== 'hs' && currentUser.role !== 'ph') return;
    let fieldName = currentUser.role === 'hs' ? 'viewedHsIds' : 'viewedPhIds';
    let actorId = currentUser.loginId;
    if (!actorId) return;

    try {
        if (category === 'noti') {
            let item = notifications.find(n => n.docId === docId);
            if (item && Array.isArray(item[fieldName]) && item[fieldName].includes(actorId)) return;
            await getClassColRef("notifications").doc(docId).update({
                [fieldName]: firebase.firestore.FieldValue.arrayUnion(actorId)
            });
        } else if (category === 'hw') {
            let item = dailyHomeworkItems.find(d => d.docId === docId);
            if (item && Array.isArray(item[fieldName]) && item[fieldName].includes(actorId)) return;
            await getClassColRef("daily_homework_items").doc(docId).update({
                [fieldName]: firebase.firestore.FieldValue.arrayUnion(actorId)
            });
        } else if (category === 'exam') {
            let item = examSchedules.find(e => e.docId === docId);
            if (item && Array.isArray(item[fieldName]) && item[fieldName].includes(actorId)) return;
            await getClassColRef("exam_schedules").doc(docId).update({
                [fieldName]: firebase.firestore.FieldValue.arrayUnion(actorId)
            });
        } else if (category === 'tkb') {
            if (!scheduleUrl) return;
            if (Array.isArray(scheduleMeta[fieldName]) && scheduleMeta[fieldName].includes(actorId)) return;
            await getClassDocRef(CURRENT_CLASS_ID).set({
                scheduleMeta: {
                    ...scheduleMeta,
                    [fieldName]: [...new Set([...(scheduleMeta[fieldName] || []), actorId])]
                }
            }, { merge: true });
        }
    } catch (e) { console.log("View tracking:", e); }
}

function compressImageFileToDataUrl(file, maxWidth = 1360, quality = 0.78) {
    return new Promise((resolve, reject) => {
        let reader = new FileReader();
        reader.onload = (e) => {
            let img = new Image();
            img.onload = () => {
                let w = img.width, h = img.height;
                if (w > maxWidth) {
                    h = Math.round((h * maxWidth) / w);
                    w = maxWidth;
                }
                let cvs = document.createElement('canvas');
                cvs.width = w; cvs.height = h;
                let c2d = cvs.getContext('2d');
                c2d.fillStyle = '#ffffff';
                c2d.fillRect(0, 0, w, h);
                c2d.drawImage(img, 0, 0, w, h);
                let out = cvs.toDataURL('image/jpeg', quality);
                if (out.length > 880 * 1024) {
                    out = cvs.toDataURL('image/jpeg', 0.6);
                }
                resolve(out);
            };
            img.onerror = () => reject(new Error("Không thể đọc định dạng ảnh này!"));
            img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error("Lỗi đọc file từ thiết bị!"));
        reader.readAsDataURL(file);
    });
}

function readLocalMediaFileSmart(file, maxWidth = 1360) {
    return new Promise(async (resolve, reject) => {
        if (!file) { reject(new Error("Chưa chọn file!")); return; }
        let isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        let isImg = file.type.startsWith('image/');
        if (isPdf) {
            if (file.size > 750 * 1024) {
                reject(new Error("⚠️ File PDF vượt quá 750 KB! Vui lòng tải file PDF lên Google Drive và dán link chia sẻ để đảm bảo tốc độ tải nhanh."));
                return;
            }
            let r = new FileReader();
            r.onload = (e) => resolve({ dataUrl: e.target.result, isPdf: true, name: file.name });
            r.onerror = () => reject(new Error("Lỗi đọc file PDF!"));
            r.readAsDataURL(file);
        } else if (isImg) {
            try {
                let compressed = await compressImageFileToDataUrl(file, maxWidth, 0.78);
                resolve({ dataUrl: compressed, isPdf: false, name: file.name });
            } catch (err) {
                reject(err);
            }
        } else {
            reject(new Error("Chỉ hỗ trợ file Ảnh (JPG, PNG, WEBP) hoặc file PDF!"));
        }
    });
}

function getTodayIsoString() {
    let d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDefaultNextSchoolDayIso() {
    let targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 1);
    let dow = targetDate.getDay();
    if (dow === 6) targetDate.setDate(targetDate.getDate() + 2);
    else if (dow === 0) targetDate.setDate(targetDate.getDate() + 1);
    return `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;
}

function shiftIsoDate(isoStr, deltaDays) {
    if (!isoStr) return "";
    let p = isoStr.split('-');
    if (p.length !== 3) return isoStr;
    let d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    d.setDate(d.getDate() + deltaDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatIsoToDDMMYYYY(isoStr) {
    if (!isoStr) return "";
    let p = isoStr.split('-');
    if (p.length !== 3) return isoStr;
    return `${p[2]}/${p[1]}/${p[0]}`;
}

function getDayDiffFromToday(targetDateStr) {
    if (!targetDateStr) return 999;
    let today = new Date(); today.setHours(0, 0, 0, 0);
    let parts = targetDateStr.split('-');
    if (parts.length !== 3) return 999;
    let target = new Date(parts[0], parts[1] - 1, parts[2]); target.setHours(0, 0, 0, 0);
    return Math.round((target.getTime() - today.getTime()) / (1000 * 3600 * 24));
}

function formatDateToDDMMYY(dateStr) {
    if (!dateStr) return "";
    let p = dateStr.split('-');
    return (p.length !== 3) ? dateStr : `${p[2]}/${p[1]}/${p[0].substring(2)}`;
}

function formatAuthorDisplay(authorName) {
    if (!authorName) return "GVCN";
    let lower = String(authorName).trim().toLowerCase();
    if (lower === "admin" || lower.includes("admin") || lower === "gvcn") {
        return "GVCN";
    }
    return authorName;
}

function capitalizeSubject(val) {
    if (!val) return "";
    val = val.trim();
    return val.charAt(0).toUpperCase() + val.slice(1);
}

function getHkPeriodEndDate(hkItem) {
    if (!hkItem) return null;
    let dates = [];
    if (Array.isArray(hkItem.hkDatedSubjects)) {
        hkItem.hkDatedSubjects.forEach(s => { if (s && s.examDate) dates.push(s.examDate); });
    }
    examSchedules.forEach(c => {
        if (c && c.parentHkDocId === hkItem.docId && c.examDate) dates.push(c.examDate);
    });
    if (dates.length === 0) return null;
    dates.sort();
    return dates[dates.length - 1];
}

function getValidExams() {
    return examSchedules
        .filter(item => {
            if (item.examDate === 'Theo lịch thi') {
                let endDate = getHkPeriodEndDate(item);
                if (!endDate) return true;
                return getDayDiffFromToday(endDate) >= -2;
            }
            return getDayDiffFromToday(item.examDate) >= 0;
        })
        .sort((a, b) => {
            let aIsHk = (a.examDate === 'Theo lịch thi');
            let bIsHk = (b.examDate === 'Theo lịch thi');
            if (aIsHk && !bIsHk) return -1;
            if (!aIsHk && bIsHk) return 1;
            if (aIsHk && bIsHk) return 0;
            return new Date(a.examDate) - new Date(b.examDate);
        });
}

function getAdaptiveGreetingBanner(isMainHome = false) {
    let currentHour = new Date().getHours();
    let visitorGreeting = (currentHour < 12) ? "Chào buổi sáng! Chúc bạn và gia đình một ngày mới ngập tràn niềm vui, năng lượng tích cực và thật nhiều may mắn! ✨" : (currentHour < 18 ? "Chúc bạn một buổi chiều ấm áp, công việc thuận lợi và luôn giữ trọn nụ cười rạng rỡ trên môi! 🌟" : "Chúc bạn một buổi tối an lành, thảnh thơi bên người thân và có một giấc ngủ thật ngon! 🌙");
    let visitorBg = (currentHour < 12) ? "linear-gradient(135deg, #fff9db 0%, #ffe8cc 100%)" : (currentHour < 18 ? "linear-gradient(135deg, #e3fafc 0%, #c5f6fa 100%)" : "linear-gradient(135deg, #f3f0ff 0%, #e5dbff 100%)");
    let visitorColor = (currentHour < 12) ? "#d9480f" : (currentHour < 18 ? "#0c8599" : "#5f3dc4");
    if (isMainHome) return `<div class="landscape-greeting" style="background:${visitorBg}; color:${visitorColor}; padding:22px 24px; border-radius:12px; margin:0 auto 12px auto; font-family:'Dancing Script', cursive; font-size:clamp(1.6rem, 3.2vw, 2.3rem); font-weight:700; text-align:center; box-shadow:0 3px 12px rgba(0,0,0,0.05); width:100%; max-width:900px; box-sizing:border-box; line-height:1.45; text-wrap:balance;">${visitorGreeting}</div>`;
    return `<div class="landscape-greeting" style="background:${visitorBg}; color:${visitorColor}; padding:6px 12px; border-radius:8px; margin:0 auto 6px auto; font-family:'Dancing Script', cursive; font-size:clamp(0.95rem, 1.8vw, 1.05rem); font-weight:700; text-align:center; box-shadow:0 2px 6px rgba(0,0,0,0.03); flex-shrink:0; line-height:1.3; text-wrap:balance; width:100%; box-sizing:border-box;">${visitorGreeting}</div>`;
}

function openSmartAlertModal(htmlContent) {
    let m = document.getElementById('smartAlertModal');
    let b = document.getElementById('smartAlertModalBody');
    if (m && b) {
        b.innerHTML = htmlContent;
        m.style.display = 'flex';
    }
}

function closeSmartAlertModal() {
    let m = document.getElementById('smartAlertModal');
    if (m) m.style.display = 'none';
}

// ==========================================
// HỆ THỐNG CẢNH BÁO THÔNG MINH & CẢNH BÁO KHẨN (MỤC E)
// ==========================================
function isDailyHomeworkUrgent(item) {
    if (!item || !item.dueDate) return false;
    let diffDue = getDayDiffFromToday(item.dueDate);
    if (diffDue < 0) return false; // Ngày học đã qua

    if (item.isUpdated) return true; // GV vừa chỉnh sửa và cập nhật lại

    // Kiểm tra đăng gấp sát ngày học (tạo ngay trong ngày dueDate hoặc ngày liền trước dueDate - trước 0h sang ngày mới)
    if (item.createdTimestamp) {
        let createdDateObj = new Date(item.createdTimestamp);
        createdDateObj.setHours(0, 0, 0, 0);
        let p = item.dueDate.split('-');
        if (p.length === 3) {
            let dueDateObj = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
            dueDateObj.setHours(0, 0, 0, 0);
            let gapDays = Math.round((dueDateObj.getTime() - createdDateObj.getTime()) / (1000 * 3600 * 24));
            if (gapDays <= 1) return true;
        }
    }
    return false;
}

function openUrgentHomeworkFromBanner(dueDate, subjectName) {
    selectedViewHomeworkDate = dueDate;
    highlightedUrgentSubject = subjectName || '';
    closeSmartAlertModal();
    switchView('homework_list');
}

function openUrgentExamFromBanner(subjectName) {
    highlightedUrgentExamSubject = subjectName || '';
    examFilterSubject = subjectName || '';
    examFilterUrgency = '';
    examFilterType = '';
    closeSmartAlertModal();
    switchView('exam_schedule_view');
}

function getCrossNotificationBanners(currentTab) {
    if (IS_SCHOOL_HUB) return '';
    let bannersHtml = '';
    let nowMs = Date.now();

    // 1. Cảnh báo KHẨN thay đổi / đăng mới Lịch Kiểm Tra (trong 36h gần nhất và ngày thi chưa qua)
    if (currentTab !== 'exam_schedule_view') {
        let recentExams = getValidExams().filter(e => {
            let actTs = e.updatedTimestamp || e.createdTimestamp || 0;
            return actTs > 0 && (nowMs - actTs) <= 36 * 3600 * 1000;
        });
        recentExams.slice(0, 2).forEach(ex => {
            let subLabel = ex.subject || ex.examType || 'Kiểm tra';
            let statusWord = ex.isUpdated ? 'cập nhật' : 'mới';
            let safeSub = subLabel.replace(/'/g, "\\'");
            bannersHtml += `<div class="urgent-flash-banner landscape-alert" onclick="openUrgentExamFromBanner('${safeSub}')">🚨 KHẨN: Bạn có lịch kiểm tra ${statusWord} của môn <b>${subLabel}</b>. Click vào đây để xem ngay nhé!</div>`;
        });
    }

    // 2. Cảnh báo Đếm ngược Lịch Kiểm Tra còn 1 - 2 ngày
    let urgentExamsCount = getValidExams().filter(item => { let diff = getDayDiffFromToday(item.examDate); return diff === 1 || diff === 2; }).length;
    if (currentTab !== 'exam_schedule_view' && urgentExamsCount > 0) {
        let pulseClass = (currentTab === 'forms_user_list' || currentTab === 'noti_list' || currentTab === 'homework_list') ? ' pulse-banner' : '';
        bannersHtml += `<div class="alert-banner-home landscape-alert${pulseClass}" onclick="closeSmartAlertModal(); switchView('exam_schedule_view')">⚠️ BẠN CÓ ${urgentExamsCount} BÀI KIỂM TRA TRONG VÀI NGÀY TỚI, HÃY CLICK VÀO ĐÂY ĐỂ XEM CHI TIẾT! 🔔</div>`;
    }

    // 3. Cảnh báo KHẨN Báo bài đăng gấp hoặc cập nhật (Mục E)
    if (currentTab !== 'homework_list') {
        let urgentHws = [...dailyHomeworkItems]
            .filter(item => isDailyHomeworkUrgent(item))
            .sort((a, b) => (b.updatedTimestamp || b.createdTimestamp || 0) - (a.updatedTimestamp || a.createdTimestamp || 0));

        urgentHws.slice(0, 2).forEach(hw => {
            let subName = hw.subject || 'Chung';
            let zWord = hw.isUpdated ? 'cập nhật' : 'mới';
            let dateStr = formatIsoToDDMMYYYY(hw.dueDate);
            let safeSub = subName.replace(/'/g, "\\'");
            bannersHtml += `<div class="urgent-flash-banner landscape-alert" onclick="openUrgentHomeworkFromBanner('${hw.dueDate}', '${safeSub}')">🚨 KHẨN: Bạn có báo bài ${zWord} của môn <b>${subName}</b> cho ngày <b>${dateStr}</b>. Click vào đây để xem ngay nhé!</div>`;
        });
    }

    // 4. Cảnh báo Thông báo mới (hôm nay / hôm qua)
    let now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    let newNotiCount = notifications.filter(n => {
        if (!n.date) return false;
        let dateParts = n.date.split(' ')[0].split('-');
        return dateParts.length === 3 && new Date(dateParts[0], dateParts[1] - 1, dateParts[2]) >= yesterday;
    }).length;

    let showNoti = (newNotiCount > 0) && (currentTab !== 'noti_list') && (currentTab !== 'full_detail');
    let pulseClass = (currentTab === 'forms_user_list' || currentTab === 'noti_list' || currentTab === 'homework_list') ? ' pulse-banner' : '';
    if (showNoti) {
        bannersHtml += `<div class="smart-notice-banner landscape-alert${pulseClass}" onclick="closeSmartAlertModal(); switchView('noti_list')">📢 Bạn có ${newNotiCount} thông báo mới, bạn vào xem nhé!</div>`;
    }

    return bannersHtml;
}

function togglePasswordVisibility() {
    let passInput = document.getElementById('loginPass');
    let toggleBtn = document.querySelector('.toggle-password');
    if (!passInput || !toggleBtn) return;
    if (passInput.type === 'password') { passInput.type = 'text'; toggleBtn.innerText = '🙈'; }
    else { passInput.type = 'password'; toggleBtn.innerText = '👁️'; }
}

// ==========================================
// ĐỒNG BỘ FIREBASE AUTH & KHÓA CHẶT PHIÊN THEO VAI TRÒ (BGH / GVBM / GVCN / CÁN BỘ LỚP)
// ==========================================
function applyAdmin298SimulatedRole() {
    let activeSim = (admin298SimSession && admin298SimSession.active)
        ? admin298SimSession
        : { active: true, role: 'BGH', classId: CURRENT_CLASS_ID, teacherId: '' };
    let simRole = activeSim.role || 'BGH';
    let authMail = (auth && auth.currentUser && auth.currentUser.email) ? auth.currentUser.email : SCHOOL_CONFIG.admin298Email;

    if (IS_SCHOOL_HUB) {
        if (simRole === 'BGH') {
            currentUser = { name: "Ban Giám Hiệu (admin298)", role: "bgh", isAdmin298: true, isSuperAdmin: true, isBGH: true, email: authMail };
            if (currentView === 'home' || currentView === 'login') currentView = 'bgh_dashboard';
        } else if (simRole === 'GVBM') {
            let tRec = schoolTeachers.find(t => t.teacherId === activeSim.teacherId) || schoolTeachers[0];
            currentUser = {
                name: tRec ? tRec.teacherName : "GVBM Kiểm Thử (admin298)",
                role: "gvbm",
                isAdmin298: true,
                isSuperAdmin: true,
                isBGH: true,
                teacherId: tRec ? tRec.teacherId : "admin298_gvbm",
                subject: tRec ? (tRec.subject || "Bộ môn") : "Bộ môn",
                assignedClasses: tRec && Array.isArray(tRec.assignedClasses) && tRec.assignedClasses.length > 0
                    ? tRec.assignedClasses
                    : schoolClasses.map(c => c.classId),
                email: authMail
            };
            if (currentView === 'home' || currentView === 'login') currentView = 'gvbm_send_hw';
        } else {
            currentUser = { name: "Admin298", role: "bgh", isAdmin298: true, isSuperAdmin: true, isBGH: true, email: authMail };
            if (currentView === 'home' || currentView === 'login') currentView = 'bgh_dashboard';
        }
    } else {
        if (simRole === 'GVCN') {
            currentUser = {
                name: "GVCN",
                realName: currentClassMeta.gvcnName || "GVCN (admin298)",
                subject: "",
                role: "admin",
                isAdmin298: true,
                isSuperAdmin: true,
                isBGH: true,
                classId: CURRENT_CLASS_ID,
                email: authMail
            };
            if (currentView === 'login') currentView = 'welcome_dashboard';
        } else if (simRole === 'HS') {
            let sampleProf = studentProfiles[0];
            let hsIdSim = sampleProf && sampleProf.hsId ? sampleProf.hsId : `${CURRENT_CLASS_ID}HS0001`;
            currentUser = {
                name: `Học sinh (${hsIdSim})`,
                loginId: hsIdSim,
                profileDocId: sampleProf ? sampleProf.docId : hsIdSim,
                role: "hs",
                isAdmin298: true,
                isSuperAdmin: true,
                isBGH: true,
                classId: CURRENT_CLASS_ID,
                email: authMail
            };
            if (currentView === 'login') currentView = 'home';
        } else if (simRole === 'PH') {
            let sampleProf = studentProfiles[0];
            let phIdSim = sampleProf && sampleProf.phId ? sampleProf.phId : `${CURRENT_CLASS_ID}PH0001`;
            currentUser = {
                name: `Phụ huynh (${phIdSim})`,
                loginId: phIdSim,
                linkedHsId: sampleProf ? (sampleProf.hsId || '') : '',
                profileDocId: sampleProf ? sampleProf.docId : '',
                role: "ph",
                isAdmin298: true,
                isSuperAdmin: true,
                isBGH: true,
                classId: CURRENT_CLASS_ID,
                email: authMail
            };
            if (currentView === 'login') currentView = 'home';
        } else {
            // Mặc định trên trang lớp nếu admin298 đang ở chế độ BGH/GVBM thì cấp quyền GVCN toàn quyền trên mọi lớp
            currentUser = {
                name: "GVCN",
                realName: currentClassMeta.gvcnName || "GVCN (admin298)",
                subject: "",
                role: "admin",
                isAdmin298: true,
                isSuperAdmin: true,
                isBGH: true,
                classId: CURRENT_CLASS_ID,
                email: authMail
            };
            if (currentView === 'login') currentView = 'welcome_dashboard';
        }
    }
    syncHeaderDisplay();
    if (typeof renderApp === 'function') renderApp();
}

function evaluateAuthSession(user) {
    let email = (user && user.email) ? user.email.toLowerCase() : '';
    let isRealAdmin298Auth = email === SCHOOL_CONFIG.admin298Email.toLowerCase();

    if (isRealAdmin298Auth || (admin298SimSession && admin298SimSession.active)) {
        if (isRealAdmin298Auth && (!admin298SimSession || !admin298SimSession.active)) {
            saveAdmin298Session({ active: true, role: IS_SCHOOL_HUB ? 'BGH' : 'GVCN', classId: CURRENT_CLASS_ID, teacherId: '' });
        }
        applyAdmin298SimulatedRole();
        return;
    }
    if (!user || !user.email) {
        currentUser = null;
        syncHeaderDisplay();
        if (typeof renderApp === 'function') renderApp();
        return;
    }
    let suffix = `@${SCHOOL_CONFIG.authDomainSuffix.toLowerCase()}`;

    if (IS_SCHOOL_HUB) {
        if (email === SCHOOL_CONFIG.bghEmail.toLowerCase()) {
            currentUser = { name: "Ban Giám Hiệu", role: "bgh", isBGH: true, email: email };
            if (currentView === 'home' || currentView === 'login') currentView = 'bgh_dashboard';
        } else if (email.startsWith('gvbm.') && email.endsWith(suffix)) {
            let afterPrefix = email.slice('gvbm.'.length, -suffix.length);
            let teacherIdPart = afterPrefix.split('.')[0];
            let tRec = schoolTeachers.find(t => (t.teacherId || '').toLowerCase() === teacherIdPart);
            if (tRec && !tRec.isLocked) {
                currentUser = {
                    name: tRec.teacherName,
                    role: "gvbm",
                    teacherId: tRec.teacherId,
                    subject: tRec.subject || "Bộ môn",
                    assignedClasses: Array.isArray(tRec.assignedClasses) ? tRec.assignedClasses : [],
                    email: email
                };
                if (currentView === 'home' || currentView === 'login') currentView = 'gvbm_send_hw';
            } else if (schoolTeachers.length === 0) {
                // Đang chờ snapshot danh sách teachers tải về
                currentUser = {
                    name: teacherIdPart.toUpperCase(),
                    role: "gvbm",
                    teacherId: teacherIdPart,
                    subject: "Bộ môn",
                    assignedClasses: [],
                    email: email
                };
            } else {
                currentUser = null;
            }
        } else {
            currentUser = null;
        }
    } else {
        let cLower = CURRENT_CLASS_ID.toLowerCase();
        let activeClassEmail = (currentClassMeta.authEmail || `gvcn.${cLower}${suffix}`).toLowerCase();
        let gvcnPrefix = `gvcn.${cLower}`;
        let cbPrefix = `cb.${cLower}.`;
        let hsPrefix = `hs.${cLower}.`;
        let phPrefix = `ph.${cLower}.`;

        if (!currentClassMeta.isLocked && (email === activeClassEmail || (email.startsWith(gvcnPrefix) && email.endsWith(suffix)))) {
            let matchedTeacher = schoolTeachers.find(t =>
                normalizeVietnameseText(t.teacherName) === normalizeVietnameseText(currentClassMeta.gvcnName)
            );
            currentUser = {
                name: "GVCN",
                realName: currentClassMeta.gvcnName || "GVCN",
                subject: matchedTeacher ? (matchedTeacher.subject || "") : "",
                role: "admin",
                classId: CURRENT_CLASS_ID,
                email: email
            };
            autoCleanupExpiredExams();
        } else if (!currentClassMeta.isLocked && email.startsWith(cbPrefix) && email.endsWith(suffix)) {
            let accShort = email.slice(cbPrefix.length, -suffix.length);
            let subRec = subAccounts.find(a => (a.name || '').toLowerCase() === accShort && !a.disabled);
            if (subRec) {
                currentUser = { name: subRec.studentName || subRec.name, accName: subRec.name, role: "sub", classId: CURRENT_CLASS_ID, email: email };
                autoCleanupExpiredExams();
            } else {
                currentUser = null;
            }
        } else if (email.startsWith(hsPrefix) && email.endsWith(suffix)) {
            let hsIdRaw = email.slice(hsPrefix.length, -suffix.length).toUpperCase();
            let prof = studentProfiles.find(p => (p.hsId || '').toUpperCase() === hsIdRaw);
            currentUser = {
                name: `Học sinh (${hsIdRaw})`,
                loginId: hsIdRaw,
                profileDocId: prof ? prof.docId : hsIdRaw,
                role: "hs",
                classId: CURRENT_CLASS_ID,
                email: email
            };
        } else if (email.startsWith(phPrefix) && email.endsWith(suffix)) {
            let phIdRaw = email.slice(phPrefix.length, -suffix.length).toUpperCase();
            let prof = studentProfiles.find(p => (p.phId || '').toUpperCase() === phIdRaw);
            currentUser = {
                name: `Phụ huynh (${phIdRaw})`,
                loginId: phIdRaw,
                linkedHsId: prof ? (prof.hsId || '') : '',
                profileDocId: prof ? prof.docId : '',
                role: "ph",
                classId: CURRENT_CLASS_ID,
                email: email
            };
        } else {
            currentUser = null;
        }
    }
    syncHeaderDisplay();
    if (typeof renderApp === 'function') renderApp();
}

auth.onAuthStateChanged(user => {
    evaluateAuthSession(user);
});

// ==========================================
// KHỞI TẠO DỮ LIỆU REALTIME (TOÀN TRƯỜNG HOẶC SUB-COLLECTION LỚP)
// ==========================================
function initRealtimeDatabase() {
    // 1. Luôn lắng nghe cấu hình chung của trường
    db.collection("settings").doc("bgh_config").onSnapshot(doc => {
        if (doc.exists) {
            let d = doc.data();
            if (d.schoolName) schoolSettings.schoolName = d.schoolName;
            if (d.schoolYear) schoolSettings.schoolYear = d.schoolYear;
            syncHeaderDisplay();
            if (typeof renderApp === 'function') renderApp();
        }
    });

    // 2. Luôn lắng nghe danh sách GVBM toàn trường (để cả trang Hub lẫn trang Lớp lấy được danh sách Môn & GV)
    db.collection("teachers").onSnapshot(snap => {
        schoolTeachers = [];
        snap.forEach(d => {
            schoolTeachers.push({ ...d.data(), docId: d.id });
        });
        schoolTeachers.sort((a, b) => String(a.teacherId || '').localeCompare(String(b.teacherId || ''), 'vi', { numeric: true }));
        if ((auth.currentUser && (auth.currentUser.email || '').toLowerCase() === SCHOOL_CONFIG.admin298Email.toLowerCase()) || (admin298SimSession && admin298SimSession.active)) applyAdmin298SimulatedRole();
        else if (auth.currentUser) evaluateAuthSession(auth.currentUser);
        else if (typeof renderApp === 'function') renderApp();
    });

    // 3. Luôn lắng nghe Thông báo từ BGH (cả trang toàn trường và trang từng lớp cho GVCN/GVBM)
    db.collection("bgh_notices").onSnapshot(snap => {
        bghNotices = [];
        snap.forEach(d => {
            bghNotices.push({ ...d.data(), docId: d.id });
        });
        bghNotices.sort((a, b) => (b.updatedTimestamp || b.createdTimestamp || 0) - (a.updatedTimestamp || a.createdTimestamp || 0));
        if (typeof renderApp === 'function') renderApp();
    });

    if (IS_SCHOOL_HUB) {
        db.collection("classes").onSnapshot(snap => {
            schoolClasses = [];
            snap.forEach(d => {
                schoolClasses.push({ ...d.data(), classId: d.id });
            });
            schoolClasses.sort((a, b) => String(a.className || a.classId).localeCompare(String(b.className || b.classId), 'vi', { numeric: true }));
            if ((auth.currentUser && (auth.currentUser.email || '').toLowerCase() === SCHOOL_CONFIG.admin298Email.toLowerCase()) || (admin298SimSession && admin298SimSession.active)) applyAdmin298SimulatedRole();
            else if (typeof renderApp === 'function') renderApp();
        });
        syncHeaderDisplay();
        return;
    }

    // Chế độ Từng lớp: cách ly vật lý vào classes/{CURRENT_CLASS_ID}
    let classDoc = getClassDocRef(CURRENT_CLASS_ID);

    classDoc.onSnapshot(doc => {
        if (doc.exists) {
            let d = doc.data();
            currentClassMeta = {
                classId: CURRENT_CLASS_ID,
                className: d.className || CURRENT_CLASS_ID,
                gvcnName: d.gvcnName || "Chưa phân công",
                authEmail: d.authEmail || `gvcn.${CURRENT_CLASS_ID.toLowerCase()}@${SCHOOL_CONFIG.authDomainSuffix}`,
                isLocked: Boolean(d.isLocked)
            };
            if (d.scheduleUrl !== undefined) scheduleUrl = d.scheduleUrl;
            if (d.scheduleMeta && typeof d.scheduleMeta === 'object') scheduleMeta = d.scheduleMeta;
            if (Array.isArray(d.banners)) banners = d.banners;
            if (Array.isArray(d.formsList)) formsList = d.formsList;
        }
        syncHeaderDisplay();
        if ((auth.currentUser && (auth.currentUser.email || '').toLowerCase() === SCHOOL_CONFIG.admin298Email.toLowerCase()) || (admin298SimSession && admin298SimSession.active)) applyAdmin298SimulatedRole();
        else if (auth.currentUser) evaluateAuthSession(auth.currentUser);
        else if (typeof renderApp === 'function') renderApp();
    });

    getClassColRef("notifications").onSnapshot(s => {
        notifications = []; s.forEach(d => notifications.push({ ...d.data(), docId: d.id })); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("homeworks").onSnapshot(s => {
        homeworks = []; s.forEach(d => homeworks.push({ ...d.data(), docId: d.id })); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("daily_homework_items").onSnapshot(s => {
        dailyHomeworkItems = []; s.forEach(d => dailyHomeworkItems.push({ ...d.data(), docId: d.id })); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("surveys").onSnapshot(s => {
        surveys = []; s.forEach(d => surveys.push({ ...d.data(), docId: d.id })); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("albums").onSnapshot(s => {
        albums = []; s.forEach(d => { if (d.data().title !== "Album banner") albums.push({ ...d.data(), docId: d.id }); }); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("trashBin").onSnapshot(s => {
        trashBin = []; s.forEach(d => trashBin.push({ ...d.data(), docId: d.id })); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("subAccounts").onSnapshot(s => {
        subAccounts = []; s.forEach(d => subAccounts.push({ ...d.data(), docId: d.id }));
        if ((auth.currentUser && (auth.currentUser.email || '').toLowerCase() === SCHOOL_CONFIG.admin298Email.toLowerCase()) || (admin298SimSession && admin298SimSession.active)) applyAdmin298SimulatedRole();
        else if (auth.currentUser) evaluateAuthSession(auth.currentUser);
        else if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("exam_schedules").onSnapshot(s => {
        examSchedules = []; s.forEach(d => examSchedules.push({ ...d.data(), docId: d.id })); if (typeof renderApp === 'function') renderApp();
    });
    getClassColRef("student_profiles").onSnapshot(s => {
        studentProfiles = []; s.forEach(d => studentProfiles.push({ ...d.data(), docId: d.id }));
        studentProfiles.sort((a, b) => (Number(a.stt) || 999) - (Number(b.stt) || 999));
        if ((auth.currentUser && (auth.currentUser.email || '').toLowerCase() === SCHOOL_CONFIG.admin298Email.toLowerCase()) || (admin298SimSession && admin298SimSession.active)) applyAdmin298SimulatedRole();
        else if (auth.currentUser) evaluateAuthSession(auth.currentUser);
        else if (typeof renderApp === 'function') renderApp();
    });
    syncHeaderDisplay();
}

async function autoCleanupExpiredExams() {
    if (!currentUser || IS_SCHOOL_HUB) return;
    try {
        let batch = db.batch(), hasExpired = false;
        let expiredHkIds = new Set();

        examSchedules.forEach(item => {
            if (item.examDate === 'Theo lịch thi') {
                let endDate = getHkPeriodEndDate(item);
                if (!endDate) return;
                if (getDayDiffFromToday(endDate) < -2 && item.docId) {
                    expiredHkIds.add(item.docId);
                    batch.delete(getClassColRef("exam_schedules").doc(item.docId));
                    hasExpired = true;
                }
            } else if (getDayDiffFromToday(item.examDate) < 0 && item.docId) {
                if (!item.parentHkDocId) {
                    batch.delete(getClassColRef("exam_schedules").doc(item.docId));
                    hasExpired = true;
                }
            }
        });

        if (expiredHkIds.size > 0) {
            examSchedules.forEach(child => {
                if (child.parentHkDocId && expiredHkIds.has(child.parentHkDocId) && child.docId) {
                    batch.delete(getClassColRef("exam_schedules").doc(child.docId));
                    hasExpired = true;
                }
            });
        }

        if (hasExpired) await batch.commit();
    } catch (e) { console.log("Lỗi tự dọn dẹp:", e); }
}

async function saveSettingsToFirebase() {
    if (IS_SCHOOL_HUB) return;
    return getClassDocRef(CURRENT_CLASS_ID).set({
        className: currentClassMeta.className || CURRENT_CLASS_ID,
        banners: banners || [],
        formsList: formsList || [],
        scheduleUrl: scheduleUrl || ""
    }, { merge: true });
}

function checkDirectFileSizeLimit(input) {
    if (input.files && input.files.length > 0) {
        let hasOversizedPdf = false;
        for (let i = 0; i < input.files.length; i++) {
            let f = input.files[i];
            let isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
            if (isPdf && f.size > 750 * 1024) {
                hasOversizedPdf = true;
            }
        }
        if (hasOversizedPdf) {
            alert("⚠️ File PDF vượt quá 750 KB! Vui lòng tải file PDF lên Google Drive và dán link chia sẻ để đảm bảo tốc độ tải nhanh.");
            input.value = "";
        }
    }
}

// ==========================================
// ĐỔI MẬT KHẨU FIREBASE AUTH (BGH, GVBM & GVCN)
// ==========================================
function openChangeAuthPassModal() {
    let p1 = document.getElementById('inpNewAuthPass'), p2 = document.getElementById('inpConfirmAuthPass');
    if (p1) p1.value = ''; if (p2) p2.value = '';
    let m = document.getElementById('changeAuthPassModal');
    if (m) m.style.display = 'flex';
}
function closeChangeAuthPassModal() {
    let m = document.getElementById('changeAuthPassModal');
    if (m) m.style.display = 'none';
}
async function submitChangeAuthPassword() {
    let p1 = document.getElementById('inpNewAuthPass').value.trim();
    let p2 = document.getElementById('inpConfirmAuthPass').value.trim();
    if (p1.length < 6) { alert("Mật khẩu mới phải có ít nhất 6 ký tự!"); return; }
    if (p1 !== p2) { alert("Mật khẩu xác nhận không khớp!"); return; }
    if (!auth.currentUser) { alert("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!"); return; }
    try {
        await auth.currentUser.updatePassword(p1);
        if (currentUser && currentUser.role === 'gvbm' && currentUser.teacherId) {
            await db.collection("teachers").doc(currentUser.teacherId).update({
                tempPass: "(GVBM đã tự đổi)",
                updatedAt: new Date().toISOString()
            });
        } else if (!IS_SCHOOL_HUB && currentUser && currentUser.role === 'admin') {
            await getClassDocRef(CURRENT_CLASS_ID).update({
                tempPass: "(GVCN đã tự đổi)",
                updatedAt: new Date().toISOString()
            });
        }
        alert("✅ Đổi mật khẩu thành công!");
        closeChangeAuthPassModal();
    } catch (err) {
        if (err.code === 'auth/requires-recent-login') {
            alert("⚠️ Vì lý do bảo mật, vui lòng Đăng xuất và Đăng nhập lại trước khi đổi mật khẩu!");
        } else {
            alert("Lỗi khi đổi mật khẩu: " + err.message);
        }
    }
}
