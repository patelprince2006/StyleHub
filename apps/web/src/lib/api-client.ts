import {
  AddToCartInput,
  AdminDashboardDto,
  AiChatRequestInput,
  AIChatDto,
  AIChatMessageDto,
  AIStudioCapabilitiesDto,
  AIStyleResultDto,
  ApiResponse,
  AssignServiceWorkersInput,
  AssignWorkerServicesInput,
  AuthUser,
  BookingDto,
  BookingStatus,
  BuyNowProductInput,
  CancelBookingInput,
  CartItemDto,
  ContactFormInput,
  CreateBookingInput,
  CreateReviewInput,
  CreateSalonHolidayInput,
  CreateSalonInput,
  CreateServiceInput,
  CreateWorkerInput,
  CreateWorkerLeaveInput,
  FaceAnalysisDto,
  FavoriteSalonDto,
  ForgotPasswordInput,
  HairstyleDto,
  HairstyleRecommendationItemDto,
  LoginInput,
  NotificationDto,
  OwnerBookingOverviewDto,
  PaginationMeta,
  ProductDto,
  ProductOrderDto,
  PublicRegisterInput,
  RecommendHairstylesInput,
  RecommendSalonsInput,
  RegisterDeviceTokenInput,
  RejectBookingInput,
  RescheduleBookingInput,
  ResendVerificationInput,
  ResetPasswordInput,
  ReviewDto,
  SalonAvailabilityResponseDto,
  SalonDto,
  SalonHolidayDto,
  SaveAiStyleResultInput,
  ServiceDto,
  SmartSalonRecommendationDto,
  TryOnJobDto,
  UpdateCartItemInput,
  UpdateFaceAnalysisInput,
  UpdateProfileInput,
  UpdateSalonInput,
  UpdateSalonStatusInput,
  UpdateServiceInput,
  UpdateWorkerInput,
  UpdateWorkerScheduleInput,
  UserRole,
  VerificationStatus,
  VerifyEmailInput,
  WorkerLeaveDto,
  WorkerProfileDto,
  WorkerScheduleDto,
} from '@stylehub/shared';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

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

const SESSION_HINT_COOKIE = 'stylehub_session_hint';
const SESSION_HINT_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export function hasSessionHint(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie
    .split(';')
    .some((part) => part.trim() === `${SESSION_HINT_COOKIE}=1`);
}

export function setSessionHint(active: boolean) {
  if (typeof document === 'undefined') return;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  if (active) {
    document.cookie = `${SESSION_HINT_COOKIE}=1; Path=/; Max-Age=${SESSION_HINT_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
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

export async function attemptRefreshToken(): Promise<string | null> {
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
          setSessionHint(false);
          return null;
        }
        const json = (await response.json()) as ApiResponse<{
          accessToken: string;
          user: AuthUser;
        }>;
        inMemoryAccessToken = json.data.accessToken;
        setSessionHint(true);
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

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiClientError(
      `Cannot connect to StyleHub API server (${API_BASE_URL}). Please ensure the backend server and PostgreSQL database are running.`,
      503,
    );
  }

  if (response.status === 401 && retryOn401 && !endpoint.startsWith('/auth/login')) {
    const newToken = await attemptRefreshToken();
    if (newToken) {
      return request<T>(endpoint, options, false);
    }
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const msg = Array.isArray(payload?.message)
      ? payload.message.join(' • ')
      : payload?.message || `Request failed with status ${response.status}`;
    throw new ApiClientError(msg, response.status, payload?.message);
  }

  return payload as ApiResponse<T>;
}

export interface AuthSessionPayload {
  user: AuthUser;
  accessToken: string;
}

export interface DiscoverSalonsParams {
  search?: string;
  city?: string;
  category?: string;
  genderFocus?: string;
  minRating?: number;
  maxPrice?: number;
  openNow?: boolean;
  availableNow?: boolean;
  haircutSpecialist?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: 'nearest' | 'rating' | 'price' | 'popular';
  page?: number;
  limit?: number;
}

type Program = {
  enabled: boolean;
  spend: number;
  earn: number;
  redeem: number;
  discount: number;
  firstBonus: number;
  expiryDays: number;
  tiers: { name: string; threshold: number }[];
};
export type PortfolioPhoto = {
  id: string;
  title: string;
  description: string;
  photo: string;
  before: string | null;
  tags: string[];
  category: string;
};
type Plan = {
  id: string;
  name: string;
  pricePaise: number;
  credits: number;
  validityDays: number;
  discountPercent: number;
  active: boolean;
  services: { name: string }[];
};
export const apiClient = {
  promotions: () =>
    request<
      Array<{
        id: string;
        salonId: string;
        salon: { name: string };
        code: string;
        percent: boolean;
        value: number;
        minimum: number;
        maximum: number;
        firstOnly: boolean;
        membersOnly: boolean;
        services: { name: string }[];
      }>
    >('/coupons/discover/current'),
  business: () =>
    request<{
      metrics: Record<string, number>;
      campaigns: {
        id: string;
        code: string;
        active: boolean;
        salon: { name: string };
        _count: { uses: number };
      }[];
      activity: { id: string; description: string; createdAt: string }[];
    }>('/admin/business'),
  disableCampaign: (id: string) =>
    request('/admin/campaigns/' + id + '/disable', { method: 'PATCH' }),
  tickets: (page: number, salonId?: string) =>
    request<{
      tickets: {
        id: string;
        category: string;
        status: string;
        priority: string;
        escalated: boolean;
        salon: { name: string };
        assignee: { name: string } | null;
        messages: {
          id: string;
          body: string;
          hasAttachment: boolean;
          createdAt: string;
          author: { name: string; role: string };
        }[];
      }[];
      counts: { status: string; _count: { _all: number } }[];
    }>('/support?page=' + page + (salonId ? '&salonId=' + salonId : '')),
  ticketAttachment: (messageId: string) =>
    request<{ url: string }>(`/support/messages/${encodeURIComponent(messageId)}/attachment`),
  sendTicket: (id: string | undefined, body: unknown) =>
    request('/support' + (id ? '/' + id : ''), { method: 'POST', body: JSON.stringify(body) }),
  analytics: (id: string, filters: Record<string, string>) =>
    request<{
      workers: { id: string; name: string }[];
      services: { id: string; name: string }[];
      totals: Record<string, number | null>;
      periods: number[];
      charts: Record<string, { name: string; value: number }[]>;
    }>('/analytics/' + id + '?' + new URLSearchParams(filters)),
  finance: (id: string, start: string, end: string) =>
    request<{
      appointments: number;
      products: number;
      discounts: number;
      captured: number;
      paidProducts: number;
      returned: number;
      netVerified: number;
      gross: number;
      net: number;
      pending: number;
      monthly: { month: string; net: number; costs: number; result: number }[];
      costs: number;
      estimated: number;
      expenses: { id: string; category: string; day: string; note: string; amount: string }[];
    }>('/finance/' + id + '?start=' + start + '&end=' + end),
  expense: (id: string, body: unknown) =>
    request('/finance/' + id, { method: 'POST', body: JSON.stringify(body) }),
  preferences: (id: string) =>
    request<{ marketing: boolean; birthday: string | null } | null>('/crm/' + id + '/preferences'),
  preferencesSave: (id: string, marketing: boolean, birthday: string | null) =>
    request('/crm/' + id + '/preferences', {
      method: 'PUT',
      body: JSON.stringify({ marketing, birthday }),
    }),
  engage: (id: string, data: Record<string, unknown>) =>
    request('/crm/' + id + '/engage', { method: 'POST', body: JSON.stringify(data) }),
  directory: (id: string, q: string, page: number) =>
    request<
      Array<{
        id: string;
        name: string;
        email: string;
        phone: string;
        marketing: boolean;
        birthday: boolean;
        member: string;
        value: number;
        service: string;
        stylist: string;
        points: number;
        last: string;
        segments: string[];
        products: { quantity: number; productNameSnapshot: string }[];
        history: { id: string; status: string; bookingDate: string; serviceNameSnapshot: string }[];
        reviews: { comment: string; rating: number }[];
        notifications: { id: string; title: string; message: string; createdAt: string }[];
      }>
    >('/crm/' + id + '?q=' + encodeURIComponent(q) + '&page=' + page),
  gallery: (id: string) =>
    request<
      Array<{
        id: string;
        specialization: string;
        experience: number;
        averageRating: number;
        user: { name: string };
        portfolio: PortfolioPhoto[];
        reviews: { id: string; comment: string; rating: number }[];
        _count: { bookings: number; savedBy: number };
      }>
    >('/portfolios/salon/' + id),
  publishPhoto: (body: unknown) =>
    request('/portfolios', { method: 'POST', body: JSON.stringify(body) }),
  removePhoto: (id: string) => request('/portfolios/' + id, { method: 'DELETE' }),
  saveStylist: (id: string, save: boolean) =>
    request('/portfolios/favorite/' + id, { method: 'PUT', body: JSON.stringify({ save }) }),
  coupons: (id: string) =>
    request<
      Array<{
        id: string;
        active: boolean;
        code: string;
        value: number;
        percent: boolean;
        _count: { uses: number };
        uses: {
          id: string;
          discount: string;
          booking: { bookingCode: string; priceSnapshot: number; status: string };
        }[];
      }>
    >('/coupons/' + id),
  saveCoupon: (id: string, body: Record<string, unknown>) =>
    request('/coupons/' + id, { body: JSON.stringify(body), method: 'PUT' }),
  toggleCoupon: (id: string, active: boolean) =>
    request('/coupons/' + id, { body: JSON.stringify({ active }), method: 'PATCH' }),
  applyCoupon: (id: string, code: string) =>
    request('/coupons/apply/' + id, { body: JSON.stringify({ code }), method: 'POST' }),
  plans: (id: string) =>
    request<{
      enabled: boolean;
      plans: Plan[];
      members: {
        id: string;
        status: string;
        customer: { name: string };
        plan: { name: string; pricePaise: number };
        startsAt: string;
        expiresAt: string;
      }[];
    }>('/memberships/plans/' + id),
  createPlan: (id: string, data: Record<string, unknown>) =>
    request('/memberships/plans/' + id, { method: 'POST', body: JSON.stringify(data) }),
  togglePlan: (id: string, active: boolean) =>
    request('/memberships/plans/' + id, { method: 'PATCH', body: JSON.stringify({ active }) }),
  productPayment: (id:string) => request<{ id: string; key: string; amount: number; order_id: string; currency: string }>('/memberships/products/'+id+'/order',{method:'POST'}),
  verifyProduct: (id:string,proof:unknown)=>request<{verified:boolean}>('/memberships/products/'+id+'/verify',{method:'POST',body:JSON.stringify(proof)}),
  cancelProduct: (id:string)=>request('/memberships/products/'+id+'/cancel',{method:'POST'}),
  orderPlan: (id: string) =>
    request<{ id: string; key: string; amount: number; order_id: string; currency: string }>(
      '/memberships/order/' + id,
      { method: 'POST', body: JSON.stringify({ requestId: crypto.randomUUID() }) },
    ),
  verifyPlan: (id: string, proof: unknown) =>
    request<{ verified: boolean }>('/memberships/verify/' + id, {
      method: 'POST',
      body: JSON.stringify(proof),
    }),
  minePlans: () =>
    request<
      {
        id: string;
        status: string;
        remaining: number;
        startsAt: string | null;
        expiresAt: string | null;
        plan: Plan & { salon: { name: string } };
        bookings: { id: string; serviceNameSnapshot: string; startTimeUtc: string }[];
      }[]
    >('/memberships/mine'),
  usePlan: (id: string, bookingId: string) =>
    request('/memberships/' + id + '/redeem', {
      method: 'POST',
      body: JSON.stringify({ bookingId }),
    }),

  program: (id: string) => request<Program | null>('/rewards/' + id),
  configure: (id: string, data: Record<string, unknown>) =>
    request('/rewards/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  redeem: (id: string) => request('/rewards/redeem/' + id, { method: 'POST' }),
  rewards: () =>
    request<
      Array<{
        program: Program & { salonId: string; salon: { name: string } };
        available: number;
        earned: number;
        redeemed: number;
        expiring: number;
        tier: string;
        next?: { name: string; threshold: number };
        bookings: { id: string; bookingDate: string; serviceNameSnapshot: string }[];
        history: { id: string; kind: string; points: number; createdAt: string }[];
      }>
    >('/rewards/mine'),
  queue: (id: string) =>
    request<{
      canPause: boolean;
      paused: boolean;
      open: boolean;
      services: { id: string; name: string }[];
      entries: {
        id: string;
        token: number;
        guest?: string;
        service: string;
        status: string;
        position: number | null;
        wait: number | null;
        workers: { id: string; name: string }[];
      }[];
    }>(`/queue/${id}`),
  queueAction: (id: string, input: Record<string, unknown>) =>
    request(`/queue/${id}`, { method: 'POST', body: JSON.stringify(input) }),
  queueHistory: () =>
    request<
      Array<{
        id: string;
        token: number;
        day: string;
        salonId: string;
        salon: { name: string };
        service: { name: string };
        status: string;
      }>
    >('/queue/history'),
  staffReport: (id: string, month: string) =>
    request<
      Array<{
        id: string;
        name: string;
        open: boolean;
        self: boolean;
        canReview: boolean;
        days: number;
        minutes: number;
        overtime: number;
        completed: number;
        total: number;
        repeat: number;
        rating: number;
        value: number;
        leaves: WorkerLeaveDto[];
        shifts: Array<{
          id: string;
          day: string;
          checkIn: string;
          checkOut: string | null;
          lateMinutes: number;
        }>;
      }>
    >(`/branches/${id}/staff?month=${encodeURIComponent(month)}`),
  clock: (id: string, action: 'in' | 'out') =>
    request(`/branches/${id}/staff/clock/${action}`, { method: 'POST' }),
  reviewLeave: (id: string, leave: string, decision: 'approve' | 'decline') =>
    request(`/branches/${id}/staff/leave/${leave}/${decision}`, { method: 'POST' }),
  operations: (id: string) =>
    request<{
      role: string;
      operationalStatus: string;
      staff: { id: string; user: { name: string }; permission: { role: string } | null }[];
      products: {
        id: string;
        name: string;
        stock: number;
        lowStock: number;
        volume: string | null;
        batches: {
          batch: string;
          quantity: number;
          cost: string;
          expires: string | null;
          supplier: { name: string };
        }[];
      }[];
      history: {
        id: string;
        product: { name: string };
        delta: number;
        reason: string;
        createdAt: string;
      }[];
    }>(`/branches/${id}/operations`),
  toggleBranch: (id: string, open: boolean) =>
    request(`/branches/${id}/open`, { method: 'PATCH', body: JSON.stringify({ open }) }),
  assignRole: (id: string, workerId: string, role: string) =>
    request(`/branches/${id}/role`, { method: 'PATCH', body: JSON.stringify({ workerId, role }) }),
  movement: (id: string, productId: string, body: unknown) =>
    request('/branches/' + id + '/inventory/' + productId, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  adjustStock: (id: string, productId: string, delta: number, reason: string) =>
    request(`/branches/${id}/stock`, {
      method: 'POST',
      body: JSON.stringify({ productId, delta, reason }),
    }),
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
    session: () =>
      request<{ hasSession: boolean }>('/auth/session', { method: 'GET' }, false),
    refresh: () =>
      request<AuthSessionPayload>('/auth/refresh', { method: 'POST', body: '{}' }, false),
    logout: () =>
      request<{ loggedOut: boolean }>('/auth/logout', { method: 'POST', body: '{}' }, false),
    forgotPassword: (data: ForgotPasswordInput) =>
      request<{ requested: boolean }>(
        '/auth/forgot-password',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
    resetPassword: (data: ResetPasswordInput) =>
      request<{ reset: boolean }>(
        '/auth/reset-password',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
    verifyEmail: (data: VerifyEmailInput) =>
      request<{ verified: boolean }>(
        '/auth/verify-email',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
    resendVerification: (data: ResendVerificationInput = {}) =>
      request<{ requested: boolean }>(
        '/auth/resend-verification',
        { method: 'POST', body: JSON.stringify(data) },
        false,
      ),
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
    discover: (params: DiscoverSalonsParams = {}) => {
      const qs = new URLSearchParams();
      if (params.search) qs.set('search', params.search);
      if (params.city) qs.set('city', params.city);
      if (params.category && params.category !== 'ALL') qs.set('category', params.category);
      if (params.genderFocus && params.genderFocus !== 'ALL')
        qs.set('genderFocus', params.genderFocus);
      if (params.minRating) qs.set('minRating', String(params.minRating));
      if (params.maxPrice) qs.set('maxPrice', String(params.maxPrice));
      if (params.openNow) qs.set('openNow', 'true');
      if (params.availableNow) qs.set('availableNow', 'true');
      if (params.haircutSpecialist) qs.set('haircutSpecialist', 'true');
      if (params.lat !== undefined) qs.set('lat', String(params.lat));
      if (params.lng !== undefined) qs.set('lng', String(params.lng));
      if (params.radiusKm !== undefined) qs.set('radiusKm', String(params.radiusKm));
      if (params.sort) qs.set('sort', params.sort);
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      return request<SalonDto[]>(`/salons?${qs.toString()}`) as Promise<
        ApiResponse<SalonDto[]> & { meta: PaginationMeta }
      >;
    },
    nearby: (
      params: { lat?: number; lng?: number; radiusKm?: number; city?: string; limit?: number } = {},
    ) => {
      const qs = new URLSearchParams();
      if (params.lat !== undefined) qs.set('lat', String(params.lat));
      if (params.lng !== undefined) qs.set('lng', String(params.lng));
      if (params.radiusKm !== undefined) qs.set('radiusKm', String(params.radiusKm));
      if (params.city) qs.set('city', params.city);
      if (params.limit) qs.set('limit', String(params.limit));
      return request<SalonDto[]>(`/salons/nearby?${qs.toString()}`);
    },
    create: (data: CreateSalonInput) =>
      request<SalonDto>('/salons', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    branches: () =>
      request<
        Array<
          Pick<SalonDto, 'id' | 'name' | 'city' | 'address' | 'averageRating'> & {
            _count: { workers: number; bookings: number; services: number };
            orderValue: number;
            completedValue: number;
            stock: number;
          }
        >
      >('/salons/branches'),
    getMySalons: (page = 1, limit = 10, branchId?: string) =>
      request<SalonDto[]>(
        `/salons/my?page=${page}&limit=${limit}${branchId ? '&branchId=' + encodeURIComponent(branchId) : ''}`,
      ),
    getById: (id: string) => request<SalonDto>(`/salons/${id}`),
    update: (id: string, data: UpdateSalonInput) =>
      request<SalonDto>(`/salons/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, data: UpdateSalonStatusInput) =>
      request<SalonDto>(`/salons/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    getHolidays: (salonId: string) => request<SalonHolidayDto[]>(`/salons/${salonId}/holidays`),
    upsertHoliday: (salonId: string, data: CreateSalonHolidayInput) =>
      request<SalonHolidayDto>(`/salons/${salonId}/holidays`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    deleteHoliday: (salonId: string, holidayId: string) =>
      request<{ deleted: boolean }>(`/salons/${salonId}/holidays/${holidayId}`, {
        method: 'DELETE',
      }),
  },

  services: {
    popular: (limit = 8) =>
      request<
        Array<ServiceDto & { salon?: Pick<SalonDto, 'id' | 'name' | 'city' | 'averageRating'> }>
      >(`/services/popular?limit=${limit}`),
    listBySalon: (salonId: string, includeInactive = false) =>
      request<ServiceDto[]>(
        `/salons/${salonId}/services${includeInactive ? '?includeInactive=true' : ''}`,
      ),
    create: (salonId: string, data: CreateServiceInput) =>
      request<ServiceDto>(`/salons/${salonId}/services`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (serviceId: string, data: UpdateServiceInput) =>
      request<ServiceDto>(`/services/${serviceId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    assignWorkers: (serviceId: string, data: AssignServiceWorkersInput) =>
      request<ServiceDto>(`/services/${serviceId}/workers`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (serviceId: string) =>
      request<{ deleted: boolean; deactivated: boolean }>(`/services/${serviceId}`, {
        method: 'DELETE',
      }),
  },

  workers: {
    listBySalon: (salonId: string) => request<WorkerProfileDto[]>(`/salons/${salonId}/workers`),
    create: (data: CreateWorkerInput) =>
      request<WorkerProfileDto>('/workers', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    createForSalon: (salonId: string, data: Omit<CreateWorkerInput, 'salonId'>) =>
      request<WorkerProfileDto>(`/salons/${salonId}/workers`, {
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
    assignServices: (workerId: string, data: AssignWorkerServicesInput) =>
      request<WorkerProfileDto>(`/workers/${workerId}/services`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    updateSchedule: (workerId: string, data: UpdateWorkerScheduleInput) =>
      request<WorkerScheduleDto[]>(`/workers/${workerId}/schedule`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    createLeave: (workerId: string, data: CreateWorkerLeaveInput) =>
      request<WorkerLeaveDto>(`/workers/${workerId}/leaves`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    deleteLeave: (workerId: string, leaveId: string) =>
      request<{ deleted: boolean }>(`/workers/${workerId}/leaves/${leaveId}`, {
        method: 'DELETE',
      }),
    remove: (workerId: string) =>
      request<{ removed: boolean; deactivated: boolean }>(`/workers/${workerId}`, {
        method: 'DELETE',
      }),
  },

  availability: {
    getSlots: (params: { salonId: string; date: string; serviceId: string; workerId?: string }) => {
      const qs = new URLSearchParams({
        date: params.date,
        serviceId: params.serviceId,
      });
      if (params.workerId) qs.set('workerId', params.workerId);
      return request<SalonAvailabilityResponseDto>(
        `/salons/${params.salonId}/availability?${qs.toString()}`,
      );
    },
  },

  changes: () =>
    request<{
      proposals: {
        id: string;
        previousStart: string;
        proposedStart: string;
        status: string;
        worker: { user: { name: string } };
        booking: { serviceNameSnapshot: string; salon: { name: string } };
      }[];
      waits: {
        day: string;
        serviceId: string;
        service: { name: string; salon: { name: string } };
      }[];
    }>('/bookings/changes'),
  decide: (id: string, accept: boolean) =>
    request('/bookings/changes/' + id, { method: 'PATCH', body: JSON.stringify({ accept }) }),
  waitlist: (serviceId: string, day: string, active: boolean) =>
    request('/bookings/waitlist', {
      method: 'POST',
      body: JSON.stringify({ serviceId, day, active }),
    }),
  bookings: {
    create: (data: CreateBookingInput) =>
      request<BookingDto>('/bookings', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getMy: (params?: { status?: BookingStatus; page?: number; limit?: number }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set('status', params.status);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      return request<BookingDto[]>(`/bookings/my?${qs.toString()}`);
    },
    getSalonBookings: (
      salonId: string,
      params?: { status?: BookingStatus; date?: string; page?: number; limit?: number },
    ) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set('status', params.status);
      if (params?.date) qs.set('date', params.date);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      return request<BookingDto[]>(`/bookings/salon/${salonId}?${qs.toString()}`);
    },
    getSalonOverview: (salonId: string) =>
      request<OwnerBookingOverviewDto>(`/bookings/salon/${salonId}/overview`),
    getById: (id: string) => request<BookingDto>(`/bookings/${id}`),
    accept: (id: string) => request<BookingDto>(`/bookings/${id}/accept`, { method: 'PATCH' }),
    reject: (id: string, data: RejectBookingInput) =>
      request<BookingDto>(`/bookings/${id}/reject`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    cancel: (id: string, data: CancelBookingInput = {}) =>
      request<BookingDto>(`/bookings/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    reschedule: (id: string, data: RescheduleBookingInput) =>
      request<BookingDto>(`/bookings/${id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    alternatives: (id: string, date: string) => request<SalonAvailabilityResponseDto>('/bookings/'+id+'/alternatives?date='+encodeURIComponent(date)),
    noShow: (id: string) => request<BookingDto>('/bookings/'+id+'/no-show',{method:'PATCH'}),
    complete: (id: string) => request<BookingDto>(`/bookings/${id}/complete`, { method: 'PATCH' }),
  },

  reviews: {
    listBySalon: (salonId: string, page = 1, limit = 10) =>
      request<ReviewDto[]>(`/salons/${salonId}/reviews?page=${page}&limit=${limit}`),
    create: (data: CreateReviewInput) =>
      request<ReviewDto>('/reviews', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  favorites: {
    list: () => request<FavoriteSalonDto[]>('/favorites'),
    add: (salonId: string) => request<{ id: string }>(`/favorites/${salonId}`, { method: 'POST' }),
    remove: (salonId: string) =>
      request<{ removed: boolean }>(`/favorites/${salonId}`, { method: 'DELETE' }),
  },

  notifications: {
    list: (params?: { page?: number; limit?: number; unreadOnly?: boolean }) => {
      const qs = new URLSearchParams();
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      if (params?.unreadOnly) qs.set('unreadOnly', 'true');
      return request<NotificationDto[]>(`/notifications?${qs.toString()}`) as Promise<
        ApiResponse<NotificationDto[]> & {
          meta: PaginationMeta & { unreadCount?: number };
        }
      >;
    },
    unreadCount: () => request<{ unreadCount: number }>('/notifications/unread-count'),
    markAsRead: (id: string) =>
      request<NotificationDto>(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllAsRead: () =>
      request<{ markedAllRead: boolean }>('/notifications/read-all', { method: 'PATCH' }),
    registerDeviceToken: (data: RegisterDeviceTokenInput) =>
      request<{ id: string }>('/notifications/device-token', {
        method: 'POST',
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
      folder:
        | 'avatars'
        | 'salons/logos'
        | 'salons/covers'
        | 'salons/gallery'
        | 'services'
        | 'support-evidence'
        | 'ai-styles' = 'avatars',
    ) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ url: string; publicId: string }>(
        folder === 'support-evidence' || folder === 'ai-styles'
          ? `/uploads/private/${folder}`
          : `/uploads/image?folder=${encodeURIComponent(folder)}`,
        {
          method: 'POST',
          body: formData,
        },
      );
    },
  },

  products: {
    list: (params?: {
      search?: string;
      category?: string;
      hairstyle?: string;
      hairType?: string;
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.category && params.category !== 'All') qs.set('category', params.category);
      if (params?.hairstyle) qs.set('hairstyle', params.hairstyle);
      if (params?.hairType) qs.set('hairType', params.hairType);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      return request<ProductDto[]>(`/products?${qs.toString()}`, {}, false) as Promise<
        ApiResponse<ProductDto[]> & { meta: PaginationMeta }
      >;
    },
    getById: (id: string) => request<ProductDto>(`/products/${id}`, {}, false),
    getCart: () => request<CartItemDto[]>('/products/cart'),
    addToCart: (data: AddToCartInput) =>
      request<CartItemDto>('/products/cart', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateCartItem: (itemId: string, data: UpdateCartItemInput) =>
      request<CartItemDto>(`/products/cart/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    removeCartItem: (itemId: string) =>
      request<{ deleted: boolean }>(`/products/cart/${itemId}`, { method: 'DELETE' }),
    checkoutCart: (shippingAddress?: string) =>
      request<ProductOrderDto>('/products/cart/checkout', {
        method: 'POST',
        body: JSON.stringify({ shippingAddress }),
      }),
    buyNow: (data: BuyNowProductInput) =>
      request<ProductOrderDto>('/products/buy-now', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    myOrders: () => request<ProductOrderDto[]>('/products/orders/my'),
  },

  ai: {
    getCapabilities: () => request<AIStudioCapabilitiesDto>('/ai/capabilities', {}, false),
    listHairstyles: (params?: {
      search?: string;
      category?: string;
      hairLength?: string;
      hairTexture?: string;
      hairType?: string;
      maintenance?: string;
    }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.category) qs.set('category', params.category);
      if (params?.hairLength) qs.set('hairLength', params.hairLength);
      if (params?.hairTexture) qs.set('hairTexture', params.hairTexture);
      if (params?.hairType) qs.set('hairType', params.hairType);
      if (params?.maintenance) qs.set('maintenance', params.maintenance);
      return request<HairstyleDto[]>(`/ai/hairstyles?${qs.toString()}`, {}, false);
    },
    analyzeFace: (params: {
      file: File;
      consentGranted: boolean;
      saveToHistory?: boolean;
      imageReference?: string;
    }) => {
      const formData = new FormData();
      formData.append('image', params.file);
      formData.append('consentGranted', String(params.consentGranted));
      formData.append('saveToHistory', String(Boolean(params.saveToHistory)));
      if (params.imageReference) {
        formData.append('imageReference', params.imageReference);
      }
      return request<FaceAnalysisDto>('/ai/face-analysis', {
        method: 'POST',
        body: formData,
      });
    },
    listMyAnalyses: () => request<FaceAnalysisDto[]>('/ai/face-analysis/my'),
    correctFaceAnalysis: (id: string, data: UpdateFaceAnalysisInput) =>
      request<FaceAnalysisDto>(`/ai/face-analysis/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    deleteAnalysis: (id: string) =>
      request<{ deleted: boolean }>(`/ai/face-analysis/${id}`, { method: 'DELETE' }),
    startTryOn: (params: { file: File; hairstyleId: string; consentGranted: boolean }) => {
      const formData = new FormData();
      formData.append('image', params.file);
      formData.append('hairstyleId', params.hairstyleId);
      formData.append('consentGranted', String(params.consentGranted));
      return request<TryOnJobDto>('/ai/try-on', {
        method: 'POST',
        body: formData,
      });
    },
    getTryOnJob: (jobId: string) =>
      request<TryOnJobDto>(`/ai/try-on/jobs/${encodeURIComponent(jobId)}`),
    recommendHairstyles: (data: RecommendHairstylesInput) =>
      request<{
        recommendations: HairstyleRecommendationItemDto[];
        disclaimer: string;
        providerMode: string;
      }>('/ai/recommendations/hairstyles', { method: 'POST', body: JSON.stringify(data) }, false),
    recommendSalons: (data: RecommendSalonsInput) =>
      request<{
        recommendations: SmartSalonRecommendationDto[];
        hairstyle: HairstyleDto | null;
      }>('/ai/recommendations/salons', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    listSavedStyles: () => request<AIStyleResultDto[]>('/ai/styles'),
    saveStyleResult: (data: SaveAiStyleResultInput) =>
      request<AIStyleResultDto>('/ai/styles/save', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    toggleStyleFavorite: (id: string) =>
      request<AIStyleResultDto>(`/ai/styles/${id}/favorite`, { method: 'PATCH' }),
    deleteSavedStyle: (id: string) =>
      request<{ deleted: boolean }>(`/ai/styles/${id}`, { method: 'DELETE' }),
    chat: (data: AiChatRequestInput) =>
      request<{
        chatId: string;
        message: AIChatMessageDto;
        providerMode: string;
        isDemoMode: boolean;
        medicalDisclaimerTriggered: boolean;
      }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    listChats: () => request<AIChatDto[]>('/ai/chats'),
    getChat: (chatId: string) => request<AIChatDto>(`/ai/chats/${chatId}`),
    deleteChat: (chatId: string) =>
      request<{ deleted: boolean }>(`/ai/chats/${chatId}`, { method: 'DELETE' }),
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
