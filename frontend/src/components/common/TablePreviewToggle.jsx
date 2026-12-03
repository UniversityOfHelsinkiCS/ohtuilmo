import { useState } from 'react'
import PropTypes from 'prop-types'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { Container } from '@mui/material'

// shows a question set either as a table or as a preview of the form
const TablePreviewToggle = ({ table, preview }) => {
  const [view, setView] = useState('table')

  return (
    <Container maxWidth="xl">
      <div>
        <ToggleButtonGroup
          size="small"
          sx={{ marginBottom: 1 }}
          exclusive
          value={view}
          onChange={(_event, newView) => newView && setView(newView)}
        >
          <ToggleButton value="table">Table</ToggleButton>
          <ToggleButton value="preview">Preview</ToggleButton>
        </ToggleButtonGroup>
      </div>
      {view === 'preview' ? preview : table}
    </Container>
  )
}

TablePreviewToggle.propTypes = {
  table: PropTypes.node,
  preview: PropTypes.node,
}

export default TablePreviewToggle
