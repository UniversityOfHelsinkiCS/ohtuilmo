import PropTypes from 'prop-types'
import { Table, TableHead, TableRow, TableCell, TableBody } from '@mui/material'

import { peerReviewQuestionShape } from './common/sharedPropTypes'

const PeerReviewQuestionsTableRow = ({
  type,
  header,
  description,
  titles,
  options,
  optional,
  hideForInstructor,
}) => (
  <TableRow aria-label="peer-review-questions-table-row">
    <TableCell sx={{ maxWidth: 150 }}>{header}</TableCell>
    <TableCell sx={{ maxWidth: 300 }}>{description}</TableCell>
    <TableCell sx={{ maxWidth: 100 }}>{type}</TableCell>
    <TableCell sx={{ maxWidth: 150 }}>{options ? JSON.stringify(options) : ''}</TableCell>
    <TableCell sx={{ maxWidth: 250 }}>{titles ? JSON.stringify(titles) : ''}</TableCell>
    <TableCell sx={{ maxWidth: 10 }}>{optional ? 'x' : ''}</TableCell>
    <TableCell sx={{ maxWidth: 10 }}>{hideForInstructor ? 'x' : ''}</TableCell>
  </TableRow>
)

const PeerReviewQuestionsTable = ({ questions }) => (
  <Table aria-label="peer-review-questions-table">
    <TableHead>
      <TableRow>
        <TableCell sx={{ maxWidth: 150 }}>Header</TableCell>
        <TableCell sx={{ maxWidth: 300 }}>Description</TableCell>
        <TableCell sx={{ maxWidth: 100 }}>Type</TableCell>
        <TableCell sx={{ maxWidth: 150 }}>Options</TableCell>
        <TableCell sx={{ maxWidth: 250 }}>Row titles</TableCell>
        <TableCell sx={{ maxWidth: 10 }}>Optional</TableCell>
        <TableCell sx={{ maxWidth: 10 }}>Hidden for Instuctor</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {questions.map(
        ({ type, header, description, options, optional, hideForInstructor, titles }) => (
          <PeerReviewQuestionsTableRow
            key={header}
            type={type}
            header={header}
            description={description}
            options={options}
            optional={optional}
            titles={titles}
            hideForInstructor={hideForInstructor}
          />
        ),
      )}
    </TableBody>
  </Table>
)

PeerReviewQuestionsTable.propTypes = {
  questions: PropTypes.arrayOf(peerReviewQuestionShape),
}

export default PeerReviewQuestionsTable
