import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Diagnostico.css'

const CROPS = [
  { id: 'tomate', label: 'Tomate', emoji: '🍅' },
  { id: 'pimentao', label: 'Pimentão', emoji: '🫑' },
  { id: 'pepino', label: 'Pepino', emoji: '🥒' },
  { id: 'alface', label: 'Alface', emoji: '🥬' },
  { id: 'cenoura', label: 'Cenoura', emoji: '🥕' },
  { id: 'outro', label: 'Outro', emoji: '🌿' },
]

const PROBLEM_TYPES = [
  { id: 'manchas', label: 'Manchas', emoji: '🔴' },
  { id: 'insetos', label: 'Insetos', emoji: '🐛' },
  { id: 'amarelamento', label: 'Amarelamento', emoji: '🟡' },
  { id: 'fungico', label: 'Sintomas fúngicos', emoji: '🍄' },
  { id: 'outro', label: 'Outro', emoji: '❓' },
]

export default function Diagnostico() {
  const navigate = useNavigate()
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null)
  const [selectedProblem, setSelectedProblem] = useState<string | null>(null)

  const canProceed = selectedCrop !== null && selectedProblem !== null

  function handleNext() {
    if (!canProceed) return
    navigate('/fotos', { state: { crop: selectedCrop, problemType: selectedProblem } })
  }

  return (
    <div className="diagnostico">
      <header className="diag-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h1 className="diag-title">Novo Diagnóstico</h1>
      </header>

      <div className="diag-body">
        <section className="diag-section">
          <h2 className="section-label">Qual é a sua cultura?</h2>
          <div className="option-grid">
            {CROPS.map(crop => (
              <button
                key={crop.id}
                className={`option-btn ${selectedCrop === crop.id ? 'option-btn--selected' : ''}`}
                onClick={() => setSelectedCrop(crop.id)}
              >
                <span className="option-emoji">{crop.emoji}</span>
                <span className="option-label">{crop.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="diag-section">
          <h2 className="section-label">Qual problema você está vendo?</h2>
          <div className="option-grid">
            {PROBLEM_TYPES.map(problem => (
              <button
                key={problem.id}
                className={`option-btn ${selectedProblem === problem.id ? 'option-btn--selected' : ''}`}
                onClick={() => setSelectedProblem(problem.id)}
              >
                <span className="option-emoji">{problem.emoji}</span>
                <span className="option-label">{problem.label}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="diag-footer">
          <button
            className="btn-primary"
            onClick={handleNext}
            disabled={!canProceed}
          >
            Próximo
          </button>
        </div>
      </div>
    </div>
  )
}
