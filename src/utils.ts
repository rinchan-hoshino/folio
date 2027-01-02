export const MD_PATTERN = /\.(md|markdown)$/i
export const SAFE_DATA_IMAGE = /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i
export const DATA_IMAGE_CAPTURE = /^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i

export const FLOWCHART_HEADER = /^(?:flowchart|graph)\s+(?:TB|TD|BT|RL|LR)\b/i
export const MERMAID_HEADER =
  /^(?:(?:flowchart|graph)\s+(?:TB|TD|BT|RL|LR)\b|(?:sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|mindmap|timeline|journey|gitGraph|quadrantChart|xychart-beta)\b)/

export function stripMermaidLeadingDirectives(source: string): string {
  return String(source ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/^(?:\s|%%\{[\s\S]*?\}%%)+/, '')
}

export function getMermaidFirstLine(source: string): string {
  return stripMermaidLeadingDirectives(source).split('\n', 1)[0]?.trim() ?? ''
}

export function readFileAsDataUrl(file: File, win?: Window | null): Promise<string> {
  return new Promise((resolve, reject) => {
    const FileReaderCtor =
      (win as unknown as { FileReader?: typeof FileReader } | null | undefined)?.FileReader ??
      globalThis.FileReader
    const reader = new FileReaderCtor()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error(`读取图片失败：${file.name}`))
    reader.readAsDataURL(file)
  })
}

export interface DecodedDataImage {
  bytes: Uint8Array
  type: string
  ext: string
}

export function decodeDataImage(
  source: string,
  invalidMessage: string,
  win?: Window | null,
): DecodedDataImage {
  const match = source.match(DATA_IMAGE_CAPTURE)
  if (!match) throw new Error(invalidMessage)
  const atobFn = win?.atob?.bind(win) ?? globalThis.atob
  const binary = atobFn(match[2])
  const Uint8ArrayCtor =
    (win as unknown as { Uint8Array?: typeof Uint8Array } | null | undefined)?.Uint8Array ??
    globalThis.Uint8Array
  const bytes = Uint8ArrayCtor.from(binary, (c) => c.charCodeAt(0))
  const type = match[1].toLowerCase()
  const rawExt = type.split('/')[1] ?? 'png'
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt
  return { bytes, type, ext }
}

export function dataUrlToBlob(
  win: Window,
  source: string,
  invalidMessage: string,
): Blob {
  const { bytes, type } = decodeDataImage(source, invalidMessage, win)
  const BlobCtor = (win as unknown as { Blob: typeof Blob }).Blob
  return new BlobCtor([bytes as unknown as BlobPart], { type })
}

export function dataUrlToFile(
  win: Window | null | undefined,
  source: string,
  fileNameOrBase: string,
  invalidMessage: string,
  options?: { appendExt?: boolean; fallbackType?: string },
): File {
  const { bytes, type, ext } = decodeDataImage(source, invalidMessage, win)
  const winTyped = win as unknown as { Blob?: typeof Blob; File?: typeof File } | null | undefined
  const BlobCtor = winTyped?.Blob ?? globalThis.Blob
  const FileCtor = winTyped?.File ?? globalThis.File
  const resolvedType = type || options?.fallbackType || 'image/png'
  const finalName = options?.appendExt ? `${fileNameOrBase}.${ext}` : fileNameOrBase
  return new FileCtor([new BlobCtor([bytes as unknown as BlobPart], { type: resolvedType })], finalName, {
    type: resolvedType,
  })
}
