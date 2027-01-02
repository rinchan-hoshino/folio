import { MD_PATTERN } from '../utils.ts'

export function GripIcon() {
  return (
    <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">
      <circle cx="2.5" cy="2.5" r="1.2" />
      <circle cx="7.5" cy="2.5" r="1.2" />
      <circle cx="2.5" cy="7" r="1.2" />
      <circle cx="7.5" cy="7" r="1.2" />
      <circle cx="2.5" cy="11.5" r="1.2" />
      <circle cx="7.5" cy="11.5" r="1.2" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <path
        d="M2 5.3L4.1 7.4L8.2 2.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function mergePendingFiles(existing: File[], incoming: File[]): File[] {
  let mdFile: File | null = existing.find((file) => MD_PATTERN.test(file.name)) ?? null
  const images = new Map<string, File>()
  for (const file of existing) {
    if (!MD_PATTERN.test(file.name)) images.set(file.name.toLowerCase(), file)
  }
  for (const file of incoming) {
    if (MD_PATTERN.test(file.name)) {
      mdFile = file
    } else {
      images.set(file.name.toLowerCase(), file)
    }
  }
  return mdFile ? [mdFile, ...images.values()] : [...images.values()]
}
