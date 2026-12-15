// ========================================
// API HELPER - Kavana Bimbingan Online
// ========================================

import {
    notifyRealtimeUpdate,
    emitRealtimeEvent,
    EVENT_PREFIX_MAP,
    REALTIME_EVENTS,
} from '@/lib/realtime';

export const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_BASE_URL
    || 'https://asia-southeast2-renzip-478811.cloudfunctions.net/kavana'
).replace(/\/$/, '');

const GET_CACHE_TTL = 30 * 1000;
const getRequestCache = new Map();
const inflightRequests = new Map();

// ========================================
// TOKEN MANAGEMENT
// ========================================

export function getToken() {
    if (typeof window === 'undefined') return null;
    return sessionStorage.getItem('authToken');
}

export function setToken(token) {
    sessionStorage.setItem('authToken', token);
}

export function clearToken() {
    sessionStorage.removeItem('authToken');
}

export function isLoggedIn() {
    return !!getToken();
}

function getCacheIdentity() {
    if (typeof window === 'undefined') return 'server';
    const userId = sessionStorage.getItem('userId') || 'anon';
    const role = sessionStorage.getItem('userRole') || 'public';
    return `${role}:${userId}`;
}

function buildRequestCacheKey(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const credentials = options.credentials === 'include' ? 'cookie' : 'stateless';
    return `${method}:${endpoint}:${credentials}:${getCacheIdentity()}`;
}

function clearExpiredRequestCache() {
    const currentTime = Date.now();
    for (const [key, entry] of getRequestCache.entries()) {
        if (entry.expiresAt <= currentTime) {
            getRequestCache.delete(key);
        }
    }
}

export function invalidateApiCache(prefixes = [], options = {}) {
    if (!Array.isArray(prefixes) || prefixes.length === 0) return;
    const shouldBroadcast = options.broadcast !== false;

    for (const key of getRequestCache.keys()) {
        if (prefixes.some((prefix) => key.includes(prefix))) {
            getRequestCache.delete(key);
        }
    }

    for (const key of inflightRequests.keys()) {
        if (prefixes.some((prefix) => key.includes(prefix))) {
            inflightRequests.delete(key);
        }
    }

    if (shouldBroadcast && typeof window !== 'undefined') {
        notifyRealtimeUpdate(prefixes, { source: 'api-cache-invalidated' });
    }
}

/**
 * Trigger event realtime ber-tipe spesifik setelah mutasi sukses.
 * - Invalidasi cache lokal sesuai EVENT_PREFIX_MAP (tanpa broadcast ulang).
 * - Emit event ber-tipe yang dapat disubscribe per resource oleh halaman lain
 *   maupun lintas tab.
 */
function triggerMutationEvent(type, meta = {}) {
    const prefixes = EVENT_PREFIX_MAP[type] || [];
    if (prefixes.length > 0) {
        invalidateApiCache(prefixes, { broadcast: false });
    }
    emitRealtimeEvent(type, meta);
}

// ========================================
// BASE API REQUEST
// ========================================

/**
 * Generate a simple traceparent header for OpenTelemetry propagation.
 */
function generateTraceparent() {
    const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
    return `00-${hex(16)}-${hex(8)}-01`;
}

export async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const method = (options.method || 'GET').toUpperCase();
    const isGetRequest = method === 'GET';
    const cacheKey = buildRequestCacheKey(endpoint, options);
    const shouldUseCache = isGetRequest && !options.skipCache;

    // Only send credentials (cookies) when explicitly needed, to avoid
    // CORS issues with backends that use wildcard Access-Control-Allow-Origin
    const needsCredentials = options.credentials === 'include';

    const config = {
        ...(needsCredentials && { credentials: 'include' }),
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...(typeof crypto !== 'undefined' && crypto.getRandomValues && { traceparent: generateTraceparent() }),
            ...options.headers,
        },
        ...options,
    };

    // Remove Content-Type for FormData (let browser set it)
    if (options.body instanceof FormData) {
        delete config.headers['Content-Type'];
    }

    clearExpiredRequestCache();

    if (shouldUseCache) {
        const cached = getRequestCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.value;
        }

        if (inflightRequests.has(cacheKey)) {
            return inflightRequests.get(cacheKey);
        }
    }

    const requestPromise = (async () => {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const data = await response.json();

        if (!response.ok) {
            console.error(`API Error (${endpoint}):`, data);
            // Handle new standardized error format: { error: { code, message, request_id } }
            const errorMsg = data?.error?.message || data?.message || 'Request failed';
            const errorCode = data?.error?.code || data?.code || null;
            return {
                ok: false, error: errorMsg, code: errorCode, status: response.status,
                ...(data?.blokir_keluar && { details: data.blokir_keluar }),
            };
        }

        const result = { ok: true, data };
        if (shouldUseCache) {
            getRequestCache.set(cacheKey, {
                value: result,
                expiresAt: Date.now() + (options.cacheTtl ?? GET_CACHE_TTL),
            });
        }

        return result;
    } catch (err) {
        console.error(`API Error (${endpoint}):`, err);
        return { ok: false, error: err.message || 'Network error' };
    } finally {
        if (shouldUseCache) {
            inflightRequests.delete(cacheKey);
        }
    }
    })();

    if (shouldUseCache) {
        inflightRequests.set(cacheKey, requestPromise);
    }

    return requestPromise;
}

// ========================================
// AUTH API
// ========================================

export const authAPI = {
    login: async (email, password, turnstile_token) => {
        const result = await apiRequest('/api/auth/login', {
            method: 'POST',
            credentials: 'include',
            body: JSON.stringify({ email, password, turnstile_token }),
        });

        if (result.ok && result.data.token) {
            setToken(result.data.token);
            sessionStorage.setItem('userRole', result.data.role);
            sessionStorage.setItem('userId', result.data.user_id);
        }

        return result;
    },

    enrollDeveloperDevice: async (device_id, device_token) =>
        apiRequest('/api/auth/developer-device/enroll', {
            method: 'POST',
            credentials: 'include',
            body: JSON.stringify({ device_id, device_token }),
        }),

    register: async (data) => {
        return apiRequest('/api/auth/register/mahasiswa', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    getProfile: () => apiRequest('/api/auth/profile'),

    updateProfile: (data) =>
        apiRequest('/api/auth/profile', {
            method: 'PATCH',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.PROFILE_UPDATED);
            return result;
        }),

    changePassword: (oldPassword, newPassword) =>
        apiRequest('/api/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
        }),

    logout: async () => {
        try {
            await apiRequest('/api/auth/logout', { method: 'POST' });
        } catch (_) { /* ignore - clear local state regardless */ }
        triggerMutationEvent(REALTIME_EVENTS.AUTH_LOGOUT);
        clearToken();
        sessionStorage.clear();
    },

    // Session-based endpoints (Better Auth) — need credentials for cookies
    getSession: () => apiRequest('/api/auth/session', { credentials: 'include' }),
    getMe: () => apiRequest('/api/auth/me'),
    refreshSession: () => apiRequest('/api/auth/refresh', { method: 'POST', credentials: 'include' }),

    requestOTP: (email, type = 'reset_password') =>
        apiRequest('/api/auth/request-otp', {
            method: 'POST',
            body: JSON.stringify({ email, type }),
        }),

    verifyOTP: (email, otp, type = 'reset_password') =>
        apiRequest('/api/auth/verify-otp', {
            method: 'POST',
            body: JSON.stringify({ email, otp, type }),
        }),

    resetPassword: (reset_token, new_password) =>
        apiRequest('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ reset_token, new_password }),
        }),

    requestRegisterOTP: (data) =>
        apiRequest('/api/auth/request-register-otp', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    verifyRegisterOTP: (email, otp) =>
        apiRequest('/api/auth/verify-register-otp', {
            method: 'POST',
            body: JSON.stringify({ email, otp }),
        }),
};

export const developerAPI = {
    getProfile: () => apiRequest('/api/developer/profile'),
    getHealth: () => apiRequest('/api/developer/health'),
    getSystemConfig: () => apiRequest('/api/developer/system/config'),
    getAuditLogs: (limit = 100) => apiRequest(`/api/developer/audit-logs?limit=${limit}`),
    getAuthLogs: (limit = 100) => apiRequest(`/api/developer/auth-logs?limit=${limit}`),
    getAuthTrackers: (limit = 100) => apiRequest(`/api/developer/auth-trackers?limit=${limit}`),
    getDevices: () => apiRequest('/api/developer/devices'),
    revokeDevice: (id) => apiRequest(`/api/developer/devices/${id}/revoke`, { method: 'POST' }),
    getRedisKeys: (pattern = 'kavana:*') => apiRequest(`/api/developer/redis/keys?pattern=${encodeURIComponent(pattern)}`),
    clearCache: (payload) => apiRequest('/api/developer/redis/cache', {
        method: 'DELETE',
        body: JSON.stringify(payload),
    }),
    getPermissionMatrix: () => apiRequest('/api/developer/permissions/matrix'),
    runSyntheticTests: () => apiRequest('/api/developer/tests/synthetic', { method: 'POST' }),
};

// ========================================
// MAHASISWA API
// ========================================

async function ubahUndangan(path, method, body) {
    const result = await apiRequest(`/api/mahasiswa/kelompok${path}`, {
        method,
        ...(body && { body: JSON.stringify(body) }),
    });
    if (result.ok) triggerMutationEvent(REALTIME_EVENTS.KELOMPOK_CHANGED);
    return result;
}

export const mahasiswaAPI = {
    getProfile: () => apiRequest('/api/mahasiswa/profile'),

    setTrack: (track, partnerNpm = null) =>
        apiRequest('/api/mahasiswa/track', {
            method: 'PATCH',
            body: JSON.stringify({ track, partner_npm: partnerNpm }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.TRACK_CHANGED);
            return result;
        }),

    getProposalStatus: () => apiRequest('/api/mahasiswa/profile'),

    submitProposal: (data) =>
        apiRequest('/api/mahasiswa/proposal', {
            method: 'POST',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.PROPOSAL_SUBMITTED);
            return result;
        }),

    getMyBimbingan: () => apiRequest('/api/mahasiswa/bimbingan'),
    submitBimbinganRevision: (id, file_url, catatan) =>
        apiRequest(`/api/mahasiswa/bimbingan/${encodeURIComponent(id)}/revisi`, {
            method: 'POST',
            body: JSON.stringify({ file_url, catatan }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.BIMBINGAN_CREATED);
            return result;
        }),

    createBimbingan: (data) =>
        apiRequest('/api/mahasiswa/bimbingan', {
            method: 'POST',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.BIMBINGAN_CREATED);
            return result;
        }),

    submitLaporan: (data) =>
        apiRequest('/api/mahasiswa/laporan', {
            method: 'POST',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.LAPORAN_SUBMITTED);
            return result;
        }),

    createKelompok: (nama, enrollment_id) =>
        apiRequest('/api/mahasiswa/kelompok', {
            method: 'POST',
            body: JSON.stringify({ nama, enrollment_id }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.KELOMPOK_CHANGED);
            return result;
        }),

    joinKelompok: (kelompok_id, enrollment_id) =>
        apiRequest('/api/mahasiswa/kelompok/permohonan', {
            method: 'POST',
            body: JSON.stringify({ kelompok_id, enrollment_id }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.KELOMPOK_CHANGED);
            return result;
        }),

    lanjutSendiri: (enrollment_id) => ubahUndangan('', 'POST', { sendiri: true, enrollment_id }),
    aturKunciKelompok: (terkunci, enrollment_id) => ubahUndangan('/kunci', 'PATCH', { terkunci, enrollment_id }),
    keluarkanAnggotaKelompok: (id, enrollment_id) => ubahUndangan(`/anggota/${encodeURIComponent(id)}`, 'DELETE', { enrollment_id }),
    getMyKelompok: (enrollmentId) => apiRequest(
        '/api/mahasiswa/kelompok' + (enrollmentId ? `?enrollment_id=${encodeURIComponent(enrollmentId)}` : ''),
        { skipCache: true },
    ),
    getUndanganKelompok: () => apiRequest('/api/mahasiswa/kelompok/undangan', { skipCache: true }),
    undangKelompok: (npm, enrollment_id) => ubahUndangan('/undang', 'POST', { npm, enrollment_id }),
    terimaUndangan: (id) => ubahUndangan(`/undangan/${encodeURIComponent(id)}/terima`, 'POST', {}),
    tolakUndangan: (id) => ubahUndangan(`/undangan/${encodeURIComponent(id)}/tolak`, 'POST', {}),
    batalkanUndangan: (id) => ubahUndangan(`/undangan/${encodeURIComponent(id)}`, 'DELETE'),
    keluarKelompok: (enrollment_id) => ubahUndangan('/leave', 'POST', { enrollment_id }),
    getAvailableKelompok: (enrollmentId) => apiRequest(
        '/api/mahasiswa/kelompok/available' + (enrollmentId ? `?enrollment_id=${encodeURIComponent(enrollmentId)}` : ''),
    ),
    getPeriodeAktif: () => apiRequest('/api/mahasiswa/periode-aktif'),
    getDosenList: () => apiRequest('/api/mahasiswa/dosen/list'),
    getMyLaporan: () => apiRequest('/api/mahasiswa/laporan'),
    getMySidang: () => apiRequest('/api/mahasiswa/sidang'),

    getMyRevisi: () => apiRequest('/api/mahasiswa/revisi-sidang'),
    submitRevisi: (data) =>
        apiRequest('/api/mahasiswa/revisi-sidang', {
            method: 'POST',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.REVISI_SUBMITTED);
            return result;
        }),

    exportBimbingan: async () => {
        const fmt = 'pdf';
        const token = getToken();
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/mahasiswa/bimbingan/export?format=${fmt}`,
                {
                    headers: {
                        ...(token && { Authorization: `Bearer ${token}` }),
                    },
                }
            );

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                const errorMsg = err?.error?.message || err?.message || 'Gagal mengunduh file';
                return { ok: false, error: errorMsg, status: response.status };
            }

            const blob = await response.blob();
            const cd = response.headers.get('Content-Disposition') || '';
            const match = cd.match(/filename="?([^";]+)"?/i);
            const filename = match ? match[1] : `formulir-bimbingan.${fmt}`;

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);

            return { ok: true };
        } catch (err) {
            console.error('Export bimbingan error:', err);
            return { ok: false, error: err.message || 'Network error' };
        }
    },
};

// ========================================
// DOSEN API
// ========================================

export const dosenAPI = {
    getProfile: () => apiRequest('/api/dosen/profile'),
    getStats: () => apiRequest('/api/dosen/stats'),
    getMahasiswaBimbingan: () => apiRequest('/api/dosen/mahasiswa'),
    getBimbinganList: () => apiRequest('/api/dosen/bimbingan'),

    approveBimbingan: (id, status, catatan) =>
        apiRequest(`/api/dosen/bimbingan/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, catatan }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.BIMBINGAN_APPROVED);
            return result;
        }),

    getLaporanList: () => apiRequest('/api/dosen/laporan'),

    // Tanda tangan QR per sesi bimbingan
    getBimbinganSignature: (id) => apiRequest(`/api/dosen/bimbingan/${id}/signature`),

    // Revisi pasca sidang
    getRevisiList: () => apiRequest('/api/dosen/revisi-sidang'),
    reviewRevisi: (id, payload) =>
        apiRequest(`/api/dosen/revisi-sidang/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.REVISI_REVIEWED);
            return result;
        }),

    approveLaporan: (laporanId, status, note = '') =>
        apiRequest(`/api/dosen/laporan/${laporanId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                status,
                ...(note ? { note } : {}),
            }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.LAPORAN_APPROVED);
            return result;
        }),
};

// ========================================
// KOORDINATOR API
// ========================================

export const koordinatorAPI = {
    getProfile: () => apiRequest('/api/koordinator/profile'),
    getStats: () => apiRequest('/api/koordinator/stats'),
    getPendingProposals: () => apiRequest('/api/koordinator/proposal/pending'),

    validateProposal: (mahasiswaId, status, catatan, enrollmentId) =>
        apiRequest('/api/koordinator/proposal/validate', {
            method: 'PATCH',
            body: JSON.stringify({ mahasiswa_id: mahasiswaId, status, catatan, enrollment_id: enrollmentId || null }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.PROPOSAL_VALIDATED);
            return result;
        }),

    getMahasiswaList: (options = {}) => {
        const grouped = options.grouped !== false;
        return apiRequest(`/api/koordinator/mahasiswa${grouped ? '' : '?grouped=false'}`);
    },
    getDosenList: () => apiRequest('/api/koordinator/dosen'),

    assignDosen: (mahasiswaId, dosenId, dosenId2, enrollmentId) =>
        apiRequest('/api/koordinator/assign-dosen', {
            method: 'POST',
            body: JSON.stringify({
                mahasiswa_id: mahasiswaId,
                dosen_id: dosenId,
                dosen_id_2: dosenId2 || null,
                enrollment_id: enrollmentId || null,
            }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.DOSEN_ASSIGNED);
            return result;
        }),

    getSidangCandidates: () => apiRequest('/api/koordinator/sidang/kandidat', { skipCache: true }),

    scheduleSidang: (data) =>
        apiRequest('/api/koordinator/sidang/schedule', {
            method: 'POST',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.SIDANG_SCHEDULED);
            return result;
        }),

    getJadwalList: () => apiRequest('/api/koordinator/jadwal'),
    getJadwalActive: () => apiRequest('/api/koordinator/jadwal/active'),

    createJadwal: (data) =>
        apiRequest('/api/koordinator/jadwal', {
            method: 'POST',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.PERIODE_UPDATED);
            return result;
        }),

    updateJadwal: (id, data) =>
        apiRequest(`/api/koordinator/jadwal/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.PERIODE_UPDATED);
            return result;
        }),

    completeJadwal: (id) =>
        apiRequest(`/api/koordinator/jadwal/${id}/complete`, {
            method: 'POST',
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.PERIODE_UPDATED);
            return result;
        }),

    getMySemester: () => apiRequest('/api/koordinator/my-semester'),

    // Revisi pasca sidang (monitoring)
    getRevisiMonitoring: () => apiRequest('/api/koordinator/revisi-sidang'),
    setHasilSidang: (id, payload) =>
        apiRequest(`/api/sidang/${id}/hasil`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.SIDANG_HASIL_UPDATED);
            return result;
        }),
    getAllMahasiswa: (options = {}) => {
        const grouped = options.grouped !== false;
        return apiRequest(`/api/koordinator/mahasiswa${grouped ? '' : '?grouped=false'}`);
    },
    getAllSidang: () => apiRequest('/api/koordinator/sidang', { skipCache: true }),
    getPengujiList: () => apiRequest('/api/koordinator/penguji'),
};

// ========================================
// PENGUJI API
// ========================================

export const pengujiAPI = {
    getProfile: () => apiRequest('/api/dosen/profile'),
    getStats: () => apiRequest('/api/dosen/stats'),
    getSidangList: async () => {
        const primary = await apiRequest('/api/penguji/sidang');
        if (primary.ok) return primary;
        return apiRequest('/api/koordinator/sidang');
    },
    setHasilSidang: (id, payload) =>
        apiRequest(`/api/sidang/${id}/hasil`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.SIDANG_HASIL_UPDATED);
            return result;
        }),
};

// ========================================
// KAPRODI API
// ========================================

export const kaprodiAPI = {
    getProfile: () => apiRequest('/api/kaprodi/profile'),
    getStats: () => apiRequest('/api/kaprodi/stats'),
    getRecentActivities: () => apiRequest('/api/kaprodi/activities'),
    getMahasiswaList: (options = {}) => {
        const grouped = options.grouped !== false;
        return apiRequest(`/api/kaprodi/mahasiswa${grouped ? '' : '?grouped=false'}`);
    },
    getDosenList: () => apiRequest('/api/kaprodi/dosen'),
    getKoordinatorList: () => apiRequest('/api/kaprodi/koordinator'),

    assignKoordinatorSemester: (koordinator_id, semesters) =>
        apiRequest('/api/kaprodi/koordinator/assign-semester', {
            method: 'POST',
            body: JSON.stringify({ koordinator_id, semesters }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.KOORDINATOR_ASSIGNED);
            return result;
        }),

    unassignKoordinatorSemester: (koordinator_id, semesters = []) =>
        apiRequest('/api/kaprodi/koordinator/unassign-semester', {
            method: 'POST',
            body: JSON.stringify({ koordinator_id, semesters }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.KOORDINATOR_ASSIGNED);
            return result;
        }),

    setMahasiswaRepeatStatus: (payload) =>
        apiRequest('/api/kaprodi/mahasiswa/repeat-status', {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.MAHASISWA_REPEAT_UPDATED);
            return result;
        }),

    convertMahasiswaTrack: (payload) =>
        apiRequest('/api/kaprodi/mahasiswa/konversi-track', {
            method: 'POST',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.MAHASISWA_REPEAT_UPDATED);
            return result;
        }),
};

// ========================================
// ADMIN API
// ========================================

export const adminAPI = {
    getProfile: () => apiRequest('/api/admin/profile'),
    getStats: () => apiRequest('/api/admin/stats'),
    getRecentActivity: () => apiRequest('/api/admin/activity'),
    getAuditLogs: (params = {}) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                query.set(key, value);
            }
        });
        const suffix = query.toString() ? `?${query.toString()}` : '';
        return apiRequest(`/api/admin/audit-logs${suffix}`);
    },
    getAllUsers: () => apiRequest('/api/admin/users'),

    updateUserStatus: (userId, role, isActive) =>
        apiRequest(`/api/admin/users/${userId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ role, is_active: isActive }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.ADMIN_USER_UPDATED);
            return result;
        }),

    updateUserProfile: (userId, payload) =>
        apiRequest(`/api/admin/users/${userId}/profile`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.ADMIN_USER_UPDATED);
            return result;
        }),

    resetUserPassword: (userId, payload) =>
        apiRequest(`/api/admin/users/${userId}/password`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.ADMIN_AUDIT_TOUCHED);
            return result;
        }),

    deleteUser: (userId, role) =>
        apiRequest(`/api/admin/users/${userId}`, {
            method: 'DELETE',
            body: JSON.stringify({ role }),
        }).then((result) => {
            if (result.ok) triggerMutationEvent(REALTIME_EVENTS.ADMIN_USER_UPDATED);
            return result;
        }),

    getAllDosen: () => apiRequest('/api/admin/dosen'),

    createDosen: (data) =>
        apiRequest('/api/admin/dosen', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    getAllMahasiswa: () => apiRequest('/api/admin/mahasiswa'),
    getSystemReport: () => apiRequest('/api/admin/report'),
};

// ========================================
// NOTIFICATION API
// ========================================

export const SUPPORT_TICKET_ENDPOINT = '/api/support/tickets';

export const supportAPI = {
    list: (filter, page) => apiRequest(
        `${SUPPORT_TICKET_ENDPOINT}?${new URLSearchParams({ filter, page })}`, { skipCache: true }
    ),
    detail: (id) => apiRequest(`${SUPPORT_TICKET_ENDPOINT}/${encodeURIComponent(id)}`, { skipCache: true }),
    create: (body) => apiRequest(SUPPORT_TICKET_ENDPOINT, { method: 'POST', body: JSON.stringify(body) }),
    act: (id, body) => apiRequest(`${SUPPORT_TICKET_ENDPOINT}/${encodeURIComponent(id)}/actions`, {
        method: 'POST', body: JSON.stringify(body),
    }),
};

export const notificationAPI = {
    getStats: async () => {
        const result = await apiRequest('/api/notifications/stats');
        if (result.ok) return result;

        // Backward-compat fallback for older backend route style.
        return apiRequest('/api/notifications');
    },
    getAll: (params = {}) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                query.set(key, value);
            }
        });
        const suffix = query.toString() ? `?${query.toString()}` : '';
        return apiRequest(`/api/notifications${suffix}`, { skipCache: true });
    },
    markRead: (id) =>
        apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' }).then((result) => {
            if (result.ok) invalidateApiCache(['/api/notifications']);
            return result;
        }),
    markAllRead: () =>
        apiRequest('/api/notifications/read-all', { method: 'PATCH' }).then((result) => {
            if (result.ok) invalidateApiCache(['/api/notifications']);
            return result;
        }),
};

// ========================================
// UPLOAD API
// ========================================

export const uploadAPI = {
    uploadProfile: async (file) => {
        const formData = new FormData();
        formData.append('image', file);

        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/api/profile/upload`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });

        const data = await response.json();
        return { ok: response.ok, data };
    },
};
