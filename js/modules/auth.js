import { updateState, saveActiveUserPersonalData } from '../services/store.js?v=20261229c';

/**
 * Phiên làm việc gắn trực tiếp với Firebase Auth (Google Sign-In).
 */
export function clearLocalSession() {
  updateState((st) => {
    saveActiveUserPersonalData(st);
    st.currentUserId = null;
    st.currentRole = 'guest';
    st.currentUserName = 'Khách';
    st.photoURL = '';
    st.authProvider = null;
    st.vipExpiresAt = null;
    st.ownerUpgraded = false;
    st.ownerPlaceId = '';
    st.history = [];
    st.favorites = [];
  });
}
