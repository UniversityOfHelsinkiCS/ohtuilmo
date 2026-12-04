import { withRouter } from '../utils/withRouter'
import React from 'react'
import { connect } from 'react-redux'

import './PeerReviewPage.css'
import { getUser, extractCallingName } from '../utils/functions'
import { NotInGroupPlaceholder, LoadingPlaceholder } from './common/Placeholders'
import Markdown from './common/Markdown'
import { validateAnswers } from './peerReviewValidation'

// Actions
import appActions from '../reducers/actions/appActions'
import * as notificationActions from '../reducers/actions/notificationActions'
import peerReviewPageActions from '../reducers/actions/peerReviewPageActions.js'
// Services
import peerReviewService from '../services/peerReview'
import groupManagementService from '../services/groupManagement'
import timeLogService from '../services/timeLogs'

import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import { Table, TableHead, TableRow, TableBody, TableCell, Container } from '@mui/material'

// The answers are saved in the browser while writing, so that they are not lost
// if submitting fails, e.g. because the login session has expired.
const draftKey = (reviewConf, reviewRound) =>
  `peerReviewDraft:${getUser()?.student_number}:${reviewConf}:${reviewRound}`

// the draft is used only if it was saved for the same questions
const loadDraft = (key, answerSheet) => {
  try {
    const draft = JSON.parse(window.localStorage.getItem(key))
    const sameQuestions =
      Array.isArray(draft) &&
      draft.length === answerSheet.length &&
      draft.every(
        (answer, i) => answer.id === answerSheet[i].id && answer.type === answerSheet[i].type,
      )
    return sameQuestions ? draft : null
  } catch {
    return null
  }
}

const saveDraft = (key, answerSheet) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(answerSheet))
  } catch {
    // storage full or disabled, the answers are still on the page
  }
}

const removeDraft = (key) => {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // storage disabled
  }
}

class PeerReview extends React.Component {
  // the problems are shown after the first submit and updated while answering
  state = { showProblems: false }

  draftKey() {
    return draftKey(this.props.reviewConf, this.props.reviewRound)
  }

  componentDidUpdate(prevProps) {
    if (this.props.reviewConf !== prevProps.reviewConf) {
      this.loadPeerReview()
    }

    const { answerSheet, isInitializing } = this.props
    if (answerSheet !== prevProps.answerSheet && !isInitializing && answerSheet.length > 0) {
      saveDraft(this.draftKey(), answerSheet)
    }
  }

  componentDidMount() {
    this.loadPeerReview()
  }

  async loadPeerReview() {
    // the peer review configuration is fetched in App.jsx and is 0 until then
    if (!this.props.reviewConf) {
      return
    }

    // If we already have the questions and answers loaded in Redux we can skip fetching
    if (this.props.answerSheet && this.props.answerSheet.length > 0 && !this.props.isInitializing) {
      return
    }

    this.props.setLoading(true)

    try {
      const group = await groupManagementService.getByStudent()
      if (group) {
        const reviewQuestionsSet = await peerReviewService.getReviewQuestions(
          this.props.reviewConf,
          this.props.reviewRound,
        )

        const questionObject = { questions: reviewQuestionsSet.questions }

        this.props.setQuestions(questionObject)

        this.fetchPeerReviewQuestions(group.students, reviewQuestionsSet)
        this.props.createPeers(group.students)
        const submittedReviews = await peerReviewService.get()
        this.props.setSubmittedReviews(submittedReviews)
      } else {
        this.props.setLoading(false)
      }
    } catch (e) {
      console.log('error happened', e.response)
      this.props.setError('Something is wrong... try reloading the page')
    }
  }

  async fetchPeerReviewQuestions(peers, questionObject) {
    const projectHours = await timeLogService.getProjectHoursByStudent()

    const initializeProjectHours = (question, questionId) => {
      return {
        type: 'number',
        questionHeader: question.header,
        id: questionId,
        answer: Math.round(projectHours),
      }
    }

    const initializeRadioAnswer = (question, questionId) => {
      let peerAnswers = {
        type: 'radio',
        id: questionId,
        questionHeader: question.header,
        peers: {},
      }

      peers.forEach((peer) => (peerAnswers.peers[peer.first_names + ' ' + peer.last_name] = null))

      return peerAnswers
    }

    const initializeRadioOneliner = (question, questionId) => {
      return {
        type: 'radioOneliner',
        id: questionId,
        questionHeader: question.header,
        options: question.options,
        optional: question.optional ?? false,
        hideForInstructor: question.hideForInstructor ?? false,
        answer: null,
      }
    }

    const initializeRadioRowTitlesAnswer = (question, questionId) => {
      const radioRowTitleAnswers = {
        type: 'radioRowTitles',
        id: questionId,
        questionHeader: question.header,
        options: question.options,
        optional: question.optional ?? false,
        hideForInstructor: question.hideForInstructor ?? false,
        titles: question.titles,
        titleAnswers: {},
      }

      question.titles.forEach((title) => (radioRowTitleAnswers.titleAnswers[title] = null))
      return radioRowTitleAnswers
    }

    const initializeNumberAnswer = (question, questionId) => {
      return {
        type: 'number',
        questionHeader: question.header,
        id: questionId,
        optional: question.optional ?? false,
        hideForInstructor: question.hideForInstructor ?? false,
        answer: 0,
      }
    }

    const initializeTextAnswer = (question, questionId) => {
      return {
        type: 'text',
        questionHeader: question.header,
        id: questionId,
        optional: question.optional ?? false,
        answer: '',
        hideForInstructor: question.hideForInstructor ?? false,
      }
    }

    const initializePeerReview = (question, questionId) => {
      let peerTextAnswers = {
        type: 'peerReview',
        questionHeader: question.header,
        id: questionId,
        peers: {},
      }

      peers.forEach(
        (peer) => (peerTextAnswers.peers[peer.first_names + ' ' + peer.last_name] = null),
      )

      return peerTextAnswers
    }

    const tempAnswerSheet = questionObject.questions.map((question, questionID) => {
      if (question.header === 'Kuinka monta tuntia käytit ohjelmistotuotantoprojektiin yhteensä?') {
        return initializeProjectHours(question, questionID)
      } else if (question.type === 'radio') {
        return initializeRadioAnswer(question, questionID)
      } else if (question.type === 'radioOneliner') {
        return initializeRadioOneliner(question, questionID)
      } else if (question.type === 'peerReview') {
        return initializePeerReview(question, questionID)
      } else if (question.type === 'text') {
        return initializeTextAnswer(question, questionID)
      } else if (question.type === 'number') {
        return initializeNumberAnswer(question, questionID)
      } else if (question.type === 'radioRowTitles') {
        return initializeRadioRowTitlesAnswer(question, questionID)
      } else {
        return question
      }
    })
    this.props.initializeAnswerSheet(loadDraft(this.draftKey(), tempAnswerSheet) || tempAnswerSheet)
  }

  Submit = async (event, answerSheet, reviewConf) => {
    event.preventDefault()

    const problems = validateAnswers(answerSheet, this.props.peers)
    if (Object.keys(problems).length > 0) {
      const headers = Object.keys(problems).map(
        (id) => this.props.questionObject.questions[id].header,
      )
      this.props.setError(`Answers are missing: ${headers.join(', ')}`, 10000)
      this.setState({ showProblems: true }, () =>
        document
          .querySelector('.peer-review-box--error')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      )
      return
    }

    const answer = window.confirm('Answers can not be changed after submitting. Continue?')
    if (!answer) return
    try {
      const createdReview = await peerReviewService.create({
        peerReview: {
          answer_sheet: answerSheet,
          user_id: getUser().student_number,
          configuration_id: reviewConf,
          review_round: this.props.reviewRound,
        },
      })
      removeDraft(this.draftKey())
      this.props.setSubmittedReviews(this.props.submittedReviews.concat(createdReview))
      this.props.setSuccess('Peer review saved!')
      this.props.history.push('/')
    } catch (e) {
      console.log('error happened', e.response)
      // no response: an expired Shibboleth session redirects the request to the login page
      if (!e.response || e.response.status === 401) {
        this.props.setError(
          'Your session has expired. Your answers are saved in this browser, reload the page and submit again.',
          60000,
        )
      } else {
        this.props.setError(e.response.data?.error || 'Saving failed, please try again.')
      }
    }
  }

  render() {
    const {
      answerSheet,
      updateAnswer,
      updatePeerReview,
      updateRadioRowTitle,
      peers,
      groupsLoading,
      submittedReviews,
      isInitializing,
      questionObject,
      reviewConf,
      reviewOpen,
      reviewRound,
    } = this.props

    if (isInitializing) {
      return <LoadingPlaceholder />
    } else if (!reviewOpen) {
      return (
        <div className="peer-review-container">
          <h1 className="peer-review-container__h1">Peer review is not currently open!</h1>
        </div>
      )
    } else if (groupsLoading) {
      return <NotInGroupPlaceholder />
    } else if (submittedReviews.length >= reviewRound) {
      return (
        <div className="peer-review-container">
          <h1 className="peer-review-container__h1">Peer review already submitted!</h1>
        </div>
      )
    } else {
      return (
        <Container aria-label="peer-review-container">
          <h1 className="peer-review-container__h1">Peer Review</h1>
          <Questions
            peers={peers}
            questions={questionObject.questions}
            answerSheet={answerSheet}
            updateAnswer={updateAnswer}
            updatePeerReview={updatePeerReview}
            updateRadioRowTitle={updateRadioRowTitle}
            problems={this.state.showProblems ? validateAnswers(answerSheet, peers) : {}}
          />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Button
              margin-right="auto"
              margin-left="auto"
              variant="contained"
              color="primary"
              onClick={(event) => this.Submit(event, answerSheet, reviewConf)}
            >
              Submit
            </Button>
          </div>
        </Container>
      )
    }
  }
}

export const Questions = ({
  questions,
  peers,
  answerSheet,
  updateAnswer,
  updatePeerReview,
  updateRadioRowTitle,
  problems = {},
}) => {
  return (
    <div>
      {questions.map((question, questionId) => {
        return (
          <Question
            key={questionId}
            question={question}
            peers={peers}
            questionId={questionId}
            answerSheet={answerSheet}
            updateAnswer={updateAnswer}
            updatePeerReview={updatePeerReview}
            updateRadioRowTitle={updateRadioRowTitle}
            problem={problems[questionId]}
          />
        )
      })}
    </div>
  )
}

const QuestionProblem = ({ problem }) =>
  problem ? (
    <p className="peer-review-box__problem" data-cy="question-error">
      {problem}
    </p>
  ) : null

const Question = ({
  peers,
  question,
  questionId,
  answerSheet,
  updateAnswer,
  updatePeerReview,
  updateRadioRowTitle,
  problem,
}) => {
  const boxClass = problem ? 'peer-review-box peer-review-box--error' : 'peer-review-box'

  if (questionId === undefined) {
    console.error('No questionId given')
    return (
      <div>
        <p>No questionId for this question!</p>
      </div>
    )
  }
  if (question.type === 'radio') {
    let temp = question.options

    if (question.options === undefined) {
      temp = [0, 1, 2, 3, 4, 5]
    }
    return (
      <div className={boxClass}>
        <h3 className="peer-review-box__h3">{question.header}</h3>
        <QuestionProblem problem={problem} />
        <Table size="small" className="peer-review-box__radio-button-table">
          <TableHead>
            <TableRow hover>
              <TableCell className="peer-review-box__radio-header" />
              <OptionHeaders options={temp} />
            </TableRow>
          </TableHead>
          <TableBody>
            <QuestionRows
              peers={peers}
              options={temp}
              questionId={questionId}
              questionName={question.header}
              answerSheet={answerSheet[questionId]}
              updatePeerReview={updatePeerReview}
            />
          </TableBody>
        </Table>
      </div>
    )
  } else if (question.type === 'radioOneliner') {
    let temp = question.options

    if (question.options === undefined) {
      temp = ['Kyllä', 'Ei']
    }
    return (
      <div className={boxClass}>
        <h3 className="peer-review-box__h3">{question.header}</h3>
        <p>{question.description}</p>
        <QuestionProblem problem={problem} />
        <Table size="small" className="peer-review-box__radio-button-table">
          <TableHead>
            <TableRow hover>
              <OptionHeaders options={temp} />
            </TableRow>
          </TableHead>
          <TableBody>
            <QuestionRowOneLine
              options={temp}
              questionId={questionId}
              questionName={question.header}
              answerSheet={answerSheet[questionId]}
              updateAnswer={updateAnswer}
            />
          </TableBody>
        </Table>
      </div>
    )
  } else if (question.type === 'peerReview') {
    return (
      <div className={boxClass}>
        <h3 className="peer-review-box__h3">{question.header}</h3>
        <QuestionProblem problem={problem} />
        <p>{question.description}</p>

        <PeerReviewTextFields
          peers={peers}
          questionId={questionId}
          answerSheet={answerSheet}
          updatePeerReview={updatePeerReview}
        />
      </div>
    )
  } else if (question.type === 'text') {
    return (
      <div className={boxClass}>
        <div className="peer-review-box__text-question-container">
          <div>
            <h3 className="peer-review-box__h3">
              {question.optional ? `${question.header} (vapaaehtoinen kenttä)` : question.header}
            </h3>
            <QuestionProblem problem={problem} />
            <p>{question.description}</p>

            <TextField
              value={answerSheet[questionId].answer}
              rows="4"
              style={{ width: '75%' }}
              multiline
              variant="outlined"
              onChange={(e) => textFieldHandler(e.target.value, questionId, updateAnswer)}
            />
          </div>
        </div>
      </div>
    )
  } else if (question.type === 'number') {
    return (
      <div className={boxClass}>
        <h3>{question.header}</h3>
        <QuestionProblem problem={problem} />
        <p>{question.description}</p>

        <input
          type="number"
          data-cy={`input_number_${question.header}`}
          value={answerSheet[questionId].answer}
          onChange={(e) => textFieldHandler(e.target.value, questionId, updateAnswer)}
        />
      </div>
    )
  } else if (question.type === 'info') {
    return (
      <div className={boxClass}>
        <h3>{question.header}</h3>
        <div className="peer-review__description">
          <Markdown>{question.description}</Markdown>
        </div>
      </div>
    )
  } else if (question.type === 'radioRowTitles') {
    return (
      <div className={boxClass}>
        <h3 className="peer-review-box__h3">{question.header}</h3>
        <p>{question.description}</p>
        <QuestionProblem problem={problem} />
        <Table size="small" className="peer-review-box__radio-button-table">
          <TableHead>
            <TableRow hover>
              <OptionHeaders options={['', ...question.options]} />
            </TableRow>
          </TableHead>
          <QuestionRowTitles
            options={question.options}
            questionId={questionId}
            questionName={question.header}
            titles={question.titles}
            answerSheet={answerSheet[questionId]}
            updateRadioRowTitle={updateRadioRowTitle}
          />
        </Table>
      </div>
    )
  } else {
    return (
      <div>
        <p>Incorrect question type</p>
      </div>
    )
  }
}

const OptionHeaders = ({ options }) => {
  return options.map((option, optionId) => {
    return (
      <TableCell className="peer-review-box__radio-header" key={optionId}>
        {option}
      </TableCell>
    )
  })
}

const QuestionRows = ({
  peers,
  options,
  questionId,
  questionName,
  answerSheet,
  updatePeerReview,
}) => (
  <React.Fragment>
    {peers.map((peer, mappiAvain) => (
      <QuestionRow
        key={mappiAvain}
        options={options}
        peerName={extractCallingName(peer.first_names) + ' ' + peer.last_name}
        peerId={peer.first_names + ' ' + peer.last_name}
        questionId={questionId}
        questionName={questionName}
        answerSheet={answerSheet}
        updatePeerReview={updatePeerReview}
      />
    ))}
  </React.Fragment>
)

const PeerReviewTextFields = ({ peers, questionId, answerSheet, updatePeerReview }) => {
  return (
    <div className="peer-review-box__text-field-rows">
      {peers.map((peer, key) => (
        <div key={key} className="peer-review-box__text-field-container">
          <p className="peer-review-box__name-text">
            {extractCallingName(peer.first_names) + ' ' + peer.last_name}:{' '}
          </p>
          <TextField
            className="peer-review-box__text-field"
            value={answerSheet[questionId].peers[`${peer.first_names} ${peer.last_name}`] ?? ''}
            rows="2"
            multiline
            variant="outlined"
            onChange={(e) =>
              peerReviewHandler(
                `${peer.first_names} ${peer.last_name}`,
                e.target.value,
                questionId,
                updatePeerReview,
              )
            }
          />
        </div>
      ))}
    </div>
  )
}

const QuestionRow = ({
  peerName,
  options,
  peerId,
  questionId,
  questionName,
  answerSheet,
  updatePeerReview,
}) => {
  return (
    <TableRow hover className="peer-review-box__peer-row">
      <TableCell align="center">{peerName}</TableCell>
      {options.map((buttonId, buttonNumber) => {
        return (
          <TableCell className="peer-review-box__radio-button" key={buttonId}>
            <input
              type="radio"
              name={questionName.toString() + peerId.toString()}
              checked={answerSheet.peers[peerId] === buttonNumber}
              onChange={() => updatePeerReview(peerId, buttonNumber, questionId)}
            />
          </TableCell>
        )
      })}
    </TableRow>
  )
}

const QuestionRowOneLine = ({ options, questionId, questionName, answerSheet, updateAnswer }) => {
  return (
    <TableRow hover className="peer-review-box__peer-row">
      {options.map((buttonId, buttonNumber) => {
        return (
          <TableCell className="peer-review-box__radio-button" key={buttonId}>
            <input
              type="radio"
              name={questionName.toString()}
              checked={answerSheet.answer === buttonNumber}
              onChange={() => updateAnswer(buttonNumber, questionId)}
            />
          </TableCell>
        )
      })}
    </TableRow>
  )
}

const QuestionRowTitle = ({
  title,
  options,
  titleId,
  questionId,
  questionName,
  answerSheet,
  updateRadioRowTitle,
}) => {
  return (
    <TableRow hover className="peer-review-box__peer-row">
      <TableCell align="center">{title}</TableCell>
      {options.map((buttonId, buttonNumber) => {
        return (
          <TableCell className="peer-review-box__radio-button" key={buttonId}>
            <input
              type="radio"
              name={questionName.toString() + titleId.toString()}
              // needs to be like this for prereview
              checked={
                answerSheet.titleAnswers ? answerSheet.titleAnswers[title] === buttonNumber : false
              }
              onChange={() => updateRadioRowTitle(title, buttonNumber, questionId)}
            />
          </TableCell>
        )
      })}
    </TableRow>
  )
}

const QuestionRowTitles = ({
  options,
  questionId,
  titles,
  questionName,
  answerSheet,
  updateRadioRowTitle,
}) => {
  return (
    <TableBody>
      {titles.map((title, titleId) => {
        return (
          <QuestionRowTitle
            key={title}
            title={title}
            options={options}
            titleId={titleId}
            questionId={questionId}
            questionName={questionName}
            answerSheet={answerSheet}
            updateRadioRowTitle={updateRadioRowTitle}
          />
        )
      })}
    </TableBody>
  )
}

const peerReviewHandler = (peerId, value, questionId, updatePeerReview) => {
  updatePeerReview(peerId, value, questionId)
}

const textFieldHandler = (value, questionId, updateAnswer) => {
  updateAnswer(value, questionId)
}

const mapStateToProps = (state) => {
  return {
    answerSheet: state.peerReviewPage.answerSheet,
    isInitializing: state.peerReviewPage.isInitializing,
    peers: state.peerReviewPage.peers,
    groupsLoading: state.peerReviewPage.groupsLoading,
    submittedReviews: state.peerReviewPage.submittedReviews,
    questionObject: state.peerReviewPage.questions,
    reviewConf: state.registrationManagement.peerReviewConf,
    reviewRound: state.registrationManagement.peerReviewRound,
    reviewOpen: state.registrationManagement.peerReviewOpen,
  }
}

const mapDispatchToProps = {
  ...peerReviewPageActions,
  ...notificationActions,
  ...appActions,
}

const ConnectedPeerReview = connect(mapStateToProps, mapDispatchToProps)(PeerReview)
export default withRouter(ConnectedPeerReview)
