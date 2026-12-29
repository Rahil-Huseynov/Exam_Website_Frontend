/** Turns server error messages (strings or class-validator arrays) into readable az/en/ru text. */
type Lang = "az" | "en" | "ru"
type Tri = [string, string, string]

const pick = (lang: Lang, tri: Tri) => tri[lang === "az" ? 0 : lang === "ru" ? 2 : 1]

const FIELDS: Record<string, Tri> = {
  email: ["E-poçt", "Email", "E-mail"],
  password: ["Şifrə", "Password", "Пароль"],
  firstName: ["Ad", "First name", "Имя"],
  lastName: ["Soyad", "Last name", "Фамилия"],
  fin: ["FİN", "FIN", "ФИН"],
  idSerial: ["Vəsiqə seriyası", "ID serial", "Серия удостоверения"],
  phone: ["Telefon", "Phone", "Телефон"],
  bankCard: ["Bank kartı", "Bank card", "Банковская карта"],
  title: ["Başlıq", "Title", "Название"],
  year: ["İl", "Year", "Год"],
  price: ["Qiymət", "Price", "Цена"],
  questionCount: ["Sual sayı", "Question count", "Количество вопросов"],
  durationMinutes: ["Müddət", "Duration", "Длительность"],
  universityId: ["İmtahan növü", "Exam type", "Тип экзамена"],
  subjectId: ["Fənn", "Subject", "Предмет"],
  amount: ["Məbləğ", "Amount", "Сумма"],
  reason: ["Səbəb", "Reason", "Причина"],
  text: ["Mətn", "Text", "Текст"],
}

const RULES: [RegExp, (m: RegExpMatchArray, field: (name: string) => string) => Tri][] = [
  [/^property (\S+) should not exist$/, (m) => [`Server «${m[1]}» sahəsini qəbul etmir. Backend-i yeniləyib yenidən başladın.`, `The server does not accept "${m[1]}". Update and restart the backend.`, `Сервер не принимает поле «${m[1]}». Обновите и перезапустите backend.`]],
  [/^Unexpected field/i, () => ["Server bu qədər fayl qəbul etmir. Backend-i yeniləyib yenidən başladın.", "The server does not accept these files. Update and restart the backend.", "Сервер не принимает эти файлы. Обновите и перезапустите backend."]],
  [/^(Too many files|File too large|request entity too large)/i, () => ["Fayllar çox böyükdür və ya sayı çoxdur", "Files are too large or too many", "Файлы слишком большие или их слишком много"]],
  [/^(\S+) must be an email$/, (m, f) => [`${f(m[1])}: e-poçt ünvanı yanlışdır`, `${f(m[1])}: invalid email address`, `${f(m[1])}: неверный адрес`]],
  [/^(\S+) must be longer than or equal to (\d+) characters$/, (m, f) => [`${f(m[1])}: ən azı ${m[2]} simvol olmalıdır`, `${f(m[1])}: at least ${m[2]} characters`, `${f(m[1])}: минимум ${m[2]} символов`]],
  [/^(\S+) must be shorter than or equal to (\d+) characters$/, (m, f) => [`${f(m[1])}: ən çox ${m[2]} simvol ola bilər`, `${f(m[1])}: at most ${m[2]} characters`, `${f(m[1])}: максимум ${m[2]} символов`]],
  [/^(\S+) must not be less than (-?[\d.]+)$/, (m, f) => [`${f(m[1])}: ${m[2]}-dən kiçik ola bilməz`, `${f(m[1])}: must be at least ${m[2]}`, `${f(m[1])}: не меньше ${m[2]}`]],
  [/^(\S+) (should not be empty|must be .+)$/, (m, f) => [`${f(m[1])}: dəyər yanlışdır və ya boşdur`, `${f(m[1])}: missing or invalid value`, `${f(m[1])}: пустое или неверное значение`]],
  [/^Unauthorized$/i, () => ["Sessiya bitib. Yenidən daxil olun.", "Session expired. Please log in again.", "Сессия истекла. Войдите снова."]],
  [/^Forbidden( resource)?$/i, () => ["Bu əməliyyat üçün icazəniz yoxdur", "You don't have permission for this action", "У вас нет прав на это действие"]],
  [/^Cannot (GET|POST|PUT|PATCH|DELETE) /, () => ["Bu API serverdə tapılmadı. Backend-i yeniləyib yenidən başladın.", "This API does not exist on the server. Update and restart the backend.", "Такого API нет на сервере. Обновите и перезапустите backend."]],
  [/^Internal server error$/i, () => ["Server xətası. Bir az sonra yenidən yoxlayın.", "Server error. Please try again later.", "Ошибка сервера. Попробуйте позже."]],
  [/^Too many requests/i, () => ["Həddən çox sorğu göndərildi. Bir az gözləyin.", "Too many requests. Please wait a moment.", "Слишком много запросов. Подождите немного."]],
]

function fromMarkers(message: string, lang: Lang) {
  if (!/AZ:\s*/.test(message) || !/EN:\s*/.test(message) || !/RU:\s*/.test(message)) return null
  const tag = lang.toUpperCase()
  return message.match(new RegExp(`${tag}:\\s*([\\s\\S]*?)(?=\\n(?:AZ|EN|RU):\\s*|$)`))?.[1]?.trim() || null
}

export function formatServerMessage(message: unknown, lang: Lang): string {
  const list = (Array.isArray(message) ? message : [message]).map((x) => String(x ?? "").trim()).filter(Boolean)
  const field = (name: string) => (FIELDS[name] ? pick(lang, FIELDS[name]) : name)
  const out = list.map((item) => {
    const translated = fromMarkers(item, lang)
    if (translated) return translated
    for (const [pattern, build] of RULES) {
      const match = item.match(pattern)
      if (match) return pick(lang, build(match, field))
    }
    return item
  })
  return [...new Set(out)].join("\n")
}
