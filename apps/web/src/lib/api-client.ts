import {
  AdminDashboardDto,
  ApiResponse,
  AuthUser,
  ContactFormInput,
  CreateSalonInput,
  CreateWorkerInput,
  LoginInput,
  PaginationMeta,
  PublicRegisterInput,
  SalonDto,
  UpdateProfileInput,
  UpdateSalonInput,
  UpdateWorkerInput,
  UserRole,
  VerificationStatus,
  WorkerProfileDto,
} from '@stylehub/shared';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export class ApiClientError extends Error {
  statusCode: number;
  details?: string | string[];

  constructor(message: string, statusCode: number, details?: string | string[]) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

async function attemptRefreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (!response.ok) {
          inMemoryAccessToken = null;
          return null;
        }
        const json = (await response.json()) as ApiResponse<{
          accessToken: string;
          user: AuthUser;
        }>;
        inMemoryAccessToken = json.data.accessToken;
        return inMemoryAccessToken;
      } catch {
        inMemoryAccessToken = null;
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAccessToken) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retryOn401 && !endpoint.startsWith('/auth/login')) {
    const newToken = await attemptRefreshToken();
    if (newToken) {
      return request<T>(endpoint, options, false);
    }
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const msg = Array.isArray(payload?.message)
      ? payload.message[0]
      : payload?.message || 'An unexpected error occurred';
    throw new ApiClientError(msg, response.status, payload?.message);
  }

  return payload as ApiResponse<T>;
}

export interface AuthSessionPayload {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export const apiClient = {
  auth: {
    register: (data: PublicRegisterInput) =>
      request<AuthSessionPayload>(
        '/auth/register',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
    login: (data: LoginInput) =>
      request<AuthSessionPayload>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
    refresh: () =>
      request<AuthSessionPayload>('/auth/refresh', { method: 'POST', body: '{}' }, false),
    logout: () =>
      request<{ loggedOut: boolean }>('/auth/logout', { method: 'POST', body: '{}' }, false),
    me: () =>
      request<
        AuthUser & {
          workerProfile?: WorkerProfileDto | null;
          ownedSalons?: Pick<SalonDto, 'id' | 'name' | 'verificationStatus' | 'city'>[];
        }
      >('/auth/me'),
  },

  users: {
    getProfile: () => request<AuthUser>('/users/profile'),
    updateProfile: (data: UpdateProfileInput) =>
      request<AuthUser>('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  salons: {
    create: (data: CreateSalonInput) =>
      request<SalonDto>('/salons', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getMySalons: (page = 1, limit = 10) =>
      request<SalonDto[]>(`/salons/my?page=${page}&limit=${limit}`),
    getById: (id: string) => request<SalonDto>(`/salons/${id}`),
    update: (id: string, data: UpdateSalonInput) =>
      request<SalonDto>(`/salons/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  workers: {
    create: (data: CreateWorkerInput) =>
      request<WorkerProfileDto>('/workers', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getMySalonForOwner: (params?: { salonId?: string; page?: number; search?: string }) => {
      const qs = new URLSearchParams();
      if (params?.salonId) qs.set('salonId', params.salonId);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.search) qs.set('search', params.search);
      return request<WorkerProfileDto[]>(`/workers/my-salon?${qs.toString()}`);
    },
    getMySalonForWorker: () =>
      request<{ worker: WorkerProfileDto; salon: SalonDto }>('/workers/my-salon'),
    update: (id: string, data: UpdateWorkerInput) =>
      request<WorkerProfileDto>(`/workers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  admin: {
    getDashboard: () => request<AdminDashboardDto>('/admin/dashboard'),
    getSalons: (params?: {
      status?: VerificationStatus | '';
      search?: string;
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set('status', params.status);
      if (params?.search) qs.set('search', params.search);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      return request<SalonDto[]>(`/admin/salons?${qs.toString()}`) as Promise<
        ApiResponse<SalonDto[]> & { meta: PaginationMeta }
      >;
    },
    getUsers: (params?: {
      role?: UserRole | '';
      search?: string;
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.role) qs.set('role', params.role);
      if (params?.search) qs.set('search', params.search);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      return request<AuthUser[]>(`/admin/users?${qs.toString()}`) as Promise<
        ApiResponse<AuthUser[]> & { meta: PaginationMeta }
      >;
    },
    approveSalon: (id: string) =>
      request<SalonDto>(`/admin/salons/${id}/approve`, { method: 'PATCH' }),
    rejectSalon: (id: string, reason: string) =>
      request<SalonDto>(`/admin/salons/${id}/reject`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      }),
    suspendSalon: (id: string, reason?: string) =>
      request<SalonDto>(`/admin/salons/${id}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      }),
    toggleUserStatus: (id: string, isActive: boolean) =>
      request<AuthUser>(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),
  },

  uploads: {
    uploadImage: async (
      file: File,
      folder: 'avatars' | 'salons/logos' | 'salons/covers' = 'avatars',
    ) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ url: string; publicId: string }>(
        `/uploads/image?folder=${encodeURIComponent(folder)}`,
        {
          method: 'POST',
          body: formData,
        },
      );
    },
  },

  contact: {
    submit: (data: ContactFormInput) =>
      request<{ id: string; createdAt: string }>(
        '/contact',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
  },
};
