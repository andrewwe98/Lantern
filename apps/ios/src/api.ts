export type ChatMessage = { role: 'user' | 'assistant'; content: string }

type StreamEvent = { type: 'token' | 'done' | 'error'; text?: string; message?: string }

export async function healthCheck(baseUrl: string): Promise<{ models: string[]; ready: boolean }> {
  const response = await fetch(`${baseUrl}/v1/health`)
  if (!response.ok) throw new Error('The local engine did not respond.')
  const payload = (await response.json()) as { ollama: boolean; models: string[] }
  return { models: payload.models, ready: payload.ollama }
}

export async function streamChat(
  baseUrl: string,
  model: string,
  messages: ChatMessage[],
  onToken: (token: string) => void,
): Promise<void> {
  const response = await fetch(`${baseUrl}/v1/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages }),
  })
  if (!response.ok) throw new Error('The local engine could not begin this response.')

  // React Native exposes the streaming payload as text across current Expo SDKs.
  // If a runtime buffers the response, the final response is still rendered safely.
  const text = await response.text()
  for (const line of text.trim().split('\n')) {
    if (!line) continue
    const event = JSON.parse(line) as StreamEvent
    if (event.type === 'token' && event.text) onToken(event.text)
    if (event.type === 'error') throw new Error(event.message || 'Ollama stopped unexpectedly.')
  }
}
