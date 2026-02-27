import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { diagnosePlant, DiagnosisError } from '../api/diagnosis'
import type { DiagnosisResult } from '../api/diagnosis'
import './Resultado.css'

interface LocationState {
  sessionId: string
  crop: string
  problemType: string
  photos: string[]
}

type FeedbackValue = 'sim' | 'nao'

const FEEDBACK_KEY = 'semeia_feedback'
const MAX_EXTRA_PHOTOS = 2

function saveFeedback(diagnosisId: string, feedback: FeedbackValue) {
  const existing = JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? '[]') as object[]
  existing.push({ diagnosisId, feedback, timestamp: Date.now() })
  localStorage.setItem(FEEDBACK_KEY, JSON.stringify(existing))
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function ConfidenceBadge({ value }: { value: DiagnosisResult['confidence'] }) {
  const map = {
    alto: { label: 'Confiança: Alta', className: 'badge--green' },
    médio: { label: 'Confiança: Média', className: 'badge--yellow' },
    baixo: { label: 'Confiança: Baixa', className: 'badge--red' },
  }
  const { label, className } = map[value]
  return <span className={`confidence-badge ${className}`}>{label}</span>
}

export default function Resultado() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null
  const extraInputRef = useRef<HTMLInputElement>(null)

  const [allPhotos, setAllPhotos] = useState<string[]>(state?.photos ?? [])
  const [result, setResult] = useState<DiagnosisResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [reanalyzing, setReanalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<FeedbackValue | null>(null)
  const [extraPhotos, setExtraPhotos] = useState<string[]>([])

  function runDiagnosis(photos: string[]) {
    if (!state) return
    diagnosePlant(state.crop, state.problemType, photos)
      .then(r => { setResult(r); setError(null) })
      .catch((err: unknown) => {
        if (err instanceof DiagnosisError) setError(err.message)
        else setError('Erro desconhecido ao analisar as fotos.')
      })
      .finally(() => { setLoading(false); setReanalyzing(false) })
  }

  useEffect(() => {
    if (!state) { navigate('/'); return }
    runDiagnosis(state.photos)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleExtraFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    const remaining = MAX_EXTRA_PHOTOS - extraPhotos.length
    const newBase64s = await Promise.all(files.slice(0, remaining).map(fileToBase64))
    setExtraPhotos(prev => [...prev, ...newBase64s])
    e.target.value = ''
  }

  function handleReanalyze() {
    if (!state || reanalyzing) return
    const combined = [...allPhotos, ...extraPhotos]
    setAllPhotos(combined)
    setExtraPhotos([])
    setReanalyzing(true)
    setLoading(true)
    runDiagnosis(combined)
  }

  function handleFeedback(value: FeedbackValue) {
    if (!state || feedback) return
    saveFeedback(state.sessionId, value)
    setFeedback(value)
  }

  if (loading) {
    return (
      <div className="resultado resultado--loading">
        <div className="spinner" />
        <p className="loading-text">{reanalyzing ? 'Re-analisando…' : 'Analisando suas fotos…'}</p>
        <p className="loading-sub">Isso pode levar alguns segundos</p>
      </div>
    )
  }

  if (error || !result) {
    return (
      <div className="resultado resultado--error">
        <div className="error-icon">⚠️</div>
        <h2>Não foi possível analisar</h2>
        <p className="error-msg">{error ?? 'Tente novamente.'}</p>
        <button className="btn-primary" onClick={() => navigate('/')}>Voltar ao início</button>
      </div>
    )
  }

  const isLowConfidence = result.confidence === 'baixo'
  const canAddExtra = extraPhotos.length < MAX_EXTRA_PHOTOS

  return (
    <div className="resultado">
      <header className="res-header">
        <h1 className="res-title">Diagnóstico</h1>
      </header>

      <div className="res-body">
        {/* Low confidence: request more photos (above results, non-blocking) */}
        {isLowConfidence && (
          <section className="res-section res-low-confidence">
            <p className="res-label">⚠️ Confiança baixa</p>
            <p className="lc-text">
              Não conseguimos identificar o problema com certeza.
              Adicione mais fotos da área afetada para melhorar o diagnóstico.
            </p>
            {canAddExtra && (
              <>
                <input
                  ref={extraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  className="file-input"
                  onChange={handleExtraFiles}
                  id="extra-photo-input"
                />
                <label htmlFor="extra-photo-input" className="add-extra-btn">
                  📷 Adicionar mais fotos ({extraPhotos.length}/{MAX_EXTRA_PHOTOS})
                </label>
              </>
            )}
            {extraPhotos.length > 0 && (
              <button className="btn-primary" onClick={handleReanalyze}>
                Re-analisar
              </button>
            )}
          </section>
        )}

        {result.extremeCaution && (
          <div className="banner banner--caution">
            ⚠️ <strong>Atenção máxima:</strong> Situação de risco elevado para a lavoura. Aja com cautela.
          </div>
        )}

        <section className="res-section res-issue">
          <p className="res-label">Problema identificado</p>
          <h2 className="res-issue-name">{result.issue}</h2>
          <ConfidenceBadge value={result.confidence} />
        </section>

        <section className="res-section">
          <p className="res-label">O que fazer</p>
          <p className="res-recommendation">{result.recommendation}</p>
        </section>

        {result.needsAgronomist && (
          <section className="res-section res-agronomist">
            <p className="res-agronomist-icon">👨‍🌾</p>
            <p className="res-agronomist-text">
              <strong>Consulte um agrônomo.</strong> Este problema pode exigir orientação técnica
              especializada ou uso de produto controlado.
            </p>
          </section>
        )}

        <p className="res-disclaimer">
          Este diagnóstico é probabilístico e pode conter imprecisões.
          Sempre considere a orientação de um profissional agronômico.
        </p>

        <section className="res-feedback">
          <p className="res-label">Isso ajudou?</p>
          {feedback ? (
            <p className="feedback-thanks">Obrigado pelo feedback! 🙏</p>
          ) : (
            <div className="feedback-btns">
              <button className="feedback-btn feedback-btn--yes" onClick={() => handleFeedback('sim')}>
                Sim ✓
              </button>
              <button className="feedback-btn feedback-btn--no" onClick={() => handleFeedback('nao')}>
                Não ✗
              </button>
            </div>
          )}
        </section>

        <button className="btn-primary res-new" onClick={() => navigate('/')}>
          Nova Análise
        </button>
      </div>
    </div>
  )
}
