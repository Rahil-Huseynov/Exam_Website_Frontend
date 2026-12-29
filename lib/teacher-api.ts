"use client"
import { api, type Subject, type University } from "@/lib/api"

export type ExamStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED"
export type WithdrawalStatus = "PENDING" | "PAID" | "REJECTED"

export type TeacherBalance = {
  students: number
  sales: number
  earned: number
  paid: number
  pending: number
  available: number
}
export type TeacherOverview = TeacherBalance & {
  sharePercent: number
  cardLast4: string
  exams: Partial<Record<ExamStatus, number>>
}
export type TeacherExam = {
  id: string
  title: string
  year: number
  price: number
  durationMinutes: number
  questionCount: number
  questionsTotal: number
  random: boolean
  type: "TEST" | "WRITING"
  status: ExamStatus
  rejectReason: string | null
  author: string
  university: University
  subject: Subject
}
export type TeacherExamRow = TeacherExam & { students: number; sales: number; earned: number }
export type ImageRef = { id: string; url: string; sort: number }
export type ExamQuestionFull = {
  id: string
  text: string
  prompt: string | null
  answerKey: string | null
  correctOptionId: string | null
  correctAnswerText: string | null
  options: { id: string; text: string; images: ImageRef[] }[]
  images: ImageRef[]
}
export type TeacherExamDetail = TeacherExam & { questions: ExamQuestionFull[] }
export type ModerationExam = TeacherExam & { submittedAt: string | null }
export type ModerationExamDetail = ModerationExam & { questions: ExamQuestionFull[] }

export type QuestionPayload = {
  text: string
  prompt?: string
  answerKey?: string
  options?: { text: string; imageUrls: string[] }[]
  correctAnswerText?: string
  imageUrls: string[]
}
export type NewExamPayload = {
  title: string
  universityId: string
  subjectId: string
  year: number
  price: number
  questionCount: number
  durationMinutes: number
  random: boolean
  type: "TEST" | "WRITING"
}

export type TeacherListItem = TeacherBalance & {
  id: number
  firstName: string
  lastName: string
  email: string
  createdAt: string
  examCount: number
}
export type Withdrawal = {
  id: string
  amount: number
  status: WithdrawalStatus
  note: string | null
  createdAt: string
  processedAt: string | null
}
export type AdminWithdrawal = Withdrawal & { teacherId: number; teacherName: string; email: string; bankCard: string }
export type TeacherDetail = Omit<TeacherListItem, "examCount"> & {
  fin: string
  idSerial: string
  phone: string
  bankCard: string
  documents: { id: string; type: "ID_CARD_FRONT" | "ID_CARD_BACK" | "DIPLOMA" }[]
  exams: { id: string; title: string; status: ExamStatus; price: number; sales: number }[]
  withdrawals: Withdrawal[]
}

const id = encodeURIComponent
const post = <T,>(url: string, json?: unknown) => api.send<T>(url, { method: "POST", json })
const patch = <T,>(url: string, json: unknown) => api.send<T>(url, { method: "PATCH", json })
const del = <T,>(url: string) => api.send<T>(url, { method: "DELETE" })

export const teacherApi = {
  overview: () => api.send<TeacherOverview>("/teacher/overview"),
  exams: () => api.send<TeacherExamRow[]>("/teacher/exams"),
  exam: (examId: string) => api.send<TeacherExamDetail>(`/teacher/exams/${id(examId)}`),
  createExam: (data: NewExamPayload) => post<{ id: string }>("/teacher/exams", data),
  updateExam: (examId: string, data: Partial<NewExamPayload>) => patch(`/teacher/exams/${id(examId)}`, data),
  deleteExam: (examId: string) => del(`/teacher/exams/${id(examId)}`),
  addQuestion: (examId: string, data: QuestionPayload) => post(`/teacher/exams/${id(examId)}/questions`, data),
  updateQuestion: (questionId: string, data: QuestionPayload) => patch(`/teacher/questions/${id(questionId)}`, data),
  deleteQuestion: (questionId: string) => del(`/teacher/questions/${id(questionId)}`),
  submit: (examId: string) => post(`/teacher/exams/${id(examId)}/submit`),
  unsubmit: (examId: string) => post(`/teacher/exams/${id(examId)}/unsubmit`),
  withdrawals: () => api.send<Withdrawal[]>("/teacher/withdrawals"),
  requestWithdrawal: (amount: number) => post("/teacher/withdrawals", { amount }),
}

export const moderationApi = {
  list: (status: ExamStatus) => api.send<ModerationExam[]>(`/admin/moderation/exams?status=${status}`),
  detail: (examId: string) => api.send<ModerationExamDetail>(`/admin/moderation/exams/${id(examId)}`),
  approve: (examId: string, submittedAt: string) =>
    post(`/admin/moderation/exams/${id(examId)}/approve`, { submittedAt }),
  reject: (examId: string, submittedAt: string, reason: string) =>
    post(`/admin/moderation/exams/${id(examId)}/reject`, { submittedAt, reason }),
}

export const teacherAdminApi = {
  register: (form: FormData) => api.send<{ ok: true }>("/admin/teachers", { method: "POST", body: form }),
  list: (search: string) => api.send<TeacherListItem[]>(`/admin/teachers?search=${id(search)}`),
  detail: (teacherId: number) => api.send<TeacherDetail>(`/admin/teachers/${teacherId}`),
  /** Each call counts as one view: the server renames the stored file afterwards. */
  document: async (documentId: string) => {
    const res = await api.send<Response>(`/admin/teacher-documents/${id(documentId)}`, {
      rawResponse: true,
      cache: "no-store",
    })
    return res.blob()
  },
  withdrawals: (status?: WithdrawalStatus) =>
    api.send<AdminWithdrawal[]>(`/admin/withdrawals${status ? `?status=${status}` : ""}`),
  pay: (withdrawalId: string) => patch(`/admin/withdrawals/${id(withdrawalId)}/pay`, {}),
  reject: (withdrawalId: string, note: string) => patch(`/admin/withdrawals/${id(withdrawalId)}/reject`, { note }),
}
