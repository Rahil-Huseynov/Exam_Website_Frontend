import type React from "react"
import type { Metadata } from "next"
import TeacherShell from "./TeacherShell"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return <TeacherShell>{children}</TeacherShell>
}
