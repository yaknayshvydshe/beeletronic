import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Honeycomb } from '@/components/Honeycomb'
import { t } from '@/i18n'

const ACCEPTED = ['.mp4', '.mp3', '.md', '.txt', '.jpeg', '.png', '.svg'] as const
const ACCEPT_ATTR = ACCEPTED.join(',')

type Attachment = {
  readonly file: File
  readonly id: string
}

const isAccepted = (file: File): boolean => {
  const name = file.name.toLowerCase()
  return ACCEPTED.some((extension) => name.endsWith(extension))
}

const idFor = (file: File): string => `${file.name}:${file.size}:${file.lastModified}`

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ChatHome() {
  const copy = t.site.chat
  const [value, setValue] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const [invalid, setInvalid] = useState(false)
  const [sent, setSent] = useState<{ query: string | null } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? [])
    if (selected.length === 0) return

    const accepted = selected.filter(isAccepted)
    setInvalid(accepted.length !== selected.length)

    if (accepted.length > 0) {
      setFiles((current) => {
        const known = new Set(current.map((item) => item.id))
        const next = accepted
          .map((file) => ({ file, id: idFor(file) }))
          .filter((item) => !known.has(item.id))
        return [...current, ...next]
      })
    }

    event.target.value = ''
  }

  const removeFile = (id: string) => {
    setFiles((current) => current.filter((item) => item.id !== id))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = value.trim()
    if (query.length === 0 && files.length === 0) return
    setSent({ query: query.length > 0 ? query : null })
  }

  return (
    <section className="chat" aria-labelledby="chat-title">
      <Honeycomb className="chat__mesh" />
      <div className="chat__glow" aria-hidden="true" />

      <div className="chat__center">
        <img className="chat__mark" src="/abelha.svg" alt="" />
        <h1 className="chat__title" id="chat-title">
          {copy.title}
        </h1>

        <form className="composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="chat-input">
            {copy.placeholder}
          </label>
          <input
            className="composer__input"
            id="chat-input"
            name="message"
            type="text"
            autoComplete="off"
            placeholder={copy.placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />

          <div className="composer__bar">
            <input
              className="sr-only"
              ref={fileInput}
              id="file-input"
              type="file"
              multiple
              accept={ACCEPT_ATTR}
              tabIndex={-1}
              aria-hidden="true"
              onChange={addFiles}
            />

            <button
              className="iconbtn"
              type="button"
              aria-label={copy.attach}
              title={copy.attach}
              onClick={() => fileInput.current?.click()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M8 12.5 14.5 6a4 4 0 1 1 5.7 5.7l-8.5 8.5a6 6 0 0 1-8.5-8.5L11 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <button
              className="iconbtn iconbtn--solid"
              type="submit"
              aria-label={copy.send}
              title={copy.send}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 19V5M12 5l-6 6M12 5l6 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </form>

        {files.length > 0 && (
          <div className="attachments" role="group" aria-label={copy.files}>
            <p className="attachments__label">{copy.files}</p>
            <ul className="attachments__list">
              {files.map((item) => (
                <li className="attachments__item" key={item.id}>
                  <span className="attachments__name" title={item.file.name}>
                    {item.file.name}
                  </span>
                  <span className="attachments__size">{formatSize(item.file.size)}</span>
                  <button
                    className="attachments__remove"
                    type="button"
                    aria-label={`${copy.remove}: ${item.file.name}`}
                    title={copy.remove}
                    onClick={() => removeFile(item.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {invalid && (
          <p className="chat__error" role="alert">
            {copy.invalid}
          </p>
        )}

        {sent && (
          <p className="chat__status" role="status">
            {copy.localNote}
            {sent.query ? ` “${sent.query}”` : ''}
          </p>
        )}
      </div>
    </section>
  )
}
