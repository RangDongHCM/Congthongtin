/* ============================================================================
   app-core.js - Khởi tạo Firebase, cấu hình chung & đồng bộ phiên Auth (v2.6)
   ============================================================================ */

const FIREBASE_CONFIG = window.FIREBASE_CONFIG || {
  	apiKey: "AIzaSyCpVd_q4b5lHMIVF2uQM63V3Prk6-2oxK0",
    authDomain: "webloprangdong.firebaseapp.com",
    projectId: "webloprangdong",
    storageBucket: "webloprangdong.firebasestorage.app",
    messagingSenderId: "126424286189",
    appId: "1:126424286189:web:4e219ac690007295afdde4",
    measurementId: "G-8HCFH1C35B"
};

let app;
let auth;
let db;
let secondaryAuthInstance = null;
let currentUser = null;
let CURRENT_CLASS_ID = '';

function initFirebaseCore() {
  if (typeof firebase === 'undefined') {
    console.error('Firebase SDK chưa được tải trên trang.');
    return;
  }

  if (!firebase.apps || firebase.apps.length === 0) {
    app = firebase.initializeApp(FIREBASE_CONFIG);
  } else {
    app = firebase.app();
  }

  auth = firebase.auth();
  db = firebase.firestore();

  if (typeof auth.setPersistence === 'function' && firebase.auth?.Auth?.Persistence?.LOCAL) {
    auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch((err) => {
      console.warn('Cảnh báo khi đặt LOCAL persistence:', err);
    });
  }

  const urlParams = new URLSearchParams(window.location.search);
  CURRENT_CLASS_ID = (urlParams.get('lop') || '').trim();
  window.CURRENT_CLASS_ID = CURRENT_CLASS_ID;
}

function getSecondaryAuth() {
  if (typeof firebase === 'undefined') return null;
  if (secondaryAuthInstance) return secondaryAuthInstance;

  const existingSecondary = (firebase.apps || []).find((a) => a.name === 'SecondaryProvisioningApp');
  const secondaryApp = existingSecondary || firebase.initializeApp(FIREBASE_CONFIG, 'SecondaryProvisioningApp');
  secondaryAuthInstance = secondaryApp.auth();
  return secondaryAuthInstance;
}

function bindAuthStateListener() {
  if (!auth || typeof auth.onAuthStateChanged !== 'function') return;

  auth.onAuthStateChanged((user) => {
    if (!user) {
      currentUser = null;
      window.currentUser = null;
      if (typeof updateAuthUI === 'function') {
        updateAuthUI();
      }
      if (typeof renderAll === 'function') {
        renderAll();
      }
      return;
    }

    const email = (user.email || '').toLowerCase();
    const savedAdmin298 = typeof window.getAdmin298Session === 'function'
      ? window.getAdmin298Session()
      : null;

    if (email === 'admin298@rangdong.edu.vn') {
      const activeSession = savedAdmin298 || {
        isAdmin298: true,
        isSuperAdmin: true,
        isBGH: true,
        role: 'BGH',
        roleLabel: 'Ban Giám Hiệu (Toàn quyền Admin298)',
        classId: CURRENT_CLASS_ID
      };

      currentUser = {
        uid: user.uid,
        email: user.email,
        username: 'admin298',
        displayName: `Admin298 (${activeSession.roleLabel || activeSession.role || 'BGH'})`,
        role: activeSession.role || 'BGH',
        classId: activeSession.classId || CURRENT_CLASS_ID,
        studentCode: activeSession.studentCode || '',
        studentName: activeSession.studentName || '',
        isAdmin298: true,
        isSuperAdmin: true,
        isBGH: true,
        simulatedRole: activeSession.role || 'BGH'
      };
      window.currentUser = currentUser;
    } else {
      const isBghAccount = email === 'bgh@rangdong.edu.vn';
      currentUser = {
        uid: user.uid,
        email: user.email,
        username: email.split('@')[0] || '',
        displayName: user.displayName || user.email,
        role: isBghAccount ? 'BGH' : 'USER',
        classId: CURRENT_CLASS_ID,
        isAdmin298: false,
        isSuperAdmin: isBghAccount,
        isBGH: isBghAccount
      };
      window.currentUser = currentUser;
    }

    if (typeof updateAuthUI === 'function') {
      updateAuthUI();
    }
    if (typeof renderAll === 'function') {
      renderAll();
    }
  });
}

initFirebaseCore();
bindAuthStateListener();

window.getSecondaryAuth = getSecondaryAuth;
window.initFirebaseCore = initFirebaseCore;
