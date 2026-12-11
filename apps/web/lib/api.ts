export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://sola-properties.onrender.com";

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: "buyer" | "agent" | "developer";
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface UpdateUserPayload {
  fullName?: string;
  email?: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: "buyer" | "agent" | "developer" | "admin" | "finance_admin";
  status: "pending" | "approved" | "rejected" | "suspended" | "deactivated";
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  message: string;
  data?: {
    accessToken?: string;
    user?: User;
  } | User;
}

export interface BuyerProfile {
  id?: string;
  userId?: string;
  phoneNumber?: string | null;
  preferredContactMethod?: "email" | "phone" | "whatsapp" | null;
}

export interface BuyerPreferencesInput {
  budget_min?: number | null;
  budget_max?: number | null;
  category_ids?: string[] | null;
  location_ids?: string[] | null;
  property_types?: (
    | "apartment"
    | "house"
    | "villa"
    | "land"
    | "commercial"
    | "townhouse"
    | "condominium"
    | "office"
    | "retail"
    | "industrial"
  )[] | null;
  locations?: string[] | null;
  features?: (
    | "garden"
    | "parking"
    | "balcony"
    | "elevator"
    | "security"
    | "swimming_pool"
    | "gym"
    | "storage"
    | "furnished"
    | "air_conditioning"
  )[] | null;
  min_size_sqm?: number | null;
  min_bedrooms?: number | null;
  payment_preference?: "cash" | "installment" | "mortgage" | null;
}

export interface AgentProfile {
  id?: string;
  user_id?: string;
  phone_number?: string | null;
  agency_name?: string | null;
  bio?: string | null;
  years_of_experience?: number | null;
}

export interface DeveloperProfile {
  id?: string;
  user_id?: string;
  company_name: string;
  company_description?: string | null;
  contact_phone: string;
  business_address: string;
  website_url?: string | null;
}

export interface Project {
  id: string;
  developer_id: string;
  name: string;
  location: string;
  description?: string | null;
  status: "active" | "inactive";
  developer_name?: string;
  company_name?: string | null;
  active_properties_count?: number;
  website_url?: string | null;
  company_description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectPayload {
  name: string;
  location: string;
  description?: string | null;
}

export interface UpdateProjectPayload {
  name?: string;
  location?: string;
  description?: string | null;
}

export interface UpdateProjectStatusPayload {
  status: "active" | "inactive";
}

export interface ProjectListResult {
  projects: Project[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface VerificationDocument {
  id: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface VerificationSubmission {
  id: string;
  userId?: string;
  user_id?: string;
  applicant_role?: string;
  applicant_full_name?: string;
  applicant_email?: string;
  account_status?: string;
  legalName?: string;
  legal_name?: string;
  registrationNumber?: string;
  registration_number?: string;
  businessName?: string | null;
  business_name?: string | null;
  businessAddress?: string;
  business_address?: string;
  contactPhone?: string;
  contact_phone?: string;
  notes?: string | null;
  status: "pending" | "approved" | "rejected";
  reviewedAt?: string | null;
  reviewed_at?: string | null;
  reviewRemarks?: string | null;
  rejection_reason?: string | null;
  createdAt?: string;
  created_at?: string;
  submitted_at?: string;
  documents?: VerificationDocument[];
}

export interface VerificationDecisionPayload {
  decision: "approved" | "rejected";
  rejectionReason?: string;
}

let isRefreshing = false;
let refreshSubscribers: ((token: string | null) => void)[] = [];

function onTokenRefreshed(token: string | null) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (token: string | null) => void) {
  refreshSubscribers.push(cb);
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  isRetry = false
): Promise<{ ok: boolean; status: number; data?: T; message?: string }> {
  const url = `${API_BASE_URL.replace(/\/$/, "")}${endpoint}`;

  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  // Do not set Content-Type for multipart/form-data so browser sets the boundary automatically
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (typeof window !== "undefined") {
    const token = localStorage.getItem("sola_access_token");
    if (token && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: "include", // Ensure refresh cookie is sent
    });

    const json = await res.json().catch(() => null);

    // Auto-refresh token if 401 Unauthorized occurs on an authenticated route
    if (
      res.status === 401 &&
      !isRetry &&
      !endpoint.includes("/auth/login") &&
      !endpoint.includes("/auth/refresh")
    ) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const refreshRes = await fetch(
            `${API_BASE_URL.replace(/\/$/, "")}/api/v1/auth/refresh`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
            }
          );

          const refreshJson = await refreshRes.json().catch(() => null);
          if (refreshRes.ok && refreshJson?.data?.accessToken) {
            const newToken = refreshJson.data.accessToken;
            if (typeof window !== "undefined") {
              localStorage.setItem("sola_access_token", newToken);
            }
            isRefreshing = false;
            onTokenRefreshed(newToken);
          } else {
            isRefreshing = false;
            onTokenRefreshed(null);
            if (typeof window !== "undefined") {
              localStorage.removeItem("sola_access_token");
              localStorage.removeItem("sola_user");
            }
          }
        } catch {
          isRefreshing = false;
          onTokenRefreshed(null);
        }
      }

      // Wait for the active refresh to finish
      return new Promise((resolve) => {
        addRefreshSubscriber(async (newToken) => {
          if (newToken) {
            const retryHeaders = {
              ...headers,
              Authorization: `Bearer ${newToken}`,
            };
            const retryResult = await apiRequest<T>(
              endpoint,
              { ...options, headers: retryHeaders },
              true
            );
            resolve(retryResult);
          } else {
            resolve({
              ok: false,
              status: 401,
              message: json?.message || "Session expired. Please log in again.",
              data: json,
            });
          }
        });
      });
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message:
          json?.message ||
          json?.error ||
          `Request failed with status ${res.status}`,
        data: json,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json,
      message: json?.message,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      message:
        err.message || "Network error. Please check your internet connection.",
    };
  }
}

export async function downloadCsvFile(
  endpoint: string,
  defaultFilename = "export.csv"
): Promise<{ ok: boolean; message?: string }> {
  try {
    const url = `${API_BASE_URL.replace(/\/$/, "")}${endpoint}`;
    const headers: Record<string, string> = {};

    if (typeof window !== "undefined") {
      const token = localStorage.getItem("sola_access_token");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    const res = await fetch(url, { headers, credentials: "include" });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.message || `Failed to download CSV (${res.status})`);
    }

    const blob = await res.blob();
    if (typeof window !== "undefined") {
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = defaultFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    }
    return { ok: true };
  } catch (err: any) {
    console.error("CSV Download Error:", err);
    return { ok: false, message: err.message };
  }
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiRequest<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: async (payload: LoginPayload) => {
    const result = await apiRequest<{
      message: string;
      data: { accessToken: string; user: User };
    }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (
      result.ok &&
      result.data?.data?.accessToken &&
      typeof window !== "undefined"
    ) {
      localStorage.setItem("sola_access_token", result.data.data.accessToken);
      localStorage.setItem("sola_user", JSON.stringify(result.data.data.user));
    }
    return result;
  },

  getMe: async () => {
    const res = await apiRequest<{ message?: string; data?: User; user?: User }>(
      "/api/v1/auth/me",
      { method: "GET" }
    );
    const userData = res.data?.data || (res.data as any)?.user;
    if (res.ok && userData && typeof window !== "undefined") {
      localStorage.setItem("sola_user", JSON.stringify(userData));
    }
    return res;
  },

  updateMe: async (payload: UpdateUserPayload) => {
    const res = await apiRequest<{ message?: string; data?: User }>(
      "/api/v1/auth/me",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
    if (res.ok && res.data?.data && typeof window !== "undefined") {
      localStorage.setItem("sola_user", JSON.stringify(res.data.data));
    }
    return res;
  },

  verifyEmail: (payload: VerifyEmailPayload) =>
    apiRequest<{ message: string; data?: User }>("/api/v1/auth/verify-email", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  resendVerification: (payload: ResendVerificationPayload) =>
    apiRequest<{ message: string }>("/api/v1/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  refresh: async () => {
    const res = await apiRequest<{ message: string; data: { accessToken: string } }>(
      "/api/v1/auth/refresh",
      { method: "POST" }
    );
    if (res.ok && res.data?.data?.accessToken && typeof window !== "undefined") {
      localStorage.setItem("sola_access_token", res.data.data.accessToken);
    }
    return res;
  },

  forgotPassword: (payload: ForgotPasswordPayload) =>
    apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload: ResetPasswordPayload) =>
    apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: async () => {
    try {
      await apiRequest<{ message: string }>("/api/v1/auth/logout", {
        method: "POST",
      });
    } catch {
      // Proceed with local cleanup regardless
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("sola_access_token");
        localStorage.removeItem("sola_user");
      }
    }
  },

  getCurrentUser: (): User | null => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("sola_user");
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return null;
        }
      }
    }
    return null;
  },

  isAuthenticated: (): boolean => {
    if (typeof window !== "undefined") {
      return !!localStorage.getItem("sola_access_token");
    }
    return false;
  },
};

export const buyerApi = {
  getProfile: () =>
    apiRequest<{ message?: string; data?: BuyerProfile; profile?: BuyerProfile }>(
      "/api/v1/buyer/me"
    ),
  updateProfile: (payload: Partial<BuyerProfile>) =>
    apiRequest<{ message?: string; data?: BuyerProfile; profile?: BuyerProfile }>(
      "/api/v1/buyer/me",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
  getPreferences: () =>
    apiRequest<{ message?: string; data?: BuyerPreferencesInput; preferences?: BuyerPreferencesInput }>(
      "/api/v1/buyer/me/preferences"
    ),
  updatePreferences: (payload: BuyerPreferencesInput) =>
    apiRequest<{ message?: string; data?: BuyerPreferencesInput; preferences?: BuyerPreferencesInput }>(
      "/api/v1/buyer/me/preferences",
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    ),
  patchPreferences: (payload: Partial<BuyerPreferencesInput>) =>
    apiRequest<{ message?: string; data?: BuyerPreferencesInput; preferences?: BuyerPreferencesInput }>(
      "/api/v1/buyer/me/preferences",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
};

export const agentApi = {
  getProfile: () =>
    apiRequest<{ message?: string; data?: AgentProfile; profile?: AgentProfile }>(
      "/api/v1/agent/me"
    ),
  updateProfile: (payload: Partial<AgentProfile>) =>
    apiRequest<{ message?: string; data?: AgentProfile; profile?: AgentProfile }>(
      "/api/v1/agent/me",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
};

export const developerApi = {
  getProfile: () =>
    apiRequest<{ message?: string; data?: DeveloperProfile; profile?: DeveloperProfile }>(
      "/api/v1/developer/me"
    ),
  updateProfile: (payload: Partial<DeveloperProfile>) =>
    apiRequest<{ message?: string; data?: DeveloperProfile; profile?: DeveloperProfile }>(
      "/api/v1/developer/me",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  // Project Endpoints
  getProjects: () =>
    apiRequest<{
      message?: string;
      result?: ProjectListResult;
      projects?: Project[];
      pagination?: any;
    }>("/api/v1/developer/projects"),

  getProjectById: (projectId: string) =>
    apiRequest<{ message?: string; project?: Project; data?: Project }>(
      `/api/v1/developer/projects/${projectId}`
    ),

  createProject: (payload: CreateProjectPayload) =>
    apiRequest<{ message?: string; project?: Project; data?: Project }>(
      "/api/v1/developer/projects",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  updateProject: (projectId: string, payload: UpdateProjectPayload) =>
    apiRequest<{ message?: string; project?: Project; data?: Project }>(
      `/api/v1/developer/projects/${projectId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  updateProjectStatus: (projectId: string, payload: UpdateProjectStatusPayload) =>
    apiRequest<{ message?: string; project?: Project; data?: Project }>(
      `/api/v1/developer/projects/${projectId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  getProjectProperties: (
    projectId: string,
    params?: { page?: number; limit?: number; status?: string }
  ) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{
      message?: string;
      result?: {
        items: Property[];
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/v1/developer/projects/${projectId}/properties${qs ? `?${qs}` : ""}`);
  },
};

export const publicProjectApi = {
  list: (params?: { page?: number; limit?: number; q?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.q?.trim()) query.set("q", params.q.trim());
    const qs = query.toString();
    return apiRequest<{
      projects?: Project[];
      pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/v1/projects${qs ? `?${qs}` : ""}`);
  },

  getById: (projectId: string) =>
    apiRequest<{ project?: Project; properties?: Property[] }>(
      `/api/v1/projects/${projectId}`
    ),
};

export const verificationApi = {
  submit: (formData: FormData) =>
    apiRequest<{ message: string; data: VerificationSubmission }>(
      "/api/v1/account-verification",
      {
        method: "POST",
        body: formData,
      }
    ),
  getMyHistory: () =>
    apiRequest<{
      message?: string;
      data?: VerificationSubmission[];
      requests?: VerificationSubmission[];
    }>("/api/v1/account-verification/me"),
  getDocumentUrl: (requestId: string, docId: string) =>
    apiRequest<{ url: string; document?: VerificationDocument }>(
      `/api/v1/account-verification/${requestId}/documents/${docId}/url`
    ),
};

export const adminApi = {
  getPendingApplications: (params?: { page?: number; pageSize?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.pageSize) query.set("pageSize", String(params.pageSize));
    const qs = query.toString();
    return apiRequest<{
      message?: string;
      data?: VerificationSubmission[];
      requests?: VerificationSubmission[];
      total?: number;
      page?: number;
      pageSize?: number;
      totalPages?: number;
    }>(`/api/v1/admin/account-verification${qs ? `?${qs}` : ""}`);
  },

  getDetails: (requestId: string) =>
    apiRequest<{
      message?: string;
      request?: VerificationSubmission;
      data?: VerificationSubmission;
    }>(`/api/v1/admin/account-verification/${requestId}`),

  getVerificationDocumentUrl: (requestId: string, docId: string) =>
    apiRequest<{ url: string; document?: VerificationDocument }>(
      `/api/v1/admin/account-verification/${requestId}/documents/${docId}/url`
    ),

  decision: (requestId: string, payload: VerificationDecisionPayload) =>
    apiRequest<{ message: string; data: any }>(
      `/api/v1/admin/account-verification/${requestId}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  getAllProjects: (params?: {
    page?: number;
    limit?: number;
    status?: "active" | "inactive";
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{
      projects?: Project[];
      pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
      message?: string;
    }>(`/api/v1/admin/projects${qs ? `?${qs}` : ""}`);
  },

  getProjectById: (projectId: string) =>
    apiRequest<{ message?: string; project?: Project }>(
      `/api/v1/admin/projects/${projectId}`
    ),
};

// ==========================================
// EXPANDED DATA TYPES (ALL BACKEND MODULES)
// ==========================================

export interface PropertyCategory {
  id: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
  created_at: string;
}

export interface PropertyLocation {
  id: string;
  name: string;
  sub_city?: string | null;
  city?: string | null;
  is_active?: boolean;
  created_at: string;
}

export interface PropertyImage {
  id: string;
  property_id?: string;
  url?: string | null;
  image_url?: string | null;
  original_filename?: string;
  mime_type?: string;
  file_size?: number;
  is_primary?: boolean;
  display_order?: number;
  sort_order?: number;
  created_at?: string;
}

export interface PropertyHistoryItem {
  id: string;
  property_id: string;
  old_price?: number;
  new_price?: number;
  change_type?: string;
  notes?: string | null;
  created_at: string;
}

export interface Property {
  id: string;
  developer_id?: string | null;
  agent_id?: string | null;
  project_id?: string | null;
  title: string;
  description?: string | null;
  category_id: string;
  category_name?: string;
  location_id: string;
  location_name?: string;
  address?: string | null;
  size_sqm?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  features?: string[];
  price: number | string;
  payment_plan?: "cash" | "installment" | "mortgage";
  status: "draft" | "pending_approval" | "active" | "inactive" | "sold" | "rejected";
  rejection_reason?: string | null;
  images?: PropertyImage[];
  primary_image_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePropertyPayload {
  title: string;
  description?: string | null;
  category_id: string;
  location_id: string;
  size_sqm?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  features?: string[];
  price: number | string;
  payment_plan: "cash" | "installment" | "mortgage";
  project_id?: string | null;
}

export interface Referral {
  id: string;
  property_id: string;
  property?: Property;
  property_title?: string;
  buyer_id: string;
  buyer_name?: string;
  buyer_email?: string;
  buyer_phone?: string;
  seller_id?: string;
  seller_name?: string;
  status:
    | "assigned"
    | "accepted"
    | "rejected"
    | "in_progress"
    | "agreement"
    | "closed_won"
    | "closed_lost";
  notes?: string | null;
  rejection_reason?: string | null;
  closed_lost_reason?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReferralMessage {
  id: string;
  referral_id: string;
  sender_id: string;
  sender_name?: string;
  sender_role?: string;
  body?: string;
  message?: string;
  kind?: string;
  created_at: string;
}

export interface ReferralFollowUp {
  id: string;
  referral_id: string;
  author_id?: string;
  sender_id?: string;
  author_name?: string;
  sender_name?: string;
  body?: string;
  notes?: string;
  due_at?: string | null;
  created_at: string;
}

export interface ReferralIssue {
  id: string;
  referral_id: string;
  reference_code?: string;
  property_title?: string;
  reported_by?: string;
  reporter_name?: string;
  reporter_role?: string;
  category?: string;
  issue_type?: string;
  subject?: string;
  description: string;
  status: "open" | "under_review" | "investigating" | "resolved" | "dismissed";
  admin_notes?: string | null;
  resolution?: string | null;
  resolution_note?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface PropertyVisit {
  id: string;
  referral_id: string;
  buyer_id?: string;
  property_id?: string;
  property_title?: string;
  requested_at: string;
  scheduled_at?: string | null;
  location?: string | null;
  status: "requested" | "scheduled" | "completed" | "cancelled" | "no_show";
  outcome?: "interested" | "not_interested" | "requested_another_visit" | null;
  outcome_note?: string | null;
  outcome_notes?: string | null;
  outcome_history?: Array<{
    outcome: string;
    outcomeNote?: string | null;
    outcome_note?: string | null;
    notes?: string | null;
    recordedAt?: string;
    recorded_at?: string;
    recordedBy?: string;
  }>;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface FavoriteItem {
  id?: string;
  favorite_id?: string;
  user_id?: string;
  property_id: string;
  property?: Property;
  title?: string;
  description?: string | null;
  category_name?: string;
  location_name?: string;
  size_sqm?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  price?: number | string;
  payment_plan?: string;
  property_status?: string;
  primary_image_url?: string | null;
  images?: PropertyImage[];
  favorited_at?: string;
  created_at?: string;
}

export interface Transaction {
  id: string;
  referral_id?: string;
  property_id: string;
  property_title?: string;
  buyer_id: string;
  buyer_name?: string;
  seller_id: string;
  seller_name?: string;
  sale_amount: number;
  closing_date: string;
  status: "submitted" | "verified" | "rejected";
  rejection_reason?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionDocument {
  id: string;
  transaction_id: string;
  file_url?: string;
  url?: string;
  file_name?: string;
  mime_type?: string;
  size_bytes?: number;
  document_type?: string;
  created_at: string;
}

export interface CommissionAgreement {
  id: string;
  seller_id?: string | null;
  seller_name?: string | null;
  commission_rate_pct: number;
  platform_share_pct: number;
  effective_from: string;
  effective_to?: string | null;
  created_at: string;
}

export interface CommissionPayment {
  id: string;
  amount: number | string;
  paidOn?: string;
  paid_on?: string;
  reference?: string | null;
  recordedBy?: string;
  createdAt?: string;
}

export interface CommissionAdjustment {
  id: string;
  amount: number | string;
  reason: string;
  createdBy?: string;
  createdAt?: string;
}

export interface Commission {
  id: string;
  transaction_id?: string;
  transactionId?: string;
  seller_id?: string;
  sellerId?: string;
  seller_name?: string;
  sellerName?: string;
  agreement_id?: string;
  agreementId?: string;
  property_title?: string;
  propertyTitle?: string;
  reference_code?: string;
  referenceCode?: string;
  sale_amount?: number | string;
  saleAmount?: number | string;
  commission_rate_pct?: number | string;
  commissionRatePct?: number | string;
  platform_share_pct?: number | string;
  platformSharePct?: number | string;
  total_commission?: number | string;
  totalCommission?: number | string;
  platform_amount?: number | string;
  platformAmount?: number | string;
  seller_amount?: number | string;
  sellerAmount?: number | string;
  adjustment_total?: number | string;
  adjustmentTotal?: number | string;
  amount_owed?: number | string;
  amountOwed?: number | string;
  paid_total?: number | string;
  paidTotal?: number | string;
  outstanding?: number | string;
  payments?: CommissionPayment[];
  adjustments?: CommissionAdjustment[];
  status: "pending" | "approved" | "paid";
  approved_at?: string | null;
  approvedAt?: string | null;
  created_at?: string;
  createdAt?: string;
}

export interface Dispute {
  id: string;
  entity_type?: "transaction" | "commission";
  entity_id?: string;
  transaction_id?: string | null;
  commission_id?: string | null;
  reported_by?: string;
  reporter_name?: string | null;
  resolver_name?: string | null;
  property_title?: string | null;
  reference_code?: string | null;
  opened_by?: string;
  reason: string;
  status: "open" | "resolved" | "rejected";
  resolution_note?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface InAppNotification {
  id: string;
  user_id?: string;
  recipient_id?: string;
  title: string;
  message: string;
  type: string;
  entity_type?: string | null;
  entity_id?: string | null;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPreferenceItem {
  notificationType: string;
  isEnabled: boolean;
  updatedAt?: string | null;
}

export interface NotificationPreference {
  id?: string;
  user_id?: string;
  notificationType?: string;
  isEnabled?: boolean;
  email_notifications?: boolean;
  sms_notifications?: boolean;
  in_app_notifications?: boolean;
  marketing_notifications?: boolean;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: "buyer" | "agent" | "developer" | "admin" | "finance_admin";
  status: "pending" | "approved" | "rejected" | "suspended" | "deactivated";
  emailVerified?: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor_id?: string | null;
  actor_name?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: any;
  created_at: string;
}

export interface CommissionReportSection {
  totalCommission: string;
  platformAmount?: string;
  sellerEarnings: string;
  adjustments: string;
  amountOwed?: string;
  amountPaid: string;
  outstandingAmount: string;
}

export interface AgentReport {
  properties?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  referrals?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  sales?: {
    totalSalesCount: number;
    totalSalesValue: string;
  };
  commissions?: CommissionReportSection;
  authorizedProperties?: {
    total: number;
  };
  active_listings?: number;
  total_referrals?: number;
  closed_deals?: number;
  total_commission?: number;
  data?: any;
}

export interface DeveloperReport {
  totalProjects?: number;
  totalProperties?: number;
  authorizedAgents?: number;
  properties?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  referrals?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  sales?: {
    totalSalesCount: number;
    totalSalesValue: string;
  };
  commissions?: CommissionReportSection;
  active_projects?: number;
  total_properties?: number;
  authorized_agents?: number;
  total_inquiries?: number;
  total_sales?: number;
  data?: any;
}

export interface AdminReport {
  properties?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  referrals?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  sales?: {
    totalSalesCount: number;
    totalSalesValue: string;
  };
  commissions?: CommissionReportSection;
  users?: {
    total: number;
    byRole?: Record<string, number>;
    byStatus?: Record<string, number>;
  };
  projects?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  openDisputes?: number;
  openReferralIssues?: number;
  pendingVerifications?: {
    total: number;
  };
  total_users?: number;
  total_properties?: number;
  pending_properties?: number;
  total_gmv?: number;
  data?: any;
}

export interface FinanceAdminReport {
  sales?: {
    totalSalesCount: number;
    totalSalesValue: string;
  };
  transactions?: {
    total: number;
    byStatus?: Record<string, number>;
  };
  commissions?: CommissionReportSection;
  commissionsByStatus?: Record<string, number>;
  openDisputes?: number;
  total_commissions_earned?: number;
  platform_revenue?: number;
  pending_payouts?: number;
  paid_commissions?: number;
  data?: any;
}

// ==========================================
// EXTENDED API MODULES
// ==========================================

export const propertyApi = {
  // Public Lookups
  getCategories: (includeInactive = false) =>
    apiRequest<{ categories?: PropertyCategory[]; data?: PropertyCategory[] }>(
      `/api/v1/properties/categories${includeInactive ? "?includeInactive=true" : ""}`
    ),

  getLocations: (includeInactive = false) =>
    apiRequest<{ locations?: PropertyLocation[]; data?: PropertyLocation[] }>(
      `/api/v1/properties/locations${includeInactive ? "?includeInactive=true" : ""}`
    ),

  // Public Search & Listings
  listPublic: (params?: {
    page?: number;
    limit?: number;
    category_id?: string;
    category_ids?: string | string[];
    location_id?: string;
    min_price?: number;
    price_min?: number;
    max_price?: number;
    price_max?: number;
    min_bedrooms?: number;
    min_size_sqm?: number;
    search?: string;
    q?: string;
    sort?: "newest" | "price_asc" | "price_desc" | "location" | "relevance";
    status?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    
    // Map category
    const catIds = params?.category_ids || params?.category_id;
    if (catIds) {
      query.set("category_ids", Array.isArray(catIds) ? catIds.join(",") : catIds);
    }
    
    if (params?.location_id) query.set("location_id", params.location_id);
    
    // Map price bounds
    const pMin = params?.price_min ?? params?.min_price;
    if (pMin !== undefined && pMin !== null && !isNaN(pMin)) {
      query.set("price_min", String(pMin));
    }
    const pMax = params?.price_max ?? params?.max_price;
    if (pMax !== undefined && pMax !== null && !isNaN(pMax)) {
      query.set("price_max", String(pMax));
    }
    
    if (params?.min_bedrooms !== undefined && params?.min_bedrooms !== null && params.min_bedrooms > 0) {
      query.set("min_bedrooms", String(params.min_bedrooms));
    }
    if (params?.min_size_sqm !== undefined && params?.min_size_sqm !== null && params.min_size_sqm > 0) {
      query.set("min_size_sqm", String(params.min_size_sqm));
    }
    
    const searchTerm = params?.search || params?.q;
    if (searchTerm?.trim()) {
      query.set("q", searchTerm.trim());
    }
    if (params?.sort) {
      query.set("sort", params.sort);
    }
    // Note: Do not send 'status' because backend publicPropertyListQuerySchema uses .strict() and rejects 'status'.
    const qs = query.toString();
    return apiRequest<{
      properties?: Property[];
      items?: Property[];
      data?: Property[];
      total?: number;
      page?: number;
      limit?: number;
      pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
      message?: string;
    }>(`/api/v1/properties${qs ? `?${qs}` : ""}`);
  },

  getPublic: (propertyId: string) =>
    apiRequest<{ property?: Property; data?: Property; message?: string }>(
      `/api/v1/properties/${propertyId}`
    ),

  compare: (propertyIds: string[]) =>
    apiRequest<{ properties?: Property[]; data?: Property[] }>(
      `/api/v1/properties/compare?ids=${propertyIds.join(",")}`
    ),

  getRecommended: () =>
    apiRequest<{ properties?: Property[]; data?: Property[]; message?: string }>(
      "/api/v1/properties/recommended"
    ),

  // Seller Inventory (Agent & Developer)
  getMyProperties: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      properties?: Property[];
      items?: Property[];
      data?: Property[];
      total?: number;
      page?: number;
      limit?: number;
      pagination?: any;
      message?: string;
    }>(`/api/v1/properties/me${qs ? `?${qs}` : ""}`);
  },

  getMyProperty: (propertyId: string) =>
    apiRequest<{ property?: Property; data?: Property }>(
      `/api/v1/properties/me/${propertyId}`
    ),

  createProperty: (payload: CreatePropertyPayload) =>
    apiRequest<{ message: string; property?: Property; data?: Property }>(
      "/api/v1/properties",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  updateProperty: (propertyId: string, payload: Partial<CreatePropertyPayload>) =>
    apiRequest<{ message: string; property?: Property; data?: Property }>(
      `/api/v1/properties/${propertyId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  updatePricing: (propertyId: string, payload: { price: number }) =>
    apiRequest<{ message: string; property?: Property }>(
      `/api/v1/properties/${propertyId}/pricing`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  updateStatus: (propertyId: string, payload: { status: "inactive" | "sold" }) =>
    apiRequest<{ message: string; property?: Property }>(
      `/api/v1/properties/${propertyId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  uploadImages: (propertyId: string, formData: FormData) =>
    apiRequest<{ message: string; images?: PropertyImage[] }>(
      `/api/v1/properties/${propertyId}/images`,
      {
        method: "POST",
        body: formData,
      }
    ),

  getImages: (propertyId: string) =>
    apiRequest<{ images?: PropertyImage[]; data?: PropertyImage[] }>(
      `/api/v1/properties/${propertyId}/images`
    ),

  setPrimaryImage: (propertyId: string, imageId: string) =>
    apiRequest<{ images?: PropertyImage[] }>(
      `/api/v1/properties/${propertyId}/images/${imageId}/primary`,
      { method: "PATCH" }
    ),

  deleteImage: (propertyId: string, imageId: string) =>
    apiRequest<{ message: string }>(
      `/api/v1/properties/${propertyId}/images/${imageId}`,
      {
        method: "DELETE",
      }
    ),

  getHistory: (propertyId: string) =>
    apiRequest<{ history?: PropertyHistoryItem[]; data?: PropertyHistoryItem[] }>(
      `/api/v1/properties/${propertyId}/history`
    ),
};

export const propertyAuthApi = {
  listApprovedAgents: () =>
    apiRequest<{ agents?: any[]; items?: any[]; data?: any[] }>("/api/v1/developer/agents"),

  listDeveloperAuthorizations: () =>
    apiRequest<{ items?: any[]; data?: any[]; authorizations?: any[] }>(
      "/api/v1/developer/authorizations"
    ),

  getApprovedAgent: (agentId: string) =>
    apiRequest<{ agent?: any; data?: any }>(`/api/v1/developer/agents/${agentId}`),

  listAuthorizedAgents: (propertyId: string) =>
    apiRequest<{ agents?: any[]; items?: any[]; data?: any[] }>(
      `/api/v1/developer/properties/${propertyId}/agents`
    ),

  authorizeAgent: (propertyId: string, agentId: string) =>
    apiRequest<{ message: string }>(
      `/api/v1/developer/properties/${propertyId}/agents`,
      {
        method: "POST",
        body: JSON.stringify({ agentId }),
      }
    ),

  revokeAgent: (propertyId: string, agentId: string) =>
    apiRequest<{ message: string }>(
      `/api/v1/developer/properties/${propertyId}/agents/${agentId}`,
      {
        method: "PATCH",
      }
    ),

  listAgentAuthorizedProperties: () =>
    apiRequest<{ properties?: Property[]; items?: any[]; data?: Property[] }>(
      "/api/v1/agent/authorized-properties"
    ),
};

export const referralApi = {
  createReferral: (payload: { propertyId: string; message?: string }) =>
    apiRequest<{ message: string; referral?: Referral; data?: Referral }>(
      "/api/v1/referrals",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  getBuyerReferrals: () =>
    apiRequest<{ referrals?: Referral[]; items?: Referral[]; data?: Referral[] }>(
      "/api/v1/referrals/buyer/me"
    ),

  getMyReferrals: () =>
    apiRequest<{ referrals?: Referral[]; items?: Referral[]; data?: Referral[] }>(
      "/api/v1/referrals/me"
    ),

  exportMyReferrals: () =>
    downloadCsvFile("/api/v1/referrals/me/export", "my-leads.csv"),

  respondReferral: (
    referralId: string,
    payload: { decision: "accepted" | "rejected"; reason?: string }
  ) =>
    apiRequest<{ message: string; referral?: Referral }>(
      `/api/v1/referrals/${referralId}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  updateStatus: (
    referralId: string,
    payload: {
      status: "in_progress" | "agreement" | "closed_won" | "closed_lost";
      reason?: string;
    }
  ) =>
    apiRequest<{ message: string; referral?: Referral }>(
      `/api/v1/referrals/${referralId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  // Follow-ups & Notes
  createFollowUp: (
    referralId: string,
    payload: { body?: string; notes?: string; dueAt?: string | null }
  ) =>
    apiRequest<{ message: string; followUp?: ReferralFollowUp }>(
      `/api/v1/referrals/${referralId}/follow-ups`,
      {
        method: "POST",
        body: JSON.stringify({
          body: (payload.body ?? payload.notes ?? "").trim(),
          ...(payload.dueAt ? { dueAt: payload.dueAt } : {}),
        }),
      }
    ),

  getFollowUps: (referralId: string) =>
    apiRequest<{ followUps?: ReferralFollowUp[]; data?: ReferralFollowUp[] }>(
      `/api/v1/referrals/${referralId}/follow-ups`
    ),

  // Messaging Thread
  sendMessage: (
    referralId: string,
    payload: { body?: string; message?: string }
  ) =>
    apiRequest<{ message: string; messageData?: ReferralMessage }>(
      `/api/v1/referrals/${referralId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({
          body: (payload.body ?? payload.message ?? "").trim(),
        }),
      }
    ),

  getMessages: (referralId: string) =>
    apiRequest<{ messages?: ReferralMessage[]; data?: ReferralMessage[] }>(
      `/api/v1/referrals/${referralId}/messages`
    ),

  // Admin Referral Controls
  getAdminReferrals: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    q?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    if (params?.q?.trim()) query.set("q", params.q.trim());
    const qs = query.toString();
    return apiRequest<{
      items?: Referral[];
      referrals?: Referral[];
      data?: Referral[];
      pagination?: any;
    }>(`/api/v1/referrals/admin${qs ? `?${qs}` : ""}`);
  },

  getAdminReferralDetails: (referralId: string) =>
    apiRequest<{ referral?: Referral; data?: Referral }>(
      `/api/v1/referrals/admin/${referralId}`
    ),

  reassignReferral: (
    referralId: string,
    payload: { newAssigneeId: string; reason?: string }
  ) =>
    apiRequest<{ message: string }>(
      `/api/v1/referrals/admin/${referralId}/reassign`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  getReferralHistory: (referralId: string) =>
    apiRequest<{ history?: any[]; data?: any[] }>(
      `/api/v1/referrals/admin/${referralId}/history`
    ),

  exportAdminReferrals: () =>
    downloadCsvFile("/api/v1/referrals/admin/export", "all-referrals.csv"),

  // Referral Issues
  reportIssue: (payload: {
    referralId?: string;
    referral_id?: string;
    category?: string;
    issue_type?: string;
    subject?: string;
    description: string;
  }) =>
    apiRequest<{ message: string; issue?: ReferralIssue; data?: ReferralIssue }>(
      "/api/v1/referral-issues",
      {
        method: "POST",
        body: JSON.stringify({
          referralId: payload.referralId ?? payload.referral_id,
          category: payload.category ?? payload.issue_type ?? "other",
          subject: payload.subject?.trim() || "Referral Issue Report",
          description: payload.description.trim(),
        }),
      }
    ),

  getMyIssues: () =>
    apiRequest<{ items?: ReferralIssue[]; issues?: ReferralIssue[]; data?: ReferralIssue[] }>(
      "/api/v1/referral-issues/me"
    ),

  getAdminIssues: (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{
      items?: ReferralIssue[];
      issues?: ReferralIssue[];
      data?: ReferralIssue[];
      pagination?: any;
    }>(`/api/v1/referral-issues/admin${qs ? `?${qs}` : ""}`);
  },

  resolveIssue: (
    issueId: string,
    payload: {
      status?: "open" | "under_review" | "resolved" | "dismissed";
      resolution?: string;
      resolution_note?: string;
      adminNotes?: string;
    }
  ) =>
    apiRequest<{ message: string; data?: ReferralIssue }>(
      `/api/v1/referral-issues/admin/${issueId}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status: payload.status ?? "resolved",
          ...(payload.resolution ?? payload.resolution_note
            ? { resolution: (payload.resolution ?? payload.resolution_note)?.trim() }
            : {}),
          ...(payload.adminNotes?.trim()
            ? { adminNotes: payload.adminNotes.trim() }
            : {}),
        }),
      }
    ),

  getBuyerVisits: () =>
    apiRequest<{ visits?: PropertyVisit[]; items?: PropertyVisit[]; data?: any }>(
      "/api/v1/referral/buyer/me/visits"
    ),
};

export const visitApi = {
  createBuyerVisitRequest: (payload: {
    referralId: string;
    requestedAt: string;
    location?: string;
    notes?: string;
  }) =>
    apiRequest<{ message: string; data?: PropertyVisit; visit?: PropertyVisit }>(
      "/api/v1/referral/buyer/me/visits",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  getBuyerVisits: () =>
    apiRequest<{ visits?: PropertyVisit[]; items?: PropertyVisit[]; data?: any }>(
      "/api/v1/referral/buyer/me/visits"
    ),

  getSellerVisits: (referralId: string) =>
    apiRequest<{ visits?: PropertyVisit[]; items?: PropertyVisit[]; data?: any }>(
      `/api/v1/referral/${referralId}/visits`
    ),

  scheduleVisit: (
    visitId: string,
    payload: { scheduledAt: string; location?: string; notes?: string }
  ) =>
    apiRequest<{ message: string; visit?: PropertyVisit }>(
      `/api/v1/referral/visits/${visitId}/schedule`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  updateVisit: (
    visitId: string,
    payload: { scheduledAt?: string; location?: string; notes?: string }
  ) =>
    apiRequest<{ message: string; visit?: PropertyVisit }>(
      `/api/v1/referral/visits/${visitId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  cancelVisit: (visitId: string) =>
    apiRequest<{ message: string }>(
      `/api/v1/referral/visits/${visitId}/cancel`,
      {
        method: "PATCH",
      }
    ),

  recordOutcome: (
    visitId: string,
    payload: {
      outcome: "interested" | "not_interested" | "requested_another_visit";
      outcomeNote?: string;
    }
  ) =>
    apiRequest<{ message: string }>(
      `/api/v1/referral/visits/${visitId}/outcome`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
};

export const favoriteApi = {
  add: (propertyId: string) =>
    apiRequest<{ message: string }>("/api/v1/favorites", {
      method: "POST",
      body: JSON.stringify({ propertyId }),
    }),

  remove: (propertyId: string) =>
    apiRequest<{ message: string }>(`/api/v1/favorites/${propertyId}`, {
      method: "DELETE",
    }),

  list: () =>
    apiRequest<{ favorites?: FavoriteItem[]; data?: FavoriteItem[] }>(
      "/api/v1/favorites"
    ),
};

export const transactionApi = {
  create: (payload: {
    referralId: string;
    sale_amount: number;
    closing_date: string;
    notes?: string;
  }) =>
    apiRequest<{ message: string; transaction?: Transaction }>(
      "/api/v1/transactions",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  list: (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{
      transactions?: Transaction[];
      items?: Transaction[];
      data?: Transaction[];
      total?: number;
      page?: number;
      limit?: number;
      pagination?: any;
    }>(`/api/v1/transactions${qs ? `?${qs}` : ""}`);
  },

  getDetails: (transactionId: string) =>
    apiRequest<{ transaction?: Transaction; data?: Transaction }>(
      `/api/v1/transactions/${transactionId}`
    ),

  update: (
    transactionId: string,
    payload: { sale_amount?: number; closing_date?: string; notes?: string }
  ) =>
    apiRequest<{ message: string; transaction?: Transaction }>(
      `/api/v1/transactions/${transactionId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  uploadDocuments: (transactionId: string, formData: FormData) =>
    apiRequest<{ message: string; documents?: TransactionDocument[] }>(
      `/api/v1/transactions/${transactionId}/documents`,
      {
        method: "POST",
        body: formData,
      }
    ),

  getDocuments: (transactionId: string) =>
    apiRequest<{ documents?: TransactionDocument[]; data?: TransactionDocument[] }>(
      `/api/v1/transactions/${transactionId}/documents`
    ),

  decide: (
    transactionId: string,
    payload: { decision: "verified" | "rejected"; reason?: string }
  ) =>
    apiRequest<{ message: string }>(
      `/api/v1/transactions/${transactionId}/decision`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  export: () =>
    downloadCsvFile("/api/v1/transactions/export", "transactions.csv"),
};

export const disputeApi = {
  listAll: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    entityType?: "transaction" | "commission";
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.status) query.set("status", params.status);
    if (params?.entityType) query.set("entityType", params.entityType);
    const qs = query.toString();
    return apiRequest<{
      items?: Dispute[];
      page?: number;
      limit?: number;
      total?: number;
      totalPages?: number;
    }>(`/api/v1/disputes${qs ? `?${qs}` : ""}`);
  },

  openTransactionDispute: (transactionId: string, payload: { reason: string }) =>
    apiRequest<{ message: string; dispute?: Dispute }>(
      `/api/v1/disputes/${transactionId}/disputes`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  listTransactionDisputes: (transactionId: string) =>
    apiRequest<{ items?: Dispute[]; disputes?: Dispute[]; data?: Dispute[] }>(
      `/api/v1/disputes/${transactionId}/disputes`
    ),

  openCommissionDispute: (commissionId: string, payload: { reason: string }) =>
    apiRequest<{ message: string; dispute?: Dispute }>(
      `/api/v1/disputes/commissions/${commissionId}/disputes`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  listCommissionDisputes: (commissionId: string) =>
    apiRequest<{ items?: Dispute[]; disputes?: Dispute[]; data?: Dispute[] }>(
      `/api/v1/disputes/commissions/${commissionId}/disputes`
    ),

  decide: (
    disputeId: string,
    payload: { decision: "resolved" | "rejected"; resolution_note: string }
  ) =>
    apiRequest<{ message: string }>(
      `/api/v1/disputes/${disputeId}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
};

export const commissionApi = {
  getAgreements: () =>
    apiRequest<{
      agreements?: CommissionAgreement[];
      data?: CommissionAgreement[];
      defaultAgreement?: CommissionAgreement | null;
      pagination?: any;
    }>("/api/v1/commission-agreements"),

  createAgreement: (payload: {
    sellerId?: string;
    commissionRatePct: number;
    platformSharePct: number;
  }) =>
    apiRequest<{ message: string; agreement?: CommissionAgreement }>(
      "/api/v1/commission-agreements",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  listCommissions: (params?: { status?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      commissions?: Commission[];
      items?: Commission[];
      data?: Commission[];
      summary?: any;
      pagination?: any;
    }>(`/api/v1/commissions${qs ? `?${qs}` : ""}`);
  },

  getStatement: (commissionId: string) =>
    apiRequest<{ commission?: Commission; data?: Commission }>(
      `/api/v1/commissions/${commissionId}`
    ),

  approveCommission: (commissionId: string) =>
    apiRequest<{ message: string }>(
      `/api/v1/commissions/${commissionId}/approve`,
      {
        method: "POST",
      }
    ),

  createAdjustment: (
    commissionId: string,
    payload: { amount: number | string; reason: string }
  ) =>
    apiRequest<{ message: string }>(
      `/api/v1/commissions/${commissionId}/adjustments`,
      {
        method: "POST",
        body: JSON.stringify({
          amount: String(payload.amount),
          reason: payload.reason,
        }),
      }
    ),

  recordPayment: (
    commissionId: string,
    payload: { amount: number | string; paidOn: string; reference?: string }
  ) =>
    apiRequest<{ message: string }>(
      `/api/v1/commissions/${commissionId}/payments`,
      {
        method: "POST",
        body: JSON.stringify({
          amount: String(payload.amount),
          paidOn: payload.paidOn,
          ...(payload.reference?.trim() ? { reference: payload.reference.trim() } : {}),
        }),
      }
    ),

  exportCommissions: () =>
    downloadCsvFile("/api/v1/commissions/export", "commissions.csv"),
};

export const notificationApi = {
  getUnreadCount: () =>
    apiRequest<{ unreadCount?: number; count?: number; data?: any }>(
      "/api/v1/notifications/unread-count"
    ),

  list: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      items?: InAppNotification[];
      notifications?: InAppNotification[];
      data?: InAppNotification[];
      pagination?: any;
    }>(`/api/v1/notifications${qs ? `?${qs}` : ""}`);
  },

  markRead: (notificationId: string) =>
    apiRequest<{ message: string }>(
      `/api/v1/notifications/${notificationId}/read`,
      {
        method: "PATCH",
      }
    ),

  markAllRead: () =>
    apiRequest<{ message: string }>("/api/v1/notifications/read-all", {
      method: "PATCH",
    }),

  getPreferences: () =>
    apiRequest<{
      preferences?: NotificationPreferenceItem[];
      data?: NotificationPreferenceItem[];
    }>("/api/v1/notifications/preferences"),

  updatePreferences: (payload: {
    notificationType: string;
    isEnabled: boolean;
  }) =>
    apiRequest<{
      message: string;
      preference?: NotificationPreferenceItem;
    }>("/api/v1/notifications/preferences", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export const adminManagementApi = {
  getUsers: (params?: { q?: string; role?: string; status?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.role) query.set("role", params.role);
    if (params?.status) query.set("status", params.status);
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      items?: AdminUser[];
      users?: AdminUser[];
      data?: AdminUser[];
      pagination?: any;
    }>(`/api/v1/admin/users${qs ? `?${qs}` : ""}`);
  },

  getUserById: (id: string) =>
    apiRequest<{ user?: AdminUser; data?: AdminUser }>(`/api/v1/admin/users/${id}`),

  createAdminUser: (payload: { fullName: string; email: string; password: string; role: "admin" | "finance_admin" }) =>
    apiRequest<{ message: string; user?: AdminUser }>(
      "/api/v1/admin/users",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  updateUserStatus: (
    id: string,
    payload:
      | { action: "suspend" | "deactivate" | "reactivate"; reason?: string }
      | { status: "approved" | "suspended" | "deactivated"; reason?: string }
  ) => {
    const action =
      "action" in payload
        ? payload.action
        : payload.status === "approved"
        ? "reactivate"
        : payload.status === "suspended"
        ? "suspend"
        : "deactivate";

    const body: { action: string; reason?: string } = { action };
    if (action === "suspend" || action === "deactivate") {
      body.reason = payload.reason?.trim() || "Administrative action by administrator.";
    }

    return apiRequest<{ message: string }>(
      `/api/v1/admin/users/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      }
    );
  },

  exportUsers: () =>
    downloadCsvFile("/api/v1/admin/users/export", "users.csv"),

  getAuditLogs: (params?: {
    page?: number;
    limit?: number;
    actorId?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.actorId?.trim()) query.set("actorId", params.actorId.trim());
    if (params?.action?.trim()) query.set("action", params.action.trim());
    if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
    if (params?.entityId?.trim()) query.set("entityId", params.entityId.trim());
    const qs = query.toString();
    return apiRequest<{
      items?: AuditLog[];
      logs?: AuditLog[];
      data?: AuditLog[];
      pagination?: any;
    }>(`/api/v1/admin/audit-logs${qs ? `?${qs}` : ""}`);
  },

  // Category Management
  createCategory: (payload: { name: string; description?: string }) =>
    apiRequest<{ message: string; category?: PropertyCategory }>(
      "/api/v1/admin/properties/categories",
      {
        method: "POST",
        body: JSON.stringify({
          name: payload.name.trim(),
          ...(payload.description?.trim() ? { description: payload.description.trim() } : {}),
        }),
      }
    ),

  updateCategory: (id: string, payload: { name?: string; description?: string; is_active?: boolean }) =>
    apiRequest<{ message: string }>(
      `/api/v1/admin/properties/categories/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  // Location Management
  createLocation: (payload: { name: string; sub_city?: string; city?: string }) =>
    apiRequest<{ message: string; location?: PropertyLocation }>(
      "/api/v1/admin/properties/locations",
      {
        method: "POST",
        body: JSON.stringify({
          name: payload.name.trim(),
          ...(payload.sub_city?.trim() ? { sub_city: payload.sub_city.trim() } : {}),
        }),
      }
    ),

  updateLocation: (id: string, payload: { name?: string; sub_city?: string; city?: string; is_active?: boolean }) =>
    apiRequest<{ message: string }>(
      `/api/v1/admin/properties/locations/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
          ...(payload.sub_city !== undefined ? { sub_city: payload.sub_city.trim() } : {}),
          ...(payload.is_active !== undefined ? { is_active: payload.is_active } : {}),
        }),
      }
    ),

  // Admin Property Review
  getPendingProperties: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      items?: Property[];
      properties?: Property[];
      data?: Property[];
      total?: number;
      page?: number;
      limit?: number;
    }>(`/api/v1/admin/properties${qs ? `?${qs}` : ""}`);
  },

  getPendingPropertyById: (propertyId: string) =>
    apiRequest<{ property?: Property; data?: Property }>(
      `/api/v1/admin/properties/${propertyId}`
    ),

  decideProperty: (
    propertyId: string,
    payload: {
      decision: "approve" | "reject" | "approved" | "rejected";
      rejection_reason?: string;
      reason?: string;
    }
  ) => {
    const normalizedDecision =
      payload.decision === "approved"
        ? "approve"
        : payload.decision === "rejected"
        ? "reject"
        : payload.decision;
    const reasonText = (payload.rejection_reason ?? payload.reason)?.trim();
    return apiRequest<{ message: string }>(
      `/api/v1/admin/properties/${propertyId}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify({
          decision: normalizedDecision,
          ...(reasonText ? { rejection_reason: reasonText } : {}),
        }),
      }
    );
  },

  listAllAdminProperties: (params?: {
    page?: number;
    limit?: number;
    q?: string;
    status?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.q?.trim()) query.set("q", params.q.trim());
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{
      items?: Property[];
      properties?: Property[];
      data?: Property[];
      total?: number;
      pagination?: any;
    }>(`/api/v1/admin/properties/all${qs ? `?${qs}` : ""}`);
  },

  exportAdminProperties: () =>
    downloadCsvFile("/api/v1/admin/properties/all/export", "properties.csv"),
};

export const reportApi = {
  getAgentReport: () =>
    apiRequest<{ report?: AgentReport; data?: AgentReport }>(
      "/api/v1/reports/agent"
    ),

  getDeveloperReport: () =>
    apiRequest<{ report?: DeveloperReport; data?: DeveloperReport }>(
      "/api/v1/reports/developer"
    ),

  getAdminReport: () =>
    apiRequest<{ report?: AdminReport; data?: AdminReport }>(
      "/api/v1/reports/admin"
    ),

  getFinanceAdminReport: () =>
    apiRequest<{ report?: FinanceAdminReport; data?: FinanceAdminReport }>(
      "/api/v1/reports/finance-admin"
    ),
};
