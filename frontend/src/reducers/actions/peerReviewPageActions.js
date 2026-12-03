const initializeAnswerSheet = (answerSheet) => {
  return {
    type: 'INITIALIZE_ANSWER_SHEET',
    payload: answerSheet,
  }
}

const updateAnswer = (answer, questionId) => {
  return {
    type: 'UPDATE_ANSWER',
    answer: answer,
    questionId: questionId,
  }
}
const updatePeerReview = (peerId, answer, questionId) => {
  return {
    type: 'UPDATE_PEER_REVIEW',
    answer: answer,
    peerId: peerId,
    questionId: questionId,
  }
}
const updateRadioRowTitle = (title, answer, questionId) => {
  return {
    type: 'UPDATE_RADIO_ROW_TITLE',
    answer: answer,
    title: title,
    questionId: questionId,
  }
}
const createPeers = (peers) => {
  return {
    type: 'CREATE_PEERS',
    payload: peers,
  }
}
const setSubmittedReviews = (submittedReviews) => {
  return {
    type: 'SET_SUBMITTED_REVIEWS',
    payload: submittedReviews,
  }
}
const setLoading = (loading) => {
  return {
    type: 'LOADING',
    payload: loading,
  }
}

const setQuestions = (questions) => {
  return {
    type: 'SET_QUESTIONS',
    payload: questions,
  }
}

const setConfiguration = (configurationId) => {
  return {
    type: 'SET_CONFIGURATION',
    payload: configurationId,
  }
}

export default {
  updateAnswer,
  updatePeerReview,
  updateRadioRowTitle,
  initializeAnswerSheet,
  createPeers,
  setSubmittedReviews,
  setLoading,
  setQuestions,
  setConfiguration,
}
