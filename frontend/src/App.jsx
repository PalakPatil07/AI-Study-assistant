import { useMemo, useState } from 'react'
import {
  BookOpen, Brain, CheckCircle2, ChevronRight, ClipboardList, Download,
  FileText, GraduationCap, LoaderCircle, RotateCcw, Sparkles, Layers3
} from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

async function callApi(path, notes) {
  const response = await fetch(`${API_BASE}/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes })
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`)
  return data
}

function downloadText(content, filename) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [notes, setNotes] = useState('')
  const [activeTab, setActiveTab] = useState('summary')
  const [loading, setLoading] = useState('')
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')
  const [flashcards, setFlashcards] = useState([])
  const [revealed, setRevealed] = useState({})
  const [quiz, setQuiz] = useState([])
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const wordCount = useMemo(() => notes.trim() ? notes.trim().split(/\s+/).length : 0, [notes])
  const score = quiz.reduce((total, q, i) => total + (answers[i] === q.correct_answer ? 1 : 0), 0)

  async function generate(type) {
    if (notes.trim().length < 10) {
      setError('Please enter at least 10 characters of study notes.')
      return
    }
    setError('')
    setLoading(type)
    setActiveTab(type)
    try {
      const result = await callApi(type, notes.trim())
      if (type === 'summary') setSummary(result.summary)
      if (type === 'flashcards') {
        setFlashcards(result.flashcards)
        setRevealed({})
      }
      if (type === 'quiz') {
        setQuiz(result.questions)
        setAnswers({})
        setSubmitted(false)
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading('')
    }
  }

  function resetQuiz() {
    setAnswers({})
    setSubmitted(false)
  }

  const tabs = [
    { id: 'summary', label: 'Summary', icon: FileText },
    { id: 'flashcards', label: 'Flashcards', icon: Layers3 },
    { id: 'quiz', label: 'Quiz', icon: ClipboardList },
  ]

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon"><GraduationCap size={22}/></span><span>Study<span className="brand-accent">Mate</span></span></a>
        <span className="topbar-note"><span className="status-dot"/> AI-powered learning workspace</span>
      </header>

      <main className="main-wrap">
        <section className="hero">
          <div className="eyebrow"><Sparkles size={14}/> YOUR PERSONAL AI STUDY PARTNER</div>
          <h1>Study smarter.<br/><span>Learn with confidence.</span></h1>
          <p>Turn your notes into clear summaries, smart flashcards, and practice quizzes in seconds.</p>
        </section>

        <section className="workspace">
          <div className="section-heading">
            <div><h2><BookOpen size={20}/> Your study material</h2><p>Paste your class notes or any topic you want to revise.</p></div>
            <span className="word-count">{wordCount} words</span>
          </div>
          <textarea
            className="notes-input"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Paste your study notes here...&#10;&#10;For example: Photosynthesis is the process by which green plants convert light energy into chemical energy..."
            maxLength={50000}
          />
          <div className="input-footer"><span>Up to 50,000 characters</span><span>{notes.length.toLocaleString()} / 50,000</span></div>

          {error && <div className="error-message" role="alert">{error}</div>}

          <div className="action-grid">
            <button className={`action-card purple ${loading === 'summary' ? 'is-loading' : ''}`} onClick={() => generate('summary')} disabled={!!loading}>
              <span className="action-icon"><FileText size={21}/></span>
              <span className="action-copy"><strong>Generate summary</strong><small>Key points, organized clearly</small></span>
              {loading === 'summary' ? <LoaderCircle className="spin"/> : <ChevronRight size={18}/>}
            </button>
            <button className={`action-card blue ${loading === 'flashcards' ? 'is-loading' : ''}`} onClick={() => generate('flashcards')} disabled={!!loading}>
              <span className="action-icon"><Layers3 size={21}/></span>
              <span className="action-copy"><strong>Create flashcards</strong><small>Practice question & answer pairs</small></span>
              {loading === 'flashcards' ? <LoaderCircle className="spin"/> : <ChevronRight size={18}/>}
            </button>
            <button className={`action-card orange ${loading === 'quiz' ? 'is-loading' : ''}`} onClick={() => generate('quiz')} disabled={!!loading}>
              <span className="action-icon"><Brain size={21}/></span>
              <span className="action-copy"><strong>Build a quiz</strong><small>Test yourself with 5 questions</small></span>
              {loading === 'quiz' ? <LoaderCircle className="spin"/> : <ChevronRight size={18}/>}
            </button>
          </div>
        </section>

        {loading && <div className="loading-line"><LoaderCircle className="spin" size={17}/> Creating your {loading} with Gemini AI…</div>}

        {(summary || flashcards.length > 0 || quiz.length > 0) && (
          <section className="results-section">
            <div className="results-title"><div><div className="eyebrow">YOUR LEARNING TOOLS</div><h2>Study workspace</h2></div><span className="ready-pill"><CheckCircle2 size={14}/> Ready to learn</span></div>
            <div className="tabs" role="tablist">
              {tabs.map(tab => {
                const Icon = tab.icon
                const available = tab.id === 'summary' ? !!summary : tab.id === 'flashcards' ? flashcards.length > 0 : quiz.length > 0
                return <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} className={`tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)} disabled={!available}><Icon size={16}/>{tab.label}</button>
              })}
            </div>

            {activeTab === 'summary' && summary && <div className="result-panel">
              <div className="panel-heading"><div><span className="panel-icon purple-bg"><FileText size={18}/></span><div><h3>Study summary</h3><p>A structured overview of your notes</p></div></div><button className="download-btn" onClick={() => downloadText(summary, 'study-summary.txt')}><Download size={15}/> Download</button></div>
              <div className="summary-content">{summary}</div>
            </div>}

            {activeTab === 'flashcards' && flashcards.length > 0 && <div className="result-panel">
              <div className="panel-heading"><div><span className="panel-icon blue-bg"><Layers3 size={18}/></span><div><h3>Flashcard deck</h3><p>{flashcards.length} cards · Select a card to reveal its answer</p></div></div><button className="download-btn" onClick={() => downloadText(flashcards.map((c,i) => `Card ${i+1}\nQ: ${c.question}\nA: ${c.answer}`).join('\n\n'), 'study-flashcards.txt')}><Download size={15}/> Download</button></div>
              <div className="flashcard-grid">{flashcards.map((card, i) => <button className={`flashcard ${revealed[i] ? 'revealed' : ''}`} key={i} onClick={() => setRevealed(prev => ({...prev, [i]: !prev[i]}))}><span className="card-number">CARD {String(i+1).padStart(2,'0')}</span><strong>{revealed[i] ? card.answer : card.question}</strong><span className="flip-hint">{revealed[i] ? 'Click to see question' : 'Click to reveal answer'} <RotateCcw size={13}/></span></button>)}</div>
            </div>}

            {activeTab === 'quiz' && quiz.length > 0 && <div className="result-panel">
              <div className="panel-heading"><div><span className="panel-icon orange-bg"><Brain size={18}/></span><div><h3>Knowledge check</h3><p>Choose the best answer for each question</p></div></div><span className="question-count">{quiz.length} QUESTIONS</span></div>
              {submitted && <div className="score-banner"><div><span className="score-label">YOUR SCORE</span><strong>{score} / {quiz.length}</strong></div><div className="score-message">{score === quiz.length ? 'Perfect score! Excellent work.' : score >= 3 ? 'Great effort! Keep revising.' : 'Keep practicing. You’ve got this!'}</div><button className="retry-btn" onClick={resetQuiz}><RotateCcw size={14}/> Try again</button></div>}
              <div className="quiz-list">{quiz.map((q, i) => <div className="quiz-question" key={i}><div className="question-label">QUESTION {i+1}</div><h4>{q.question}</h4><div className="options-list">{q.options.map((option, j) => {
                const selected = answers[i] === option
                const correct = submitted && option === q.correct_answer
                const wrong = submitted && selected && !correct
                return <button key={j} disabled={submitted} className={`option ${selected ? 'selected' : ''} ${correct ? 'correct' : ''} ${wrong ? 'wrong' : ''}`} onClick={() => setAnswers(prev => ({...prev, [i]: option}))}><span className="option-letter">{String.fromCharCode(65+j)}</span><span>{option}</span>{correct && <CheckCircle2 size={17}/>}</button>
              })}</div>{submitted && <div className="explanation"><strong>{answers[i] === q.correct_answer ? 'Correct!' : `Correct answer: ${q.correct_answer}`}</strong>{q.explanation && <p>{q.explanation}</p>}</div>}</div>)}</div>
              {!submitted && <button className="submit-quiz" disabled={Object.keys(answers).length !== quiz.length} onClick={() => setSubmitted(true)}>Submit answers <ChevronRight size={17}/></button>}
            </div>}
          </section>
        )}
        <footer><span>StudyMate</span> · Built with React, FastAPI & Google Gemini <span className="footer-right">Made for better learning ✦</span></footer>
      </main>
    </div>
  )
}
