'use client'

import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Bold, Italic, Underline, List, ListOrdered, Code, Quote, Send, Eraser } from 'lucide-react'

interface AnswerSubmissionProps {
  questionId: string
  questionType: string
  options?: string[]
  onSubmit: (answer: any, isCorrect: boolean) => void
  currentAnswer?: any
}

export default function AnswerSubmission({ 
  questionId, 
  questionType, 
  options = [], 
  onSubmit, 
  currentAnswer 
}: AnswerSubmissionProps) {
  const { user } = useAuth()
  const [selectedOption, setSelectedOption] = useState<number | null>(
    typeof currentAnswer === 'number' ? currentAnswer : null
  )
  const [textAnswer, setTextAnswer] = useState<string>(
    typeof currentAnswer === 'string' ? currentAnswer : ''
  )
  const [formattedAnswer, setFormattedAnswer] = useState<string>(
    typeof currentAnswer === 'string' ? currentAnswer : ''
  )
  const [loading, setLoading] = useState(false)

  // Text formatting functions
  const insertFormatting = (before: string, after: string = '') => {
    const textarea = document.getElementById(`answer-textarea-${questionId}`) as HTMLTextAreaElement
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = textAnswer.substring(start, end)
    const newText = 
      textAnswer.substring(0, start) + 
      before + selectedText + after + 
      textAnswer.substring(end)
    
    setTextAnswer(newText)
    setFormattedAnswer(newText)
    
    // Restore cursor position
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + before.length, end + before.length)
    }, 0)
  }

  const formatButtons = [
    { icon: Bold, title: 'Kalın', action: () => insertFormatting('**', '**') },
    { icon: Italic, title: 'İtalik', action: () => insertFormatting('*', '*') },
    { icon: Underline, title: 'Altı çizili', action: () => insertFormatting('<u>', '</u>') },
    { icon: List, title: 'Liste', action: () => insertFormatting('\n- ', '') },
    { icon: ListOrdered, title: 'Numaralı liste', action: () => insertFormatting('\n1. ', '') },
    { icon: Code, title: 'Kod', action: () => insertFormatting('`', '`') },
    { icon: Quote, title: 'Alıntı', action: () => insertFormatting('> ', '') },
  ]

  const handleSubmit = async () => {
    if (!user?.uid) return
    
    let answer: any = null
    let isCorrect = false

    if (questionType === 'multiple_choice') {
      if (selectedOption === null) return
      answer = selectedOption
      // isCorrect will be determined by the parent component
    } else if (questionType === 'text' || questionType === 'essay') {
      if (!textAnswer.trim()) return
      answer = textAnswer.trim()
      // For text answers, we'll consider non-empty answers as potentially correct
      isCorrect = textAnswer.trim().length > 10 // Minimum 10 characters
    } else {
      // For other types, submit as-is
      answer = textAnswer.trim()
      isCorrect = textAnswer.trim().length > 0
    }

    setLoading(true)
    try {
      await onSubmit(answer, isCorrect)
    } catch (error) {
      console.error('Answer submission error:', error)
    } finally {
      setLoading(false)
    }
  }

  const clearAnswer = () => {
    setSelectedOption(null)
    setTextAnswer('')
    setFormattedAnswer('')
  }

  const renderPreview = () => {
    if (!formattedAnswer.trim()) return null

    // Simple markdown-like preview
    let preview = formattedAnswer
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
      .replace(/\*(.*?)\*/g, '<em>$1</em>') // Italic
      .replace(/`(.*?)`/g, '<code>$1</code>') // Code
      .replace(/^> (.*$)/gm, '<blockquote>$1</blockquote>') // Quote
      .replace(/^- (.*$)/gm, '<li>$1</li>') // List items
      .replace(/^\d+\. (.*$)/gm, '<li>$1</li>') // Numbered list items
      .replace(/\n/g, '<br />') // Line breaks

    return (
      <div className="mt-4 p-4 bg-slate-700 rounded-lg border border-slate-600">
        <h4 className="text-sm font-semibold text-gray-300 mb-2">Önizleme:</h4>
        <div 
          className="text-sm text-gray-200 prose prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: preview }}
        />
      </div>
    )
  }

  if (questionType === 'multiple_choice') {
    return (
      <div className="space-y-4">
        <div className="space-y-3">
          {options.map((option, index) => (
            <label key={index} className="flex items-center gap-3 p-3 rounded-lg border border-white/10 cursor-pointer hover:bg-white/5 transition-colors">
              <input
                type="radio"
                name={`answer-${questionId}`}
                value={index}
                checked={selectedOption === index}
                onChange={() => setSelectedOption(index)}
                className="w-4 h-4 text-blue-600 bg-slate-700 border-slate-600 focus:ring-blue-500 focus:ring-2"
              />
              <span className="text-gray-200">{option}</span>
            </label>
          ))}
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={handleSubmit}
            disabled={loading || selectedOption === null}
            className="flex-1 h-10 px-4 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Cevabı Gönder
              </>
            )}
          </button>
          
          {currentAnswer !== undefined && (
            <button
              onClick={clearAnswer}
              className="px-4 py-2 bg-slate-700 text-gray-300 rounded-lg hover:bg-slate-600 transition-colors flex items-center gap-2"
            >
              <Eraser className="w-4 h-4" />
              Temizle
            </button>
          )}
        </div>
      </div>
    )
  }

  // Text/Essay answer interface
  return (
    <div className="space-y-4">
      {/* Formatting Toolbar */}
      <div className="flex items-center gap-2 p-2 bg-slate-700 rounded-lg border border-slate-600">
        {formatButtons.map((btn, index) => (
          <button
            key={index}
            onClick={btn.action}
            title={btn.title}
            className="p-2 text-gray-400 hover:text-white hover:bg-slate-600 rounded transition-colors"
          >
            <btn.icon className="w-4 h-4" />
          </button>
        ))}
        
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-gray-400">
            {textAnswer.length}/1000
          </span>
        </div>
      </div>

      {/* Text Input */}
      <textarea
        id={`answer-textarea-${questionId}`}
        value={textAnswer}
        onChange={(e) => {
          setTextAnswer(e.target.value)
          setFormattedAnswer(e.target.value)
        }}
        placeholder="Cevabınızı buraya yazın... Markdown formatında biçimlendirme kullanabilirsiniz."
        className="w-full min-h-[200px] p-4 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
        maxLength={1000}
      />

      {/* Preview */}
      {renderPreview()}

      {/* Submit Button */}
      <div className="flex gap-3">
        <button
          onClick={handleSubmit}
          disabled={loading || !textAnswer.trim()}
          className="flex-1 h-10 px-4 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Cevabı Gönder
            </>
          )}
        </button>
        
        {currentAnswer !== undefined && (
          <button
            onClick={clearAnswer}
            className="px-4 py-2 bg-slate-700 text-gray-300 rounded-lg hover:bg-slate-600 transition-colors flex items-center gap-2"
          >
            <Eraser className="w-4 h-4" />
            Temizle
          </button>
        )}
      </div>

      {/* Formatting Help */}
      <div className="text-xs text-gray-400 bg-slate-700 p-3 rounded-lg">
        <p className="font-semibold mb-1">Biçimlendirme İpuçları:</p>
        <div className="grid grid-cols-2 gap-2">
          <div><strong>**metin**</strong> → Kalın</div>
          <div><em>*metin*</em> → İtalik</div>
          <div><code>`kod`</code> → Kod</div>
          <div>&gt; alıntı → Alıntı</div>
          <div>- liste → Liste</div>
          <div>1. liste → Numaralı liste</div>
        </div>
      </div>
    </div>
  )
}