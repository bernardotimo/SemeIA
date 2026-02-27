export interface DiagnosisResult {
  issue: string
  confidence: 'alto' | 'médio' | 'baixo'
  recommendation: string
  needsAgronomist: boolean
  extremeCaution: boolean
}

export class DiagnosisError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message)
    this.name = 'DiagnosisError'
  }
}

const CROP_LABELS: Record<string, string> = {
  tomate: 'Tomate',
  pimentao: 'Pimentão',
  pepino: 'Pepino',
  alface: 'Alface',
  cenoura: 'Cenoura',
  outro: 'Outra cultura',
}

const PROBLEM_LABELS: Record<string, string> = {
  manchas: 'manchas nas folhas ou frutos',
  insetos: 'presença de insetos ou pragas',
  amarelamento: 'amarelamento das folhas',
  fungico: 'sintomas fúngicos (mofo, míldio, ferrugem)',
  outro: 'problema não identificado',
}

export async function diagnosePlant(
  crop: string,
  problemType: string,
  photos: string[],
): Promise<DiagnosisResult> {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new DiagnosisError('Chave de API não configurada (VITE_ANTHROPIC_API_KEY)')
  }

  const cropLabel = CROP_LABELS[crop] ?? crop
  const problemLabel = PROBLEM_LABELS[problemType] ?? problemType

  const imageContent = photos.map(photo => {
    const [header, data] = photo.split(',')
    const mediaType = header.match(/data:(image\/\w+);/)?.[1] ?? 'image/jpeg'
    return {
      type: 'image' as const,
      source: {
        type: 'base64' as const,
        media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
        data,
      },
    }
  })

  const systemPrompt = `Você é um agrônomo virtual especializado em horticultura do Centro-Oeste do Brasil.
Analise as imagens fornecidas e forneça um diagnóstico em JSON com a estrutura exata abaixo.
Responda APENAS com JSON válido, sem markdown, sem texto adicional.

{
  "issue": "Nome do problema identificado (ex: Pinta-preta, Mosca-branca, Míldio)",
  "confidence": "alto" | "médio" | "baixo",
  "recommendation": "Orientação prática e direta em linguagem simples, máximo 3 frases",
  "needsAgronomist": true | false,
  "extremeCaution": true | false
}

Regras:
- confidence "baixo" se a imagem for pouco clara ou o problema for inconclusivo
- needsAgronomist: true quando o problema é grave, contagioso ou exige produto controlado
- extremeCaution: true quando há risco de perda total da lavoura ou produto tóxico
- Linguagem simples, acessível para agricultores familiares`

  const userMessage = `Cultura: ${cropLabel}
Problema observado: ${problemLabel}

Analise as ${photos.length} foto(s) e forneça o diagnóstico.`

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: [
            ...imageContent,
            { type: 'text', text: userMessage },
          ],
        },
      ],
    }),
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new DiagnosisError(`Erro na API (${response.status}): ${body}`, response.status)
  }

  const data = await response.json()
  const text: string = data.content?.[0]?.text ?? ''

  let result: DiagnosisResult
  try {
    result = JSON.parse(text)
  } catch {
    throw new DiagnosisError(`Resposta inválida da API: ${text}`)
  }

  if (!result.issue || !result.confidence || !result.recommendation) {
    throw new DiagnosisError('Diagnóstico incompleto recebido da API')
  }

  return result
}
