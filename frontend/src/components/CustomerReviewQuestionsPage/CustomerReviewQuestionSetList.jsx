import EditableCustomerReviewQuestionSet from './EditableCustomerReviewQuestionSet'

const compareQuestionSetCreatedAtDesc = (a, b) => b.createdAt.localeCompare(a.createdAt)

const RegistrationQuestionSetList = ({ questionSets, onQuestionSetUpdate }) => {
  const byCreatedAtDesc = [...questionSets].sort(compareQuestionSetCreatedAtDesc)

  return (
    <ul arial-label="customer-review-question-set-list">
      {byCreatedAtDesc.map((set) => (
        <EditableCustomerReviewQuestionSet
          key={set.id}
          questionSet={set}
          onEditSave={onQuestionSetUpdate}
        />
      ))}
    </ul>
  )
}

export default RegistrationQuestionSetList
