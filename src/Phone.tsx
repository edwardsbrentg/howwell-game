import { useEffect, useState, type FormEvent } from 'react'
import { POLL_MS } from './room'

interface View {
  turnKey: string
  name: string
  question: string
  open: boolean
}

export function Phone({ code }: { code: string }) {
  const [view, setView] = useState<View | null>(null)
  const [problem, setProblem] = useState('Connecting…')
  const [draft, setDraft] = useState({ turnKey: '', text: '' })
  const [sent, setSent] = useState({ turnKey: '', text: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    let stopped = false
    let timer: number | undefined
    const poll = async () => {
      // Don't use up requests while the phone is locked or in the background.
      if (!document.hidden) {
        try {
          const res = await fetch(`/api/room?code=${encodeURIComponent(code)}`)
          const data = await res.json()
          if (stopped) return
          setView(res.ok ? data : null)
          setProblem(res.ok ? '' : data.error)
        } catch {
          if (!stopped) setProblem('Connection lost. Retrying…')
        }
      }
      if (!stopped) timer = window.setTimeout(poll, POLL_MS)
    }
    poll()
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [code])

  if (!view?.open) {
    return (
      <main>
        <h1>Room {code}</h1>
        <p>{problem || 'Watch the TV. Your question will appear here.'}</p>
      </main>
    )
  }

  const { turnKey } = view
  const text = draft.turnKey === turnKey ? draft.text : ''

  const send = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        body: JSON.stringify({ code, turnKey, answer: text }),
      })
      if (res.ok) setSent({ turnKey, text })
      else setError((await res.json()).error)
    } catch {
      setError('Could not send. Try again.')
    }
  }

  return (
    <main>
      <p className="muted">{view.name} only. No peeking!</p>
      <h2>{view.question}</h2>
      <form className="row" onSubmit={send}>
        <input
          type="text"
          maxLength={200}
          aria-label="Your answer"
          placeholder="Your answer"
          autoComplete="off"
          value={text}
          onChange={(e) => setDraft({ turnKey, text: e.target.value })}
        />
        <button className="primary" disabled={!text.trim()}>
          Send to TV
        </button>
      </form>
      <p role="status">
        {error || problem || (sent.turnKey === turnKey && `Sent: “${sent.text}”. You can change it until it's revealed.`)}
      </p>
    </main>
  )
}
