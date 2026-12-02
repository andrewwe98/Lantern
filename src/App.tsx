import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'

type Role = 'assistant' | 'user'

type ChatMessage = {
  id: string
  role: Role
  content: string
}

type EngineState = 'checking' | 'ready' | 'offline'

const ENGINE_URL = import.meta.env.VITE_ENGINE_URL || 'http://127.0.0.1:8765'

const welcome: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi — I’m Lantern. Your conversations stay on this device. What would you like to work through?',
}

const suggestions = ['Plan a focused day', 'Explain a hard concept', 'Help me write an email']

function Sparkle() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6L12 2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" fill="currentColor" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]">
      <path d="m21 3-7.2 18-3.7-7.1L3 10.2 21 3Z" fill="currentColor" />
      <path d="m10.1 13.9 4.7-4.7" stroke="#07111f" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcome])
  const [draft, setDraft] = useState('')
  const [engineState, setEngineState] = useState<EngineState>('checking')
  const [model, setModel] = useState('')
  const [models, setModels] = useState<string[]>([])
  const [isSending, setIsSending] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const transcriptRef = useRef<HTMLDivElement>(null)

  const modelLabel = useMemo(() => model || 'No local model found', [model])

  async function getEngineStatus() {
    try {
      const response = await fetch(`${ENGINE_URL}/v1/health`, { signal: AbortSignal.timeout(2200) })
      if (!response.ok) throw new Error('The local engine did not respond')
      const payload = (await response.json()) as { ollama: boolean; models: string[] }
      setModels(payload.models)
      setModel((current) => current || payload.models[0] || '')
      setEngineState(payload.ollama ? 'ready' : 'offline')
    } catch {
      setEngineState('offline')
    }
  }

  useEffect(() => {
    void getEngineStatus()
    const interval = window.setInterval(() => void getEngineStatus(), 10000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, isSending])

  async function sendMessage(event?: FormEvent, suggestedText?: string) {
    event?.preventDefault()
    const text = (suggestedText || draft).trim()
    if (!text || isSending || engineState !== 'ready' || !model) return

    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: text }
    const assistantId = crypto.randomUUID()
    setMessages((current) => [...current, userMessage, { id: assistantId, role: 'assistant', content: '' }])
    setDraft('')
    setIsSending(true)

    try {
      const response = await fetch(`${ENGINE_URL}/v1/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: [...messages, userMessage].map(({ role, content }) => ({ role, content })) }),
      })
      if (!response.ok || !response.body) throw new Error('The local engine could not start this response.')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let pending = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        pending += decoder.decode(value, { stream: true })
        const lines = pending.split('\n')
        pending = lines.pop() || ''
        for (const line of lines) {
          if (!line) continue
          const event = JSON.parse(line) as { type: string; text?: string; message?: string }
          if (event.type === 'token' && event.text) {
            setMessages((current) => current.map((item) => (item.id === assistantId ? { ...item, content: item.content + event.text } : item)))
          }
          if (event.type === 'error') throw new Error(event.message || 'The local model stopped unexpectedly.')
        }
      }
    } catch (error) {
      const fallback = error instanceof Error ? error.message : 'There was a local connection error.'
      setMessages((current) => current.map((item) => (item.id === assistantId ? { ...item, content: `**Connection note:** ${fallback}` } : item)))
    } finally {
      setIsSending(false)
    }
  }

  function startNewChat() {
    setMessages([welcome])
    setDraft('')
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`} aria-label="Lantern navigation">
        <div className="sidebar-brand">
          <img src="/lantern-icon.png" alt="" className="brand-icon" />
          <span>Lantern</span>
        </div>
        <button className="new-chat" onClick={startNewChat}>
          <span className="plus">+</span> New conversation
        </button>
        <div className="sidebar-space" />
        <div className="privacy-card">
          <span className="privacy-orb"><Sparkle /></span>
          <div>
            <strong>Private by design</strong>
            <p>Messages never leave your devices.</p>
          </div>
        </div>
        <div className="account-row">
          <span className="avatar">A</span>
          <span>Local workspace</span>
          <span className="more">•••</span>
        </div>
      </aside>

      <section className="chat-shell">
        <header className="topbar">
          <button className="menu-button" onClick={() => setSidebarOpen((current) => !current)} aria-label="Toggle sidebar">☰</button>
          <div className="model-picker">
            <span className={`status-dot status-dot--${engineState}`} />
            <select value={model} onChange={(event) => setModel(event.target.value)} disabled={engineState !== 'ready'} aria-label="Choose local model">
              {models.length ? models.map((item) => <option key={item}>{item}</option>) : <option>{modelLabel}</option>}
            </select>
            <span className="chevron">⌄</span>
          </div>
          <div className="topbar-spacer" />
          <span className="local-pill"><span className="pulse" /> Local only</span>
        </header>

        <div className="transcript" ref={transcriptRef}>
          <div className="conversation">
            {messages.map((message) => (
              <article className={`message message--${message.role}`} key={message.id}>
                {message.role === 'assistant' && <img src="/lantern-icon.png" alt="Lantern" className="message-avatar" />}
                <div className="message-copy">
                  <p className="message-name">{message.role === 'assistant' ? 'Lantern' : 'You'}</p>
                  <div className={`message-bubble ${!message.content ? 'message-bubble--typing' : ''}`}>
                    {message.content || <span className="typing-dots"><i /><i /><i /></span>}
                  </div>
                </div>
              </article>
            ))}
            {messages.length === 1 && (
              <div className="suggestions">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} onClick={() => void sendMessage(undefined, suggestion)} disabled={engineState !== 'ready'}>{suggestion}<span>→</span></button>
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="composer-wrap">
          {engineState === 'offline' && (
            <button className="offline-banner" onClick={() => void getEngineStatus()}>
              <span className="offline-icon">!</span>
              <span><strong>Ollama is not ready.</strong> Start Ollama, pull a model, then retry.</span>
              <span className="retry">Retry ↻</span>
            </button>
          )}
          <form className="composer" onSubmit={(event) => void sendMessage(event)}>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage() } }} placeholder={engineState === 'ready' ? 'Message Lantern…' : 'Waiting for your local model…'} rows={1} disabled={engineState !== 'ready'} />
            <button type="submit" className="send-button" disabled={!draft.trim() || isSending || engineState !== 'ready'} aria-label="Send message"><SendIcon /></button>
          </form>
          <p className="composer-note">{engineState === 'ready' ? 'Lantern runs entirely on your device.' : 'Install Ollama and run: ollama pull llama3.2:3b'}</p>
        </footer>
      </section>
    </main>
  )
}

export default App
