/* ============================================================================
   content-manager.js - Quản lý tài khoản, xác thực & phân quyền (v2.6)
   Tích hợp Firebase Authentication thật cho admin298 + toàn quyền BGH/mọi lớp
   ============================================================================ */

const ADMIN298_USERNAME = 'admin298';
const ADMIN298_EMAIL = 'admin298@rangdong.edu.vn';
const ADMIN298_SESSION_KEY = 'rd_admin298_session_v1';

let pendingAdmin298Password = '';

function normalizeAdmin298Session(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    isAdmin298: true,
    isSuperAdmin: true,
    isBGH: true,
    role: raw.role || 'BGH',
    roleLabel: raw.roleLabel || 'Ban Giám Hiệu (Toàn quyền Admin298)',
    classId: raw.classId || '',
    studentCode: raw.studentCode || '',
    studentName: raw.studentName || '',
    updatedAt: raw.updatedAt || Date.now()
  };
}

function getAdmin298Session() {
  try {
    const raw = sessionStorage.getItem(ADMIN298_SESSION_KEY) || localStorage.getItem(ADMIN298_SESSION_KEY);
    if (!raw) return null;
    return normalizeAdmin298Session(JSON.parse(raw));
  } catch (e) {
    return null;
  }
}

function saveAdmin298Session(sessionData) {
  const normalized = normalizeAdmin298Session(sessionData);
  if (!normalized) return null;
  try {
    const serialized = JSON.stringify(normalized);
    sessionStorage.setItem(ADMIN298_SESSION_KEY, serialized);
    localStorage.setItem(ADMIN298_SESSION_KEY, serialized);
  } catch (e) {}
  return normalized;
}

function clearAdmin298Session() {
  try {
    sessionStorage.removeItem(ADMIN298_SESSION_KEY);
    localStorage.removeItem(ADMIN298_SESSION_KEY);
  } catch (e) {}
}

function applyAdmin298SessionToState(sessionData) {
  const s = normalizeAdmin298Session(sessionData);
  if (!s) return null;

  const authUser = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  const baseUser = (typeof currentUser !== 'undefined' && currentUser && typeof currentUser === 'object')
    ? currentUser
    : {};

  const nextUser = {
    ...baseUser,
    uid: authUser?.uid || baseUser.uid || 'admin298-super-uid',
    email: authUser?.email || ADMIN298_EMAIL,
    username: ADMIN298_USERNAME,
    displayName: `Admin298 (${s.roleLabel || s.role})`,
    role: s.role,
    classId: s.classId || (typeof CURRENT_CLASS_ID !== 'undefined' ? CURRENT_CLASS_ID : ''),
    studentCode: s.studentCode || '',
    studentName: s.studentName || '',
    isAdmin298: true,
    isSuperAdmin: true,
    isBGH: true,
    simulatedRole: s.role
  };

  if (typeof currentUser !== 'undefined') {
    currentUser = nextUser;
  }
  window.currentUser = nextUser;
  return nextUser;
}

async function ensureFirebaseAuthPersistenceLocal() {
  if (typeof auth === 'undefined' || !auth || typeof auth.setPersistence !== 'function') {
    return;
  }
  try {
    const persistenceMode =
      (typeof firebase !== 'undefined' &&
        firebase.auth &&
        firebase.auth.Auth &&
        firebase.auth.Auth.Persistence &&
        firebase.auth.Auth.Persistence.LOCAL) ||
      'local';
    await auth.setPersistence(persistenceMode);
  } catch (err) {
    console.warn('Không thể thiết lập LOCAL persistence:', err);
  }
}

function openAdmin298RoleModal() {
  const modal = document.getElementById('admin298RoleModal');
  if (!modal) {
    const defaultSession = saveAdmin298Session({
      role: 'BGH',
      roleLabel: 'Ban Giám Hiệu (Toàn quyền Admin298)',
      classId: typeof CURRENT_CLASS_ID !== 'undefined' ? CURRENT_CLASS_ID : ''
    });
    applyAdmin298SessionToState(defaultSession);
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(window.currentUser);
    }
    return;
  }

  const saved = getAdmin298Session();
  const roleSelect = document.getElementById('admin298RoleSelect');
  const classSelect = document.getElementById('admin298ClassSelect');

  if (classSelect && Array.isArray(window.allClassesList) && window.allClassesList.length > 0) {
    const currentVal = saved?.classId || (typeof CURRENT_CLASS_ID !== 'undefined' ? CURRENT_CLASS_ID : '');
    classSelect.innerHTML =
      '<option value="">-- Chọn lớp (nếu cần) --</option>' +
      window.allClassesList
        .map((cls) => {
          const id = cls.id || cls.classId || cls;
          const name = cls.name || cls.className || id;
          const selected = String(id) === String(currentVal) ? ' selected' : '';
          return `<option value="${id}"${selected}>${name}</option>`;
        })
        .join('');
  }

  if (roleSelect && saved?.role) {
    roleSelect.value = saved.role;
  }

  modal.classList.remove('hidden');
  modal.style.display = 'flex';
}

function closeAdmin298RoleModal() {
  const modal = document.getElementById('admin298RoleModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  }
}

function confirmAdmin298RoleSwitch() {
  const roleSelect = document.getElementById('admin298RoleSelect');
  const classSelect = document.getElementById('admin298ClassSelect');

  const selectedRole = roleSelect ? roleSelect.value : 'BGH';
  const selectedLabel = roleSelect && roleSelect.selectedOptions && roleSelect.selectedOptions[0]
    ? roleSelect.selectedOptions[0].textContent.trim()
    : selectedRole;
  const targetClassId = classSelect
    ? classSelect.value
    : (typeof CURRENT_CLASS_ID !== 'undefined' ? CURRENT_CLASS_ID : '');

  const sessionData = saveAdmin298Session({
    role: selectedRole,
    roleLabel: selectedLabel,
    classId: targetClassId
  });

  applyAdmin298SessionToState(sessionData);
  closeAdmin298RoleModal();

  const urlParams = new URLSearchParams(window.location.search);
  const currentUrlClass = urlParams.get('lop') || '';

  if (targetClassId && String(targetClassId) !== String(currentUrlClass)) {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('lop', targetClassId);
    window.location.href = nextUrl.toString();
    return;
  }

  if (typeof renderAll === 'function') {
    renderAll();
  }
  if (typeof updateAuthUI === 'function') {
    updateAuthUI();
  }
  if (typeof showToast === 'function') {
    showToast(`Đã kích hoạt admin298 (${selectedLabel}) với toàn quyền hệ thống.`);
  }
}

async function handleLogin(event) {
  if (event && typeof event.preventDefault === 'function') {
    event.preventDefault();
  }

  const userInput = document.getElementById('loginUsername') || document.getElementById('usernameInput') || document.getElementById('loginEmail');
  const passInput = document.getElementById('loginPassword') || document.getElementById('passwordInput');

  const rawUser = (userInput ? userInput.value : '').trim();
  const password = passInput ? passInput.value : '';

  if (!rawUser || !password) {
    if (typeof showToast === 'function') {
      showToast('Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu.', 'error');
    }
    return;
  }

  await ensureFirebaseAuthPersistenceLocal();

  try {
    if (rawUser.toLowerCase() === ADMIN298_USERNAME) {
      pendingAdmin298Password = password;
      const cred = await auth.signInWithEmailAndPassword(ADMIN298_EMAIL, password);
      const sessionData = saveAdmin298Session({
        role: 'BGH',
        roleLabel: 'Ban Giám Hiệu (Toàn quyền Admin298)',
        classId: typeof CURRENT_CLASS_ID !== 'undefined' ? CURRENT_CLASS_ID : ''
      });
      applyAdmin298SessionToState(sessionData);
      if (typeof showToast === 'function') {
        showToast(`Đăng nhập thành công (${cred.user.email}) với toàn quyền BGH.`);
      }
      openAdmin298RoleModal();
      return;
    }

    const emailToUse = rawUser.includes('@')
      ? rawUser.toLowerCase()
      : `${rawUser.toLowerCase()}@rangdong.edu.vn`;

    clearAdmin298Session();
    const cred = await auth.signInWithEmailAndPassword(emailToUse, password);

    if (typeof showToast === 'function') {
      showToast(`Đăng nhập thành công: ${cred.user.email}`);
    }
    if (typeof closeLoginModal === 'function') {
      closeLoginModal();
    }
  } catch (error) {
    console.error('Lỗi đăng nhập Firebase Auth:', error);
    let message = 'Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản và mật khẩu.';
    if (error && error.code === 'auth/invalid-credential') {
      message = 'Sai email/tài khoản hoặc mật khẩu trên Firebase Authentication.';
    } else if (error && error.code === 'auth/user-not-found') {
      message = `Tài khoản ${rawUser.toLowerCase() === ADMIN298_USERNAME ? ADMIN298_EMAIL : rawUser} chưa tồn tại trên Firebase Auth.`;
    } else if (error && error.code === 'auth/too-many-requests') {
      message = 'Thử đăng nhập quá nhiều lần. Vui lòng đợi một chút rồi thử lại.';
    }
    if (typeof showToast === 'function') {
      showToast(message, 'error');
    } else {
      alert(message);
    }
  }
}

async function handleLogout() {
  clearAdmin298Session();
  pendingAdmin298Password = '';
  try {
    if (typeof auth !== 'undefined' && auth) {
      await auth.signOut();
    }
  } catch (err) {
    console.error('Lỗi đăng xuất:', err);
  }
  if (typeof currentUser !== 'undefined') {
    currentUser = null;
  }
  window.currentUser = null;
  if (typeof updateAuthUI === 'function') {
    updateAuthUI();
  }
  if (typeof renderAll === 'function') {
    renderAll();
  }
}

window.openAdmin298RoleModal = openAdmin298RoleModal;
window.closeAdmin298RoleModal = closeAdmin298RoleModal;
window.confirmAdmin298RoleSwitch = confirmAdmin298RoleSwitch;
window.handleLogin = handleLogin;
window.handleLogout = handleLogout;
window.getAdmin298Session = getAdmin298Session;
window.applyAdmin298SessionToState = applyAdmin298SessionToState;
