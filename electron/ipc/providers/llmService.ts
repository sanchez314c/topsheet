import Anthropic from '@anthropic-ai/sdk'

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'model'
  content: string
}

interface ChatPart {
  text: string
}

interface GeminiMessage {
  role: 'user' | 'model'
  parts: ChatPart[]
}

interface LLMRequest {
  providerId: string
  modelId: string
  prompt: string
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
}

interface LLMResponse {
  content: string
  inputTokens: number
  outputTokens: number
  model: string
}

// Sanitize API error responses — never forward raw API error bodies to the renderer
// as they may contain internal details or quota/billing information.
function sanitizeApiError(providerName: string, status: number): Error {
  const statusMap: Record<number, string> = {
    400: 'Bad request',
    401: 'Authentication failed — check your API key',
    403: 'Access denied',
    429: 'Rate limit exceeded — try again later',
    500: 'Provider server error',
    503: 'Provider unavailable — try again later',
  }
  const detail = statusMap[status] ?? `HTTP ${status}`
  return new Error(`${providerName} API error: ${detail}`)
}

export async function callLLM(request: LLMRequest): Promise<LLMResponse> {
  const { providerId, modelId, prompt, systemPrompt, maxTokens = 16000, temperature = 0.7 } = request

  switch (providerId) {
    case 'zai':
      return callZai(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'anthropic':
      return callAnthropic(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'openai':
      return callOpenAI(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'google':
      return callGoogle(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'groq':
      return callGroq(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'mistral':
      return callMistral(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'xai':
      return callXAI(modelId, prompt, systemPrompt, maxTokens, temperature)
    case 'deepseek':
      return callDeepSeek(modelId, prompt, systemPrompt, maxTokens, temperature)
    default:
      throw new Error(`Unsupported provider: ${providerId}`)
  }
}

async function callZai(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.ZAI_API_KEY
  const baseUrl = process.env.ZAI_BASE_URL || 'https://api.z.ai/api/coding/paas/v4'
  if (!apiKey) throw new Error('ZAI_API_KEY not set')

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    throw sanitizeApiError('Z.ai', response.status)
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('Z.ai API returned unexpected response format')
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens || 0,
    outputTokens: data.usage?.completion_tokens || 0,
    model,
  }
}

async function callAnthropic(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set')

  const anthropic = new Anthropic({ apiKey })

  const message = await anthropic.messages.create({
    model,
    max_tokens: maxTokens,
    temperature,
    system: systemPrompt,
    messages: [{ role: 'user', content: prompt }],
  })

  const firstBlock = message.content[0]
  if (!firstBlock || firstBlock.type !== 'text') {
    throw new Error('Anthropic API returned unexpected response format')
  }
  return {
    content: firstBlock.text,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    model,
  }
}

async function callOpenAI(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.OPENAI_API_KEY
  const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  if (!apiKey) throw new Error('OPENAI_API_KEY not set')

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    throw sanitizeApiError('OpenAI', response.status)
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('OpenAI API returned unexpected response format')
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  }
}

async function callGoogle(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY not set')

  const contents: GeminiMessage[] = []
  if (systemPrompt) {
    contents.push({ role: 'user', parts: [{ text: systemPrompt }] })
    contents.push({ role: 'model', parts: [{ text: 'Understood. I will follow these instructions.' }] })
  }
  contents.push({ role: 'user', parts: [{ text: prompt }] })

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature,
        },
      }),
    }
  )

  if (!response.ok) {
    throw sanitizeApiError('Google', response.status)
  }

  const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (typeof text !== 'string') {
    throw new Error('Google API returned unexpected response format')
  }

  return {
    content: text,
    inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
    model,
  }
}

async function callGroq(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY not set')

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    throw sanitizeApiError('Groq', response.status)
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('Groq API returned unexpected response format')
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  }
}

async function callMistral(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) throw new Error('MISTRAL_API_KEY not set')

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    throw sanitizeApiError('Mistral', response.status)
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('Mistral API returned unexpected response format')
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  }
}

async function callXAI(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.XAI_API_KEY
  if (!apiKey) throw new Error('XAI_API_KEY not set')

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    throw sanitizeApiError('xAI', response.status)
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('xAI API returned unexpected response format')
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  }
}

async function callDeepSeek(
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not set')

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    throw sanitizeApiError('DeepSeek', response.status)
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('DeepSeek API returned unexpected response format')
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  }
}
