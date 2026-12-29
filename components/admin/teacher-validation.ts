/** Mirrors RegisterTeacherDto on the backend. Returns the i18n key of the first problem. */
const compact = (v: string) => v.replace(/[\s-]/g, "").toUpperCase()

function passesLuhn(card: string) {
  let sum = 0
  for (let i = 0; i < card.length; i++) {
    let d = Number(card[card.length - 1 - i])
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2
    sum += d
  }
  return sum % 10 === 0
}

export function validateTeacher(data: FormData) {
  const value = (name: string) => String(data.get(name) ?? "").trim()
  const checks = [
    { field: "firstName", ok: value("firstName").length >= 2, key: "teacher.invalid.firstName" },
    { field: "lastName", ok: value("lastName").length >= 2, key: "teacher.invalid.lastName" },
    { field: "email", ok: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value("email")), key: "teacher.invalid.email" },
    { field: "password", ok: value("password").length >= 8 && value("password").length <= 128, key: "teacher.invalid.password" },
    { field: "fin", ok: /^[A-Z0-9]{7}$/.test(compact(value("fin"))), key: "teacher.invalid.fin" },
    { field: "idSerial", ok: /^[A-Z]{2,3}\d{6,8}$/.test(compact(value("idSerial"))), key: "teacher.invalid.idSerial" },
    { field: "phone", ok: /^\+?\d{9,15}$/.test(compact(value("phone"))), key: "teacher.invalid.phone" },
    { field: "bankCard", ok: /^\d{16}$/.test(compact(value("bankCard"))), key: "teacher.invalid.bankCard" },
    { field: "bankCard", ok: passesLuhn(compact(value("bankCard"))), key: "teacher.invalid.bankCardNumber" },
  ] as const
  return checks.find((c) => !c.ok) ?? null
}
