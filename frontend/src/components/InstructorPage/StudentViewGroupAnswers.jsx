import { Table, TableRow, TableCell, TableHead, TableBody, Typography, Box } from '@mui/material'

import './InstructorPage.css'
import { answerTo } from './answerSheets'

const PeerReviewAnswer = ({ answers, questionHeader, student }) => {
  const studentName = `${student.first_names} ${student.last_name}`

  return (
    <div className="padding-left-18">
      <h3>{questionHeader}</h3>
      <Table>
        <TableBody>
          {answers.map((answer, index) => (
            <TableRow key={`peer-review-${index}`}>
              <TableCell width={200} sx={{ fontWeight: '800' }}>
                {`${answer.student.first_names} ${answer.student.last_name}`} says:&nbsp;
              </TableCell>
              <TableCell>{answer.peers[studentName]}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

const RadioAnswer = ({ answers, questionHeader, student }) => {
  const allPeers = answers.reduce((acc, answer) => {
    const fullName = `${answer.student.first_names} ${answer.student.last_name}`
    if (!acc.includes(fullName)) {
      acc.push(fullName)
    }
    return acc
  }, [])

  const studentName = `${student.first_names} ${student.last_name}`

  return (
    <div className="padding-left-18">
      <h3>{questionHeader}</h3>
      <div className="padding-left-18">
        <Table size="small" className="radio-button-table">
          <TableHead>
            <TableRow hover className="radio-inforow">
              <TableCell />
              {allPeers.map((peer, index) => (
                <TableCell
                  key={`radio-infoheader-${index}`}
                  className="radio-infoheader text-overflow-ellipsis"
                >
                  Reviewer
                </TableCell>
              ))}
              <TableCell />
            </TableRow>
            <TableRow hover className="radio-row">
              <TableCell />
              {allPeers.map((peer) => (
                <TableCell key={peer} className="radio-header text-overflow-ellipsis">
                  {peer}
                </TableCell>
              ))}
              <TableCell className="radio-header text-overflow-ellipsis">
                Average <p>(without self-review)</p>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow hover className="peer-header">
              <TableCell>
                <p>{studentName}</p>
              </TableCell>
              {allPeers.map((peer, peerIndex) => (
                <TableCell key={peerIndex} className="radio-button">
                  {calculatePeerRating(studentName, peer, answers)}
                </TableCell>
              ))}
              <TableCell className="radio-button">
                {calculateAverageRating(studentName, answers)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

const calculatePeerRating = (member, peer, answers) => {
  const submission = answers.find(
    (answer) => `${answer.student.first_names} ${answer.student.last_name}` === peer,
  )
  return submission ? submission.peers[member] : '-'
}

const calculateAverageRating = (member, answers) => {
  const ratings = answers.reduce((acc, answer) => {
    const responderFullName = `${answer.student.first_names} ${answer.student.last_name}`

    if (responderFullName !== member && answer.peers[member] !== undefined) {
      acc.push(answer.peers[member])
    }
    return acc
  }, [])

  const sum = ratings.reduce((acc, rating) => acc + rating, 0)
  return ratings.length > 0 ? (sum / ratings.length).toFixed(2) : 'N/A'
}

const RadioOneLinerSimple = ({ answer, question }) => {
  const options = question.options
  return (
    <div>
      <Table size="small" className="radio-button-table">
        <TableHead>
          <TableRow>
            <TableCell></TableCell>
            {options.map((option) => (
              <TableCell key={option}>{option}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>{answer.student.last_name}</TableCell>
            {options.map((_option, index) => {
              return (
                <TableCell key={`${answer.student.last_name}-${index}`}>
                  {answerTo(answer, question)?.answer === index ? 'x' : ''}
                </TableCell>
              )
            })}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

const RadioRowTitle = ({ title, options, question }) => {
  return (
    <>
      <TableRow>
        <TableCell align={'left'} key={title}>
          {title}
        </TableCell>
        {options.map((_option, idx) => {
          return (
            <TableCell align={'right'} key={idx}>
              {question.titleAnswers[title] === idx ? 'X' : ''}
            </TableCell>
          )
        })}
      </TableRow>
    </>
  )
}

const RadioRowTitles = ({ answer, question }) => {
  const options = question.options
  return (
    <div>
      <Typography variant="h3">{question.header}</Typography>
      <Table size="small" className="radio-button-table">
        <TableHead>
          <TableRow>
            <TableCell></TableCell>
            {options.map((option) => (
              <TableCell key={option}>{option}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {question.titles.map((title) => {
            return (
              <RadioRowTitle
                key={title}
                answer={answer}
                title={title}
                options={options}
                question={question}
              />
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

const StudentViewGroupAnswers = ({ answers, isAdmin }) => {
  console.log('adadaaaaaa', isAdmin)
  return (
    <div className="padding-left-18 flex-column-72">
      {answers.map((studentAnswer, answerIndex) => (
        <div key={answerIndex} className="flex-column-16 divider-48">
          <h3 className="student-view-student-name">
            Reviews for {studentAnswer.student.first_names} {studentAnswer.student.last_name}
          </h3>
          {studentAnswer.answer_sheet.map((question, questionIndex) => {
            if (question.type === 'radio') {
              return (
                <RadioAnswer
                  key={questionIndex}
                  answers={answers.map((roundAnswer) => ({
                    student: roundAnswer.student,
                    peers: answerTo(roundAnswer, question)?.peers ?? {},
                  }))}
                  questionHeader={question.questionHeader}
                  student={studentAnswer.student}
                />
              )
            } else if (question.type === 'radioOneliner') {
              console.log('hhiii', isAdmin)
              if (question.hideForInstructor && !isAdmin) return null

              return (
                <RadioOneLinerSimple
                  key={questionIndex}
                  answer={studentAnswer}
                  question={question}
                />
              )
            } else if (question.type === 'radioRowTitles') {
              if (question.hideForInstructor && !isAdmin) return null
              return (
                <RadioRowTitles key={questionIndex} answer={studentAnswer} question={question} />
              )
            } else if (question.type === 'peerReview') {
              return (
                <PeerReviewAnswer
                  key={questionIndex}
                  answers={answers.map((roundAnswer) => ({
                    student: roundAnswer.student,
                    peers: answerTo(roundAnswer, question)?.peers ?? {},
                  }))}
                  questionHeader={question.questionHeader}
                  student={studentAnswer.student}
                />
              )
            } else {
              if (question.hideForInstructor && !isAdmin) return null
              return question.questionHeader ? (
                <Typography key={questionIndex}>
                  <Box component="span" sx={{ fontWeight: '800', paddingRight: 2 }}>
                    {question.questionHeader}
                    {question?.questionHeader.includes('?') ? '' : ':'}
                  </Box>{' '}
                  <Box component="span" sx={{ color: 'blue' }}>
                    {question.answer}
                  </Box>
                </Typography>
              ) : null
            }
          })}
        </div>
      ))}
    </div>
  )
}

export default StudentViewGroupAnswers
