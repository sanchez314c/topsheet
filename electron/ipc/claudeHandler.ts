import { ipcMain } from 'electron'
import { callLLM } from './providers/llmService'
import fs from 'fs/promises'
import path from 'path'

// Canonical settings path — must match settingsHandler.ts
const SETTINGS_FILE = path.join(process.env.HOME || '', '.config', 'topsheet', 'settings.json')

const DEFAULT_SETTINGS = {
  providerId: 'zai',
  modelId: 'glm-4.7',
  temperature: 0.7,
  maxTokens: 16000,
  customPromptAddition: '',
}

// Load the digest prompt
async function loadDigestPrompt(): Promise<string> {
  const promptPath = path.join(__dirname, '../../prompts/digest-prompt.md')
  try {
    return await fs.readFile(promptPath, 'utf-8')
  } catch (e) {
    // Fallback prompt if file doesn't exist
    return `You are an expert at analyzing chat transcripts and extracting key insights.

Please analyze the following transcript and provide:
1. A brief summary (2-3 sentences)
2. Key topics discussed
3. Action items or decisions made
4. Notable quotes or insights
5. Follow-up questions or opportunities

Format your response in clear markdown sections.`
  }
}

// Load settings from the canonical settings file
async function loadSettings() {
  try {
    const data = await fs.readFile(SETTINGS_FILE, 'utf-8')
    return { ...DEFAULT_SETTINGS, ...JSON.parse(data) }
  } catch (e) {
    return { ...DEFAULT_SETTINGS }
  }
}

const MAX_TRANSCRIPT_SIZE = 10 * 1024 * 1024 // 10 MB

export function setupClaudeHandlers() {
  // Process transcript with selected LLM
  ipcMain.handle('transcript:process', async (_event, content: unknown, filename: unknown) => {
    try {
      // Validate inputs
      if (typeof content !== 'string' || typeof filename !== 'string') {
        throw new Error('Invalid transcript input')
      }
      if (content.length === 0) {
        throw new Error('Transcript is empty')
      }
      if (content.length > MAX_TRANSCRIPT_SIZE) {
        throw new Error('Transcript is too large to process')
      }

      const settings = await loadSettings()
      const digestPrompt = await loadDigestPrompt()

      // Combine prompt with custom additions and transcript
      const customAddition = settings.customPromptAddition ? `\n\n---CUSTOM INSTRUCTIONS---\n${settings.customPromptAddition}\n` : ''
      const fullPrompt = `${digestPrompt}${customAddition}\n\n---TRANSCRIPT---\n\n${content}`

      console.log(`Processing transcript: provider=${settings.providerId} model=${settings.modelId}`)

      const result = await callLLM({
        providerId: settings.providerId,
        modelId: settings.modelId,
        prompt: fullPrompt,
        maxTokens: settings.maxTokens,
        temperature: settings.temperature,
      })

      console.log(`Transcript processed: ${result.inputTokens} input / ${result.outputTokens} output tokens`)

      return {
        filename,
        topsheet: result.content,
        processedAt: new Date().toISOString(),
        provider: settings.providerId,
        model: result.model,
        tokens: {
          input: result.inputTokens,
          output: result.outputTokens,
        },
      }
    } catch (error) {
      console.error('Error processing transcript:', error)
      throw new Error(`Failed to process transcript: ${(error as Error).message}`)
    }
  })

  // Test LLM connection with current settings
  ipcMain.handle('llm:test', async () => {
    try {
      const settings = await loadSettings()

      const result = await callLLM({
        providerId: settings.providerId,
        modelId: settings.modelId,
        prompt: 'Hello! Please respond with exactly: "Connection successful!"',
        maxTokens: 100,
        temperature: 0,
      })

      return {
        success: true,
        provider: settings.providerId,
        model: settings.modelId,
        response: result.content,
      }
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      }
    }
  })
}
