import { useState } from 'react'
import TextField from '@mui/material/TextField'
import Container from '@mui/material/Container'

const validateQuestionsJson = (str) => {
  try {
    const obj = JSON.parse(str)
    if (!Array.isArray(obj)) {
      return { ok: false, error: 'Questions should be an array' }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Field contains invalid JSON' }
  }
}

const parseQuestions = (str) => {
  try {
    const questions = JSON.parse(str)
    return Array.isArray(questions) ? questions : null
  } catch {
    return null
  }
}

const QuestionSetForm = ({
  initialName,
  initialQuestionsJson,
  onSubmit,
  controls,
  renderPreview,
}) => {
  const [name, setName] = useState(initialName || '')
  const [questionsJson, setQuestionsJson] = useState(initialQuestionsJson || '')
  const [questionsError, setQuestionsError] = useState('')

  const clearQuestionsError = () => {
    if (questionsError !== '') {
      setQuestionsError('')
    }
  }

  const handleNameChange = (e) => {
    setName(e.target.value)
  }
  const handleQuestionsChange = (e) => {
    setQuestionsJson(e.target.value)
    clearQuestionsError()
  }

  const handleFormSubmit = (e) => {
    e.preventDefault()

    const { ok, error } = validateQuestionsJson(questionsJson)
    if (!ok) {
      setQuestionsError(error)
      return
    }

    onSubmit(name, questionsJson)
    setName('')
    setQuestionsJson('')
  }

  // the preview is kept outside of the form, so that its inputs (some of them
  // required) do not take part in validating and submitting the form
  return (
    <Container>
      <form aria-label="question-set-form" onSubmit={handleFormSubmit}>
        <TextField
          fullWidth
          required
          label="Add name"
          margin="normal"
          value={name}
          onChange={handleNameChange}
        />
        <TextField
          error={!!questionsError}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: {
              style: {
                fontFamily: 'source-code-pro, Menlo, Monaco, Consolas, "Courier New", monospace',
                fontSize: '0.9em',
              },
            },
          }}
          fullWidth
          required
          label="Questions (JSON)"
          helperText={questionsError || ''}
          margin="normal"
          multiline
          rows={28}
          value={questionsJson}
          onChange={handleQuestionsChange}
          placeholder={`
            Available question types:
            
            - number
            - radio
            - radioOneliner
            - radioRowTitles
            - peerReview (individual text fields for each team member)
            - text (single text field)

            Available keys for quatsion types:
            - type: question type, text
            - header: question, text
            - description: description, text, optional
            - options: where to choose from, array, needed for all radio types
            - optional: whether the questions must be answered, boolean, optional
            - rowTitleOptions: titles, array, needed for radioRowTitles
            - hideForInstructor: whether instructor should see the answers, boolean, optional
            
            For example:

            [
              {
                "type": "number",
                "header": "Kuinka monta tuntia käytit projektin parissa?",
                "description": "Arvioi käyttämäsi aika tunteina."
              },
              {
                "type": "radio",
                "header": "Tiimin jäsenten tekninen kontribuutio",
                "options": [1, 2, 3, 4, 5]
              },
              {
                "type": "peerReview",
                "header": "Teknisen kontribuution arviointi",
                "description": "Arvioi sanallisesti tiimin jäsenten teknistä kontribuutiota."
              }
            ]
        `}
        />
        {controls}
      </form>
      {renderPreview && (
        <div style={{ marginTop: 2 }}>
          <h3>Preview</h3>
          {parseQuestions(questionsJson) ? (
            renderPreview(parseQuestions(questionsJson))
          ) : (
            <p>The preview is shown when the questions field contains a valid JSON array.</p>
          )}
        </div>
      )}
    </Container>
  )
}

export default QuestionSetForm
