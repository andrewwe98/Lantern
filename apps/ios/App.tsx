import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { ChatMessage, healthCheck, streamChat } from './src/api'

const DEFAULT_ENGINE_URL = process.env.EXPO_PUBLIC_LANTERN_ENGINE_URL || 'http://YOUR-MAC-LOCAL-IP:8765'
const welcome: ChatMessage = { role: 'assistant', content: 'Hi — I’m Lantern. This conversation stays on your local network.' }

export default function App() {
  const [engineUrl, setEngineUrl] = useState(DEFAULT_ENGINE_URL)
  const [isSettingsOpen, setSettingsOpen] = useState(DEFAULT_ENGINE_URL.includes('YOUR-MAC'))
  const [models, setModels] = useState<string[]>([])
  const [model, setModel] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([welcome])
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState('Checking local engine…')
  const [busy, setBusy] = useState(false)
  const scrollRef = useRef<ScrollView>(null)

  async function checkEngine() {
    setStatus('Checking local engine…')
    try {
      const health = await healthCheck(engineUrl)
      setModels(health.models)
      setModel((current) => current || health.models[0] || '')
      setStatus(health.ready && health.models.length ? 'Ready · local only' : 'Ollama is running, but no model is installed')
    } catch {
      setModels([])
      setStatus('Engine unavailable')
    }
  }

  useEffect(() => { void checkEngine() }, [])

  async function sendMessage() {
    const content = draft.trim()
    if (!content || busy || !model) return
    const user: ChatMessage = { role: 'user', content }
    setMessages((current) => [...current, user, { role: 'assistant', content: '' }])
    setDraft('')
    setBusy(true)
    try {
      await streamChat(engineUrl, model, [...messages, user], (token) => {
        setMessages((current) => current.map((item, index) => index === current.length - 1 ? { ...item, content: item.content + token } : item))
      })
    } catch (error) {
      const description = error instanceof Error ? error.message : 'Network connection failed.'
      setMessages((current) => current.map((item, index) => index === current.length - 1 ? { ...item, content: `Connection note: ${description}` } : item))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.select({ ios: 'padding', default: undefined })}>
        <View style={styles.header}>
          <View><Text style={styles.title}>Lantern</Text><Text style={styles.subtitle}>{status}</Text></View>
          <Pressable onPress={() => setSettingsOpen((open) => !open)} style={styles.settingsButton}><Text style={styles.settingsText}>⚙</Text></Pressable>
        </View>
        {isSettingsOpen && (
          <View style={styles.settings}>
            <Text style={styles.label}>Mac engine address</Text>
            <View style={styles.urlRow}>
              <TextInput value={engineUrl} onChangeText={setEngineUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" style={styles.urlInput} placeholder="http://192.168.1.42:8765" placeholderTextColor="#68799a" />
              <Pressable onPress={() => void checkEngine()} style={styles.checkButton}><Text style={styles.checkText}>Check</Text></Pressable>
            </View>
            <Text style={styles.help}>Use your Mac’s local IP address. The Mac and iPhone must be on the same trusted Wi‑Fi.</Text>
          </View>
        )}
        <ScrollView ref={scrollRef} onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })} contentContainerStyle={styles.messages} keyboardShouldPersistTaps="handled">
          {messages.map((message, index) => (
            <View key={`${message.role}-${index}`} style={[styles.message, message.role === 'user' ? styles.userMessage : styles.assistantMessage]}>
              <Text style={styles.messageLabel}>{message.role === 'user' ? 'You' : 'LANTERN'}</Text>
              <Text style={[styles.messageText, message.role === 'user' ? styles.userText : styles.assistantText]}>{message.content || '…'}</Text>
            </View>
          ))}
        </ScrollView>
        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput value={draft} onChangeText={setDraft} multiline placeholder={model ? 'Message Lantern…' : 'Choose a reachable local model first'} placeholderTextColor="#7182a3" style={styles.composerInput} editable={Boolean(model) && !busy} />
            <Pressable onPress={() => void sendMessage()} disabled={!draft.trim() || busy || !model} style={[styles.sendButton, (!draft.trim() || busy || !model) && styles.sendDisabled]}><Text style={styles.sendText}>↑</Text></Pressable>
          </View>
          <Text style={styles.footnote}>No account · no API key · local Ollama only</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#08111f' }, flex: { flex: 1 }, header: { alignItems: 'center', borderBottomColor: 'rgba(174,195,255,.11)', borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 16 }, title: { color: '#f1f5ff', fontSize: 21, fontWeight: '700', letterSpacing: -.4 }, subtitle: { color: '#8393b7', fontSize: 11, marginTop: 3 }, settingsButton: { alignItems: 'center', backgroundColor: '#152641', borderColor: '#314563', borderRadius: 12, borderWidth: 1, height: 36, justifyContent: 'center', width: 36 }, settingsText: { color: '#c6d5f8', fontSize: 18 }, settings: { backgroundColor: '#0e1b30', borderBottomColor: '#1e304c', borderBottomWidth: 1, padding: 16 }, label: { color: '#b5c5e9', fontSize: 11, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase' }, urlRow: { flexDirection: 'row', gap: 8 }, urlInput: { backgroundColor: '#091426', borderColor: '#304463', borderRadius: 10, borderWidth: 1, color: '#e6edff', flex: 1, fontSize: 13, paddingHorizontal: 11, paddingVertical: 10 }, checkButton: { alignItems: 'center', backgroundColor: '#a5bfff', borderRadius: 10, justifyContent: 'center', paddingHorizontal: 13 }, checkText: { color: '#07111f', fontSize: 12, fontWeight: '800' }, help: { color: '#7182a2', fontSize: 11, lineHeight: 16, marginTop: 9 }, messages: { gap: 24, padding: 22, paddingBottom: 30 }, message: { maxWidth: '88%' }, assistantMessage: { alignSelf: 'flex-start' }, userMessage: { alignSelf: 'flex-end', backgroundColor: '#263d70', borderColor: '#3b5690', borderRadius: 17, borderBottomRightRadius: 4, borderWidth: 1, padding: 13 }, messageLabel: { color: '#8294ba', fontSize: 10, fontWeight: '800', letterSpacing: .8, marginBottom: 6 }, messageText: { fontSize: 16, lineHeight: 24 }, assistantText: { color: '#dbe5fa' }, userText: { color: '#f0f4ff' }, composerWrap: { borderTopColor: 'rgba(174,195,255,.09)', borderTopWidth: 1, padding: 14 }, composer: { alignItems: 'flex-end', backgroundColor: '#12233d', borderColor: '#314765', borderRadius: 17, borderWidth: 1, flexDirection: 'row', minHeight: 53, padding: 8 }, composerInput: { color: '#eff4ff', flex: 1, fontSize: 15, maxHeight: 120, paddingHorizontal: 8, paddingVertical: 7 }, sendButton: { alignItems: 'center', backgroundColor: '#a8c7ff', borderRadius: 11, height: 37, justifyContent: 'center', width: 37 }, sendDisabled: { backgroundColor: '#263752' }, sendText: { color: '#07111f', fontSize: 20, fontWeight: '800' }, footnote: { color: '#627392', fontSize: 10, marginTop: 9, textAlign: 'center' },
})
