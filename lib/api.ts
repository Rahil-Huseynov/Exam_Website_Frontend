"use client"
import { toastApiError } from "@/lib/toast-errors"
import { formatServerMessage } from "@/lib/api-errors"
import { useLocale } from "@/contexts/locale-context"
const API_URL = process.env.NEXT_PUBLIC_API_URL
// ================== TYPES ==================
export interface User {
  id: number
  name: string
  firstName: string
  lastName: string
  email: string
  balance: number
  publicId: string
  role: "client" | "teacher" | "admin" | "superadmin"
}

export type ApiUser = {
  id: number;
  publicId?: string | null;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role?: string | null;
  createdAt?: string;
  balance?: string | number;
  attempts?: any[];
  payments?: any[];
};


export type Feature = { key: string; enabled: boolean };

export type LoginResponse = {
  accessToken?: string
  access_token?: string
  user?: User
  admin?: {
    id: number
    firstName: string
    lastName: string
    email: string
    role: string
  }
}
export interface University {
  id: string
  name: string
  nameAz?: string
  nameEn?: string
  nameRu?: string
  logo?: string | null
}
export interface Subject {
  id: string
  name: string
  nameAz?: string
  nameEn?: string
  nameRu?: string
}
export type AttemptReviewItem = {
  answerId: string
  createdAt: string
  isCorrect: boolean
  flag: boolean
  expiresAt: string
  score: number
  feedback?: string | null
  studentTextAnswer?: string | null
  question: {
    id: string
    text: string
    options: { id: string; text: string; }[]
    correctOptionId: string | null
    correctOptionText: string | null
  }
  selected: { id: string; text: string }
}
export type ExamAttempt = {
  id: string
  status: "IN_PROGRESS" | "FINISHED" | "WAITING_AI"
  startedAt: string
  expiresAt: string
  finishedAt?: string | null
  score: number
  type: "TEST" | "WRITING"
  total: number
  bank: {
    id: string
    title: string
    year: number
    price: number
    type: "TEST" | "WRITING"
    university: { id: string; name: string; nameAz?: string; nameEn?: string; nameRu?: string; logo?: string | null }
    subject: { id: string; name: string; nameAz?: string; nameEn?: string; nameRu?: string }
    topic?: any
  }
}
export type AttemptReviewResponse = {
  attempt: {
    id: string
    status: string
    startedAt: string
    expiresAt: string
    finishedAt?: string | null
    score: number
    total: number
  }
  exam: any
  stats: { total: number; correct: number; wrong: number }
  items: AttemptReviewItem[]
}
export interface QuestionOption {
  id: string
  text: string
}
export type ExamQuestion = {
  id: string
  text: string
  options: { id: string; text: string }[]
}
export interface Question {
  id: string
  text: string
  options: QuestionOption[]
}
export type AdminResultItem = {
  id: string
  status: "IN_PROGRESS" | "FINISHED" | "WAITING_AI"
  startedAt: string
  expiresAt: string
  finishedAt?: string | null
  score: number
  total: number
  user: { id: number; email: string; firstName?: string | null; lastName?: string | null; publicId?: string | null }
  bank: {
    id: string
    title: string
    year: number
    price: any
    university: { id: string; name: string; nameAz?: string; nameEn?: string; nameRu?: string; logo?: string | null }
    subject: { id: string; name: string; nameAz?: string; nameEn?: string; nameRu?: string }
    topic?: any
  }
}
export type AdminResultsResponse = {
  page: number
  limit: number
  total: number
  pages: number
  items: AdminResultItem[]
}
export type AttemptAnswer = {
  id: string
  questionId: string
  selectedOptionId: string
  isCorrect: boolean
  createdAt: string
  question: {
    id: string
    text: string
    correctOptionId: string
    options: { id: string; text: string }[]
  }
  selectedOption: { id: string; text: string }
}
export type AdminListItem = {
  id: number
  email: string
  firstName?: string | null
  lastName?: string | null
  role?: string | null
}
export type LogItem = {
  id: number
  method: string
  url: string
  status: number
  duration: number
  ip?: string | null
  asn?: string | null
  isp?: string | null
  country?: string | null
  region?: string | null
  city?: string | null
  deviceType?: string | null
  browser?: string | null
  browserVer?: string | null
  os?: string | null
  osVersion?: string | null
  userAgent?: string | null
  userId?: number | null
  userName?: string | null
  userRole?: string | null
  createdAt: string
}
export type LogsListResponse = {
  data: LogItem[]
  total: number
}
export type AdminListResponse = {
  users: AdminListItem[]
  totalPages: number
}
export type UpdateAdminPayload = {
  firstName?: string
  lastName?: string
  role?: string
  password?: string
}

export interface Starts {
  totalUsers: number,
  totalExams: number,
  totalAttempts: number,
  totalRevenue: number
}
export interface Exam {
  id: string
  title: string
  subject: Subject
  university: University
  year: number
  price: number
  questionCount: number
  random: boolean
  durationMinutes: number
  type: "TEST" | "WRITING"
  author?: string
  status?: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED"
}
export type NewsAdminItem = {
  id: string
  titleAz: string
  titleEn?: string | null
  titleRu?: string | null
  contentAz: string
  contentEn?: string | null
  contentRu?: string | null
  imageUrl?: string | null
  isPublished: boolean
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  admin?: { id: number; email: string; firstName?: string | null; lastName?: string | null } | null
}
export type NewsAdminListResponse = {
  items: NewsAdminItem[]
  meta: { page: number; limit: number; total: number; pages: number }
}
export type CreateNewsPayload = {
  titleAz: string
  titleEn?: string | null
  titleRu?: string | null
  contentAz: string
  contentEn?: string | null
  contentRu?: string | null
  imageUrl?: string | null
  isPublished?: boolean
}
export type UpdateNewsPayload = Partial<CreateNewsPayload>
export type BalanceTxnType = "EXAM_PURCHASE" | "ADMIN_TOPUP"
export type BalanceTransactionItem = {
  id: string
  userId: number
  adminId?: number | null
  amount: string
  currency: string
  type: BalanceTxnType
  note?: string | null
  createdAt: string
  bank?: { id: string; title: string; year: number; price: any } | null
  attempt?: { id: string; startedAt: string; finishedAt?: string | null; status: "IN_PROGRESS" | "FINISHED" | "WAITING_AI" } | null
  admin?: { id: number; email: string; firstName?: string | null; lastName?: string | null; role?: string | null } | null
}
export type BalanceHistoryResponse = {
  page: number
  limit: number
  total: number
  totalSpent: number
  totalTransactions: number
  items: BalanceTransactionItem[]
}
export type DraftOption = { tempOptionId: string; text: string }
export type DraftQuestion = { tempId: string; text: string; options: DraftOption[]; clipUrls?: string[]; correctAnswerText?: string }
export type ImportDirectPayload = {
  questions: Array<{
    text: string
    options: Array<{ text: string }>
    correctAnswerText?: string
    imageUrls?: string[]
  }>
}
export type AdminTopUpByPublicIdResponse = {
  ok: true
  added: string
  user: { id: number; publicId: string; email: string; firstName?: string | null; lastName?: string | null; balance: string }
}
export type AdminSignupResponse = {
  ok: true
  admin: { id: number; email: string; firstName?: string | null; lastName?: string | null; role: string }
}
export type PublicNewsItem = {
  id: string
  title: string
  content: string
  imageUrl?: string | null
  isPublished: boolean
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  lang: "az" | "en" | "ru"
}
export type PublicNewsListResponse = {
  items: PublicNewsItem[]
  meta: { page: number; limit: number; total: number; pages: number }
}
export interface AdminQuestion {
  id: string;
  text: string;
  html?: string;
  type: "MULTIPLE_CHOICE" | "OPEN_ENDED";
  options: Array<{
    id: string;
    text: string;
    html?: string;
    imageUrls: string[];
  }>;
  images: string[];
  correctAnswerText: string;
  correctAnswerHtml?: string;
  imageUrls: string[];
}
export type ListBankQuestionsResponse = {
  bankId: string
  questions: AdminQuestion[]
}
export type UpdateQuestionPayload = {
  text?: string
  options?: Array<{ text: string }>
  correctAnswerText?: string
}
export type CreateQuestionPayload = {
  text: string
  options: Array<{ text: string }>
  correctAnswerText?: string
}
export interface CreateQuestionRequest {
  text: string;
  html?: string;
  options: Array<{
    text: string;
    html?: string;
  }>;
  correctAnswerText: string;
  correctAnswerHtml?: string;
}
export type UpdateExamPayload = { title?: string; year?: number; price?: number; questionCount?: number; random?: boolean; durationMinutes: number }
export type DeleteOkResponse = { ok: boolean }
export type CreateExamTokenResponse = { ok: true; token: string; expiresAt: string }
export type CreateAttemptResponse = { attemptId: string }
export type AnswerResponse = { isCorrect: boolean; answerId: string }
export type FinishResponse = { attemptId: string; status: string; score: number; total: number }
export type UserAttemptsResponse = { attempts: any[] }
export type AttemptSummary = {
  attemptId: string
  status: string
  expiresAt: string
  startedAt: string
  finishedAt?: string
  answered: number
  correct: number
  score?: number
  total?: number
}
export type AttemptQuestion = {
  id: string
  text: string
  options: { id: string; text: string }[]
}
export type AttemptQuestionsResponse = { questions: AttemptQuestion[] }
// ================== API CLIENT ==================
class ApiClient {
  private token: string | null = null
  setToken(token: string) {
    this.token = token
    if (typeof window !== "undefined") {
      localStorage.setItem("accessToken", token)
    }
  }
  getToken() {
    return this.token
  }
  clearToken() {
    this.token = null
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken")
    }
  }
  // ------------------ helpers (locale) ------------------
  private getLocale(): "az" | "en" | "ru" {
    if (typeof window === "undefined") return "en"
    // Same source of truth as LocaleProvider: the language in the URL.
    const fromUrl = window.location.pathname.split("/")[1]
    if (fromUrl === "az" || fromUrl === "en" || fromUrl === "ru") return fromUrl
    const ls =
      window.localStorage.getItem("locale") ||
      window.localStorage.getItem("lang") ||
      window.localStorage.getItem("NEXT_LOCALE")
    if (ls === "az" || ls === "en" || ls === "ru") return ls
    const cookie = document.cookie || ""
    const pick = (key: string) => {
      const m = cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`))
      return m ? decodeURIComponent(m[1]) : ""
    }
    const ck = pick("locale") || pick("lang") || pick("NEXT_LOCALE")
    if (ck === "az" || ck === "en" || ck === "ru") return ck
    return "az"
  }
  private pickLang(az: string, en: string, ru: string) {
    const l = this.getLocale()
    return l === "az" ? az : l === "ru" ? ru : en
  }
  private pickFrom3Lang(serverMsg: string) {
    const msg = String(serverMsg || "").trim()
    if (!msg) return ""
    const s = msg.replace(/\r/g, "")
    const hasMarkers = /AZ:\s*/i.test(s) && /EN:\s*/i.test(s) && /RU:\s*/i.test(s)
    if (!hasMarkers) return msg
    const extract = (tag: "AZ" | "EN" | "RU") => {
      const re = new RegExp(`${tag}:\\s*([\\s\\S]*?)(?=\\n(?:AZ|EN|RU):\\s*|$)`, "i")
      const m = s.match(re)
      return (m?.[1] || "").trim()
    }
    const az = extract("AZ")
    const en = extract("EN")
    const ru = extract("RU")
    return this.pickLang(az || msg, en || msg, ru || msg)
  }
  private getDefaultErrMsg(status: number, serverMsg?: string) {
    if (serverMsg && String(serverMsg).trim()) {
      return this.pickFrom3Lang(String(serverMsg).trim())
    }
    if (status === 0) {
      return this.pickLang(
        "Şəbəkə xətası. İnterneti yoxlayın.",
        "Network error. Check your internet connection.",
        "Ошибка сети. Проверьте интернет-соединение.",
      )
    }
    if (status === 400) {
      return this.pickLang("Göndərilən məlumat düzgün deyil.", "Invalid request data.", "Неверные данные запроса.")
    }
    if (status === 401) {
      return this.pickLang(
        "Sessiya bitib. Yenidən daxil olun.",
        "Session expired. Please log in again.",
        "Сессия истекла. Войдите снова.",
      )
    }
    if (status === 403) {
      return this.pickLang(
        "Bu əməliyyat üçün icazəniz yoxdur.",
        "You don’t have permission for this action.",
        "У вас нет прав на это действие.",
      )
    }
    if (status === 404) {
      return this.pickLang("Resurs tapılmadı.", "Resource not found.", "Ресурс не найден.")
    }
    if (status >= 500) {
      return this.pickLang(
        "Server xətası. Bir az sonra yenidən yoxlayın.",
        "Server error. Please try again later.",
        "Ошибка сервера. Попробуйте позже.",
      )
    }
    return this.pickLang("Xəta baş verdi.", "Something went wrong.", "Произошла ошибка.")
  }
  private toastRequestError(message: string) {
    toastApiError(message)
  }
  private async request<T>(
    endpoint: string,
    options: (Omit<RequestInit, "body"> & { body?: BodyInit | null; json?: any; skipToast?: boolean; rawResponse?: boolean }) = {},
  ): Promise<T> {
    if (!API_URL) {
      const msg = this.pickLang(
        "NEXT_PUBLIC_API_URL tapılmadı. .env-də set et.",
        "NEXT_PUBLIC_API_URL is missing. Set it in .env.",
        "NEXT_PUBLIC_API_URL не найден. Укажите в .env.",
      )
      if (typeof window !== "undefined" && !options.skipToast) {
        this.toastRequestError(msg)
      }
      throw new Error("NEXT_PUBLIC_API_URL tapılmadı. .env-də set et.")
    }
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> | undefined),
    }
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData
    if (!isFormData) headers["Content-Type"] = headers["Content-Type"] ?? "application/json"
    if (process.env.NEXT_PUBLIC_API_KEY) headers["x-api-key"] = process.env.NEXT_PUBLIC_API_KEY
    if (this.token) headers["Authorization"] = `Bearer ${this.token}`
    const bodyToSend: BodyInit | null | undefined =
      options.json !== undefined ? JSON.stringify(options.json) : options.body
    let res: Response
    try {
      res = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
        body: bodyToSend,
      })
    } catch {
      const message = this.getDefaultErrMsg(0)
      if (typeof window !== "undefined" && !options.skipToast) {
        this.toastRequestError(message)
      }
      throw new Error("Network error")
    }
    if (!res.ok) {
      const contentType = res.headers.get("content-type") || ""
      let serverMsg: any = ""
      try {
        if (contentType.includes("application/json")) {
          const j: any = await res.json()
          serverMsg = j?.message || j?.error || ""
        } else {
          serverMsg = await res.text()
        }
      } catch {
        serverMsg = ""
      }
      let message = serverMsg
        ? formatServerMessage(serverMsg, this.getLocale() as "az" | "en" | "ru")
        : this.getDefaultErrMsg(res.status)
      // class-validator sends an array; the checks below expect text.
      if (Array.isArray(serverMsg)) serverMsg = serverMsg.join("\n")
      if (
        serverMsg &&
        serverMsg.toLowerCase().includes("balans") &&
        (serverMsg.toLowerCase().includes("kifayət") || serverMsg.toLowerCase().includes("kifayet"))
      ) {
        message = this.pickLang(
          "Balansda kifayət qədər vəsait yoxdur",
          "Insufficient balance",
          "Недостаточно средств на балансе",
        )
      }
      const locale = this.getLocale()

      const publicNoAuthEndpoints = [
        `/${locale}/`,
        `/${locale}/faq`,
        `/${locale}/contact-us`,
      ]

      const suppress401OnAuth =
        res.status === 401 &&
        (
          endpoint.startsWith("/auth/") ||
          publicNoAuthEndpoints.includes(endpoint)
        )

      const shouldToast =
        typeof window !== "undefined" &&
        !options.skipToast &&
        !suppress401OnAuth

      if (shouldToast) {
        this.toastRequestError(message)
      }

      const error = new Error(`${message} (Status: ${res.status}`) as Error & {
        status?: number
        statusCode?: number
        response?: {
          status: number
          data: any
        }
      }

      error.status = res.status
      error.statusCode = res.status
      error.response = {
        status: res.status,
        data: {
          message: serverMsg,
          statusCode: res.status,
        },
      }

      throw error
    }
    if ((options as any).rawResponse) {
      return res as unknown as T
    }
    const text = await res.text()
    return (text ? JSON.parse(text) : {}) as T
  }
  /** Authenticated request for feature modules (see lib/teacher-api.ts). */
  send<T>(endpoint: string, options: Parameters<ApiClient["request"]>[1] = {}) {
    return this.request<T>(endpoint, options)
  }
  // ================== AUTH ==================
  async login(email: string, password: string) {
    const data = await this.request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      skipToast: true,
    })
    const token = data.accessToken || (data as any).access_token
    if (token) this.setToken(token)
    return data
  }
  async adminTopUpByPublicId(publicId: string, amount: number) {
    return this.request<AdminTopUpByPublicIdResponse>("/auth/admin/topup-by-publicid", {
      method: "POST",
      json: { publicId, amount },
    })
  }
  async adminSignup(payload: { email: string; password: string; firstName?: string; lastName?: string; role?: string }) {
    return this.request<AdminSignupResponse>("/auth/admin/signup", {
      method: "POST",
      json: payload,
    })
  }
  async register(email: string, password: string, firstName: string, lastName?: string) {
    return this.request<{ success: boolean; email?: string; error?: string }>("/auth/user/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, firstName, lastName }),
    })
  }
  async getProfile() {
    return this.request<User>("/auth/me")
  }

  async getNewsShare(id: string): Promise<PublicNewsItem> {
    return this.request(`news/${id}?lang=az`, { method: "GET" })
  }

  async getNewsById(id: string, lang: "az" | "en" | "ru" = "az") {
    const qs = new URLSearchParams({ lang }).toString()
    return this.request<PublicNewsItem>(`/news/${encodeURIComponent(id)}?${qs}`)
  }
  async getDataStarts() {
    return this.request<Starts>("/admin/stats")
  }
  async getUsers(params: { page: number; limit: number; search?: string }) {
    const q = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
    });
    if (params.search) q.set("search", params.search);
    return this.request<{
      users: ApiUser[];
      totalCount: number;
      totalPages: number;
      currentPage: number;
    }>(`/auth/users?${q.toString()}`);
  }

  async getUserFull(userId: number) {
    return this.request<any>(`/auth/users/${userId}/full`);
  }

  async forgotPassword(email: string) {
    return this.request<{ message?: string }>(`/auth/forgot-password`, {
      method: "POST",
      json: { email },
    })
  }
  async resetPassword(token: string, newPassword: string) {
    return this.request<{ message?: string }>(`/auth/reset-password`, {
      method: "POST",
      json: { token, newPassword },
    })
  }
  async checkResetToken(token: string) {
    const qs = new URLSearchParams({ token }).toString()
    return this.request<{ valid: boolean }>(`/auth/check-token?${qs}`, { method: "GET" })
  }
  // ================== EMAIL VERIFY ==================
  async verifyEmail(email: string, code: string) {
    return this.request<{ success: boolean; error?: string }>("/auth/user/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    })
  }
  async resendVerificationCode(email: string) {
    return this.request<{ success: boolean; error?: string }>("/auth/user/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    })
  }
  // ================== UNIVERSITIES ==================
  async getUniversities() {
    return this.request<University[]>("/questions/universities")
  }
  async createUniversity(name: string, nameAz?: string, nameEn?: string, nameRu?: string) {
    return this.request<University>("/questions/university", {
      method: "POST",
      body: JSON.stringify({ name, nameAz, nameEn, nameRu }),
    })
  }
  async uploadUniversityLogo(universityId: string, file: File) {
    const fd = new FormData()
    fd.append("file", file)
    return this.request<University>(`/questions/university/${encodeURIComponent(universityId)}/logo`, {
      method: "POST",
      body: fd,
    })
  }

  async getExamById(id: string): Promise<Exam> {
    return this.request(`/banks/${id}`)
  }
  async updateUniversity(
    universityId: string,
    data: { name?: string; nameAz?: string; nameEn?: string; nameRu?: string; logo?: string | null },
  ) {
    return this.request<University>(`/questions/university/${encodeURIComponent(universityId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }
  async deleteUniversity(universityId: string) {
    return this.request<DeleteOkResponse>(`/questions/university/${encodeURIComponent(universityId)}`, {
      method: "DELETE",
    })
  }
  // ================== SUBJECTS ==================
  async getSubjects() {
    return this.request<Subject[]>("/questions/subjects")
  }
  async createSubject(name: string, nameAz?: string, nameEn?: string, nameRu?: string) {
    return this.request<Subject>("/questions/subject", {
      method: "POST",
      body: JSON.stringify({ name, nameAz, nameEn, nameRu }),
    })
  }
  async updateSubject(
    subjectId: string,
    data: { name?: string; nameAz?: string; nameEn?: string; nameRu?: string },
  ) {
    return this.request<Subject>(`/questions/subject/${encodeURIComponent(subjectId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }
  async deleteSubject(subjectId: string) {
    return this.request<DeleteOkResponse>(`/questions/subject/${encodeURIComponent(subjectId)}`, {
      method: "DELETE",
    })
  }
  // ================== EXAMS / QUESTIONS ==================
  async getExamsByFilter(universityId?: string, subjectId?: string, year?: number) {
    const params = new URLSearchParams()
    if (universityId) params.append("universityId", String(universityId))
    if (subjectId) params.append("subjectId", String(subjectId))
    if (year) params.append("year", String(year))
    const qs = params.toString()
    return this.request<Exam[]>(`/questions/exams${qs ? `?${qs}` : ""}`)
  }
  async updateExam(bankId: string, payload: UpdateExamPayload) {
    return this.request<Exam>(`/questions/bank/${encodeURIComponent(bankId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    })
  }
  async getUserExamAttempts(userId: number, status?: string | string[]) {
    const params = new URLSearchParams();
    if (status) {
      if (Array.isArray(status)) {
        status.forEach(s => params.append('status', s));
      } else {
        params.append('status', status);
      }
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<{ attempts: any[] }>(`/users/${encodeURIComponent(String(userId))}/attempts${qs}`);
  }
  async getAttemptReview(attemptId: string, userId: number) {
    return this.request<AttemptReviewResponse>(
      `/attempts/${encodeURIComponent(attemptId)}/review?userId=${encodeURIComponent(String(userId))}`,
    )
  }
  async getExamYears(params: { universityId?: string; subjectId?: string } = {}) {
    const sp = new URLSearchParams()
    if (params.universityId) sp.set("universityId", params.universityId)
    if (params.subjectId) sp.set("subjectId", params.subjectId)
    const query = sp.toString()
    const data = await this.request<{ years: number[] }>("/questions/years" + (query ? "?" + query : ""))
    return data.years || []
  }
  async getExamYearsByUniversity(universityId: string, subjectId?: string) {
    const params: { universityId?: string; subjectId?: string } = {};
    if (universityId) params.universityId = universityId;
    if (subjectId) params.subjectId = subjectId;
    return this.getExamYears(params);
  }
  async createExam(data: { title: string; universityId: string; subjectId: string; year: number; price: number; questionCount: number; random: boolean; durationMinutes: number; type: "TEST" | "WRITING" }) {
    return this.request<Exam>("/questions/exam", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }
  async getExamQuestions(examId: string) {
    if (!examId || examId === "NaN" || examId === "undefined" || examId === "null") {
      throw new Error(`Invalid examId: "${examId}"`)
    }
    return this.request<any>(`/questions/exam/${encodeURIComponent(examId)}`)
  }
  async importQuestionsDirect(bankId: string, payload: ImportDirectPayload) {
    return this.request<{ count: number; questions: { id: string }[] }>(
      `/banks/${encodeURIComponent(bankId)}/questions/import-direct`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    )
  }
  // ================== ADMIN: QUESTIONS CRUD ==================
  async listBankQuestions(bankId: string) {
    return this.request<ListBankQuestionsResponse>(`/questions/bank/${encodeURIComponent(bankId)}/questions`)
  }
  async createQuestion(bankId: string, payload: CreateQuestionPayload) {
    return this.request<AdminQuestion>(`/questions/bank/${encodeURIComponent(bankId)}/question`, {
      method: "POST",
      body: JSON.stringify(payload),
    })
  }
  async updateQuestion(questionId: string, payload: UpdateQuestionPayload) {
    return this.request<AdminQuestion>(`/questions/question/${encodeURIComponent(questionId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    })
  }
  async deleteQuestion(questionId: string) {
    return this.request<DeleteOkResponse>(`/questions/question/${encodeURIComponent(questionId)}`, {
      method: "DELETE",
    })
  }
  async deleteBank(bankId: string) {
    return this.request<DeleteOkResponse>(`/questions/bank/${encodeURIComponent(bankId)}`, {
      method: "DELETE",
    })
  }
  // ================== ATTEMPTS ==================
  async createAttempt(bankId: string, userId: number, token: string) {
    return this.request<CreateAttemptResponse>(`/banks/${encodeURIComponent(bankId)}/attempts`, {
      method: "POST",
      json: { userId, token },
    })
  }
  async setAttemptFlag(
    attemptId: string,
    questionId: string,
    flag: boolean
  ): Promise<void> {
    await this.request<void>(
      `/attempts/${attemptId}/answers/${questionId}/flag`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flag }),
      }
    )
  }
  async revokeExamToken(bankId: string, userId: number, token: string) {
    return this.request<{ ok: true; revoked: boolean }>(`/banks/${encodeURIComponent(bankId)}/exam-token/revoke`, {
      method: "POST",
      json: { userId, token },
    })
  }
  async getUserAttempts(userId: number) {
    return this.request<UserAttemptsResponse>(`/users/${userId}/attempts`)
  }
  async getExams(params: {
    universityId?: string
    subjectId?: string
    year?: number
    search?: string
    page?: number
    limit?: number
  } = {}) {
    const sp = new URLSearchParams()
    if (params.universityId) sp.set("universityId", params.universityId)
    if (params.subjectId) sp.set("subjectId", params.subjectId)
    if (params.year) sp.set("year", String(params.year))
    if (params.search) sp.set("search", params.search)
    if (params.page) sp.set("page", String(params.page))
    if (params.limit) sp.set("limit", String(params.limit))
    const query = sp.toString()
    return this.request<Exam[]>(`/questions/exams${query ? "?" + query : ""}`)
  }
  async getExamsForAdmin(params: {
    universityId?: string
    subjectId?: string
    year?: number
    search?: string
    page?: number
    limit?: number
  } = {}) {
    const sp = new URLSearchParams()
    if (params.universityId) sp.set("universityId", params.universityId)
    if (params.subjectId) sp.set("subjectId", params.subjectId)
    if (params.year) sp.set("year", String(params.year))
    if (params.search) sp.set("search", params.search)
    if (params.page) sp.set("page", String(params.page))
    if (params.limit) sp.set("limit", String(params.limit))
    const query = sp.toString()
    return this.request<Exam[]>(`/questions/exams-admin${query ? "?" + query : ""}`)
  }
  async createExamToken(bankId: string, userId: number | string) {
    return this.request<{ ok: true; token: string; expiresAt: string }>(
      `/banks/${bankId}/exam-token`,
      { method: "POST", json: { userId } }
    )
  }
  async createAttemptWithToken(bankId: string, userId: number, token: string) {
    return this.request<CreateAttemptResponse>(`/banks/${encodeURIComponent(bankId)}/attempts`, {
      method: "POST",
      json: { userId, token },
    })
  }
  async deleteExamToken(bankId: string, userId: number, token: string, keepalive = false) {
    return this.request<{ ok: true; deleted: boolean }>(`/banks/${encodeURIComponent(bankId)}/exam-token/delete`, {
      method: "POST",
      json: { userId, token },
      keepalive,
    })
  }
  async getAttemptQuestions(attemptId: string, userId: number) {
    return this.request<{ questions: ExamQuestion[] }>(
      `/attempts/${encodeURIComponent(attemptId)}/questions?userId=${encodeURIComponent(String(userId))}`,
    )
  }
  async answerAttempt(
    attemptId: string,
    questionId: string,
    selectedOptionId?: string | null,
    studentTextAnswer?: string | null,
    flag: boolean = false
  ) {
    const payload: Record<string, any> = { questionId, flag }
    if (selectedOptionId != null) payload.selectedOptionId = selectedOptionId
    if (studentTextAnswer != null) payload.studentTextAnswer = studentTextAnswer
    return this.request<AnswerResponse>(
      `/attempts/${encodeURIComponent(attemptId)}/answer`,
      { method: "POST", json: payload }
    )
  }
  async setFlagAttempt(attemptId: string, questionId: string, flag: boolean) {
    return this.request(
      `/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}/flag`,
      {
        method: "POST",
        json: { flag },
      },
    )
  }
  async finishAttempt(attemptId: string) {
    return this.request<{ attemptId: string; status: string; score: number; total: number }>(
      `/attempts/${encodeURIComponent(attemptId)}/finish`,
      { method: "POST" },
    )
  }
  async getAttemptSummary(attemptId: string) {
    return this.request<AttemptSummary>(`/attempts/${encodeURIComponent(attemptId)}/summary`)
  }
  async getAttemptAnswers(attemptId: string) {
    return this.request<{ answers: AttemptAnswer[] }>(`/attempts/${encodeURIComponent(attemptId)}/answers`)
  }
  async adminGetUserByPublicId(publicId: string) {
    const qs = new URLSearchParams({ publicId }).toString()
    return this.request<{ ok: true; user: any }>(`/auth/admin/user-by-publicid?${qs}`)
  }
  async getAdmins(page = 1, limit = 50, search = "") {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit), search }).toString()
    return this.request<AdminListResponse>(`/auth/admins?${qs}`)
  }
  async updateAdmin(id: number, payload: UpdateAdminPayload) {
    return this.request<AdminListItem>(`/auth/admin/${id}`, {
      method: "PUT",
      json: payload,
    })
  }
  async deleteAdmin(id: number) {
    return this.request<{ ok?: boolean; message?: string }>(`/auth/admin/${id}`, {
      method: "DELETE",
    })
  }
  async getBalanceHistory(userId: number, page = 1, limit = 50) {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) }).toString()
    return this.request<BalanceHistoryResponse>(`/auth/users/${encodeURIComponent(String(userId))}/balance-history?${qs}`)
  }
  // ================== PROFILE ==================
  async updateUser(userId: number, payload: { firstName?: string; lastName?: string; email?: string }) {
    return this.request<any>(`/auth/users/${encodeURIComponent(String(userId))}`, {
      method: "PUT",
      json: payload,
    })
  }
  async changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ message: string }>(`/auth/users/password`, {
      method: "PATCH",
      json: { currentPassword, newPassword },
    })
  }
  // ================== NEWS ==================
  async adminListNews(page = 1, limit = 20) {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) }).toString()
    return this.request<NewsAdminListResponse>(`/news/admin/all?${qs}`)
  }
  async listNews(lang: "az" | "en" | "ru", page = 1, limit = 20) {
    const qs = new URLSearchParams({
      lang,
      page: String(page),
      limit: String(limit),
    }).toString()
    return this.request<PublicNewsListResponse>(`/news?${qs}`)
  }
  async adminCreateNews(payload: CreateNewsPayload) {
    return this.request<NewsAdminItem>(`/news/admin`, { method: "POST", json: payload })
  }
  async adminUpdateNews(id: string, payload: UpdateNewsPayload) {
    return this.request<NewsAdminItem>(`/news/admin/${encodeURIComponent(id)}`, { method: "PATCH", json: payload })
  }
  async adminPublishNews(id: string) {
    return this.request<NewsAdminItem>(`/news/admin/${encodeURIComponent(id)}/publish`, { method: "PATCH" })
  }
  async adminUploadNewsImage(file: File) {
    const fd = new FormData()
    fd.append("file", file)
    return this.request<{ url: string }>(`/news/admin/upload-image`, {
      method: "POST",
      body: fd,
    })
  }
  async adminDeleteNews(id: string) {
    return this.request<{ ok: true }>(`/news/admin/${encodeURIComponent(id)}`, {
      method: "DELETE",
    })
  }
  // ================== CONTACT ==================
  async sendContact(payload: { name: string; email: string; message: string; subject?: unknown; phone?: string }) {
    const cleanPayload = {
      name: payload.name,
      email: payload.email,
      message: payload.message,
      phone: payload.phone,
      ...(typeof payload.subject === "string" && payload.subject.trim()
        ? { subject: payload.subject.trim() }
        : {}),
    }
    return this.request<{ ok: boolean; message?: unknown }>("/emails/contact", {
      method: "POST",
      json: cleanPayload,
    })
  }
  // ================== LOGS ==================
  async getLogs(page = 1, limit = 20) {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) }).toString()
    return this.request<LogsListResponse>(`/logs?${qs}`)
  }
  async adminListResults(params?: { page?: number; limit?: number; q?: string; status?: "FINISHED" | "IN_PROGRESS" | "WAITING_AI" }) {
    const sp = new URLSearchParams()
    sp.set("page", String(params?.page ?? 1))
    sp.set("limit", String(params?.limit ?? 20))
    if (params?.q) sp.set("q", params.q)
    if (params?.status) sp.set("status", params.status)
    return this.request<AdminResultsResponse>(`/admin/results?${sp.toString()}`)
  }
  // ================== PDF Converter ==================
  async pdfConverter(
    file: File,
    onProgress: (p: number) => void,
    onDone: (downloadUrl: string) => void,
    onError: (msg: string) => void
  ) {
    const formData = new FormData();
    formData.append("file", file);
    let res: Response;
    try {
      // rawResponse: true -> request Response obyektini qaytaracaq, JSON parse etməyəcək
      res = await this.request<Response>("/pdfconverter/upload", {
        method: "POST",
        body: formData,
        rawResponse: true,
        skipToast: true, // stream zamanı toast-ları avtomatik göstərməyək
      });
    } catch (e: any) {
      onError("Şəbəkə xətası: " + (e?.message || String(e)));
      return;
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      onError(`Server xətası: ${res.status} ${txt}`);
      return;
    }
    const reader = (res as any).body?.getReader?.();
    const decoder = new TextDecoder();
    let buffer = "";
    if (reader) {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";
          for (const part of parts) {
            const line = part.trim();
            if (!line) continue;
            const prefix = "data:";
            if (line.startsWith(prefix)) {
              const data = line.slice(prefix.length).trim();
              if (data.startsWith("done:")) {
                const filename = data.slice("done:".length).trim();
                onProgress(100);
                const base = (process.env.NEXT_PUBLIC_API_URL_FOR_IMAGE?.replace(/\/$/, "")) || window.location.origin;
                onDone(`${base}/uploads/pdf-read/${encodeURIComponent(filename)}`);
                return;
              } else if (data === "error") {
                onError("Server xətası");
                return;
              } else {
                const n = Number(data);
                if (!Number.isNaN(n)) onProgress(n);
              }
            } else {
              const n = Number(line);
              if (!Number.isNaN(n)) onProgress(n);
            }
          }
        }
        if (buffer) {
          const line = buffer.trim();
          if (line.startsWith("data: ")) {
            const data = line.slice("data: ".length).trim();
            if (data.startsWith("done:")) {
              const filename = data.slice("done:".length).trim();
              const base = window.location.origin;
              onDone(`${base}/pdfconverter/download/${encodeURIComponent(filename)}`);
              onProgress(100);
              return;
            } else if (!Number.isNaN(Number(data))) {
              onProgress(Number(data));
              return;
            } else if (data === "error") {
              onError("Server xətası");
              return;
            }
          }
        }
        onError("Stream bitdi amma 'done' mesajı alınmadı");
      } catch (e: any) {
        onError("Stream oxunarkən xəta: " + (e?.message || String(e)));
      }
    } else {
      try {
        const text = await res.text();
        const m = text.match(/done:([^\s\r\n]+)/);
        if (m) {
          const filename = m[1];
          const base = window.location.origin;
          onDone(`${base}/pdfconverter/download/${encodeURIComponent(filename)}`);
          onProgress(100);
          return;
        }
        const all = Array.from(text.matchAll(/data:\s*([^\s\r\n]+)/g));
        if (all.length) {
          const last = all[all.length - 1][1];
          if (last === "error") {
            onError("Server xətası");
            return;
          }
          if (last.startsWith("done:")) {
            const filename = last.slice("done:".length);
            const base = window.location.origin;
            onDone(`${base}/pdfconverter/download/${encodeURIComponent(filename)}`);
            onProgress(100);
            return;
          }
          const n = Number(last);
          if (!Number.isNaN(n)) {
            onProgress(n);
            return;
          }
        }
        onError("Server cavabı pars edilə bilmədi");
      } catch (e: any) {
        onError("Cavab oxunarkən xəta: " + (e?.message || String(e)));
      }
    }
  }

  // ================== FEATURE ==================
  async getFeature(key: string): Promise<Feature> {
    return this.request<Feature>(`/feature/${encodeURIComponent(key)}`);
  }

  async setFeature(key: string, enabled: boolean): Promise<Feature> {
    return this.request<Feature>('/feature', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ key, enabled }),
    });
  }

  async listFeatures(): Promise<Feature[]> {
    return this.request<Feature[]>('/feature');
  }


  // ================== PAYMENT ==================
  async createPayment(payload: {
    amount: number
    order_id: string
    description?: string
    userId?: number
  }) {
    return this.request<any>("/payment/create", {
      method: "POST",
      json: payload,
    })
  }

  async checkPaymentStatus(payload: {
    transaction?: string
    order_id?: string
  }) {
    return this.request<any>("/payment/check-status", {
      method: "POST",
      json: payload,
    })
  }


}
export const api = new ApiClient()