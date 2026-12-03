import { Honeycomb } from '@/components/Honeycomb'
import { t } from '@/i18n'

export function ChatHome() {
  const copy = t.site.chat

  return (
    <section className="chat" aria-labelledby="chat-title">
      <Honeycomb className="chat__mesh" />
      <div className="chat__glow" aria-hidden="true" />

      <div className="chat__center">
        <img className="chat__mark" src="/abelha.svg" alt="" />
        <h1 className="chat__title" id="chat-title">
          {copy.title}
        </h1>
      </div>
    </section>
  )
}
