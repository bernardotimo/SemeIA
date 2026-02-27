import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import './Fotos.css'

interface LocationState {
  crop: string
  problemType: string
}

const MAX_PHOTOS = 3
const SESSION_KEY = 'semeia_session'
const PENDING_KEY = 'semeia_pending'

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function Fotos() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null
  const inputRef = useRef<HTMLInputElement>(null)
  const isOnline = useOnlineStatus()

  const [photos, setPhotos] = useState<string[]>([])
  const [sessionId] = useState<string>(generateSessionId)
  const [pendingQueued, setPendingQueued] = useState(false)

  // When back online: auto-submit any pending session
  useEffect(() => {
    if (!isOnline || !pendingQueued) return
    const raw = localStorage.getItem(PENDING_KEY)
    if (!raw) return
    const pending = JSON.parse(raw) as { sessionId: string; crop: string; problemType: string; photos: string[] }
    localStorage.removeItem(PENDING_KEY)
    setPendingQueued(false)
    navigate('/resultado', { state: pending })
  }, [isOnline, pendingQueued, navigate])

  const canAnalyze = photos.length >= 1
  const canAddMore = photos.length < MAX_PHOTOS

  function persistSession(updatedPhotos: string[]) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      sessionId,
      crop: state?.crop,
      problemType: state?.problemType,
      photos: updatedPhotos,
      savedAt: Date.now(),
    }))
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    const remaining = MAX_PHOTOS - photos.length
    const newBase64s = await Promise.all(files.slice(0, remaining).map(fileToBase64))
    const updated = [...photos, ...newBase64s]
    setPhotos(updated)
    persistSession(updated)
    e.target.value = ''
  }

  function removePhoto(index: number) {
    const updated = photos.filter((_, i) => i !== index)
    setPhotos(updated)
    persistSession(updated)
  }

  function handleAnalyze() {
    const sessionState = {
      sessionId,
      crop: state?.crop ?? '',
      problemType: state?.problemType ?? '',
      photos,
    }

    if (!isOnline) {
      // Queue for when back online
      localStorage.setItem(PENDING_KEY, JSON.stringify(sessionState))
      setPendingQueued(true)
      return
    }

    navigate('/resultado', { state: sessionState })
  }

  return (
    <div className="fotos">
      <header className="fotos-header">
        <button className="back-btn" onClick={() => navigate('/diagnostico')}>←</button>
        <h1 className="fotos-title">Fotos da Planta</h1>
      </header>

      <div className="fotos-body">
        {pendingQueued && (
          <div className="offline-notice">
            📵 Sem conexão — diagnóstico pendente. Será enviado automaticamente quando você reconectar.
          </div>
        )}

        <p className="fotos-instructions">
          Fotografe a parte afetada da planta de perto.
          Você pode adicionar até {MAX_PHOTOS} fotos.
        </p>

        {photos.length > 0 && (
          <div className="thumbnails">
            {photos.map((src, i) => (
              <div key={i} className="thumbnail-wrap">
                <img src={src} className="thumbnail" alt={`Foto ${i + 1}`} />
                <button
                  className="remove-btn"
                  onClick={() => removePhoto(i)}
                  aria-label={`Remover foto ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {canAddMore && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="file-input"
              onChange={handleFileChange}
              id="photo-input"
            />
            <label htmlFor="photo-input" className="add-photo-btn">
              <span className="add-icon">📷</span>
              <span>{photos.length === 0 ? 'Tirar ou escolher foto' : 'Adicionar mais foto'}</span>
            </label>
          </>
        )}

        <p className="fotos-counter">
          {photos.length} / {MAX_PHOTOS} foto{photos.length !== 1 ? 's' : ''}
        </p>

        <div className="fotos-footer">
          <button
            className="btn-primary"
            onClick={handleAnalyze}
            disabled={!canAnalyze}
          >
            {isOnline ? 'Analisar' : 'Salvar e aguardar conexão'}
          </button>
        </div>
      </div>
    </div>
  )
}
