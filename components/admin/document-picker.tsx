"use client"
import { useEffect, useState } from "react"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toastError } from "@/lib/toast"
import { X } from "lucide-react"

export const MAX_IMAGES_PER_DOCUMENT = 5
const MAX_BYTES = 5 * 1024 * 1024

/** Collects several images; each pick adds to the list instead of replacing it. */
export function DocumentPicker({
  id,
  label,
  files,
  onChange,
}: {
  id: string
  label: string
  files: File[]
  onChange: (files: File[]) => void
}) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [previews, setPreviews] = useState<string[]>([])
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  function add(picked: File[]) {
    const fitting = picked.filter((f) => f.size <= MAX_BYTES)
    if (fitting.length < picked.length) toastError(t("teacher.reg.tooLarge"))
    const next = [...files, ...fitting]
    if (next.length > MAX_IMAGES_PER_DOCUMENT) toastError(t("teacher.reg.tooMany", { max: MAX_IMAGES_PER_DOCUMENT }))
    onChange(next.slice(0, MAX_IMAGES_PER_DOCUMENT))
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        disabled={files.length >= MAX_IMAGES_PER_DOCUMENT}
        onChange={(e) => {
          add(Array.from(e.target.files ?? []))
          e.target.value = ""
        }}
      />
      <p className="text-xs text-muted-foreground">
        {t("teacher.reg.imagesHint", { count: files.length, max: MAX_IMAGES_PER_DOCUMENT })}
      </p>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {previews.map((url, i) => (
            <div key={url} className="relative">
              <img src={url} alt={files[i]?.name ?? ""} className="h-24 w-32 rounded-lg border bg-white object-contain" />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-1 right-1 h-7 w-7 p-0"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
