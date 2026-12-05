// Check the fields before sending them to MariaDB.
export const validateTodo = (input, creating) => {
    if (creating && !Object.hasOwn(input, 'title')) throw new Error('Title is required')
    if (!Object.keys(input).length) throw new Error('Send at least one field')
    if (Object.hasOwn(input, 'title') && (typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 255)) {
        throw new Error('Title must contain 1 to 255 characters')
    }
    if (Object.hasOwn(input, 'state') && !['todo', 'doing', 'done'].includes(input.state)) throw new Error('Invalid state')
    if (input.dueDate != null) {
        const date = new Date(input.dueDate + 'T00:00:00Z')
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input.dueDate || input.dueDate < '1000-01-01') {
            throw new Error('Use a valid date in YYYY-MM-DD format')
        }
    }
    if (input.title) input.title = input.title.trim()
    return input
}

export const toCsv = (todos) => {
    const fields = ['id', 'title', 'description', 'state', 'dueDate', 'createdAt', 'updatedAt']
    const rows = todos.map(todo => fields.map(field => '"' + String(todo[field] ?? '').replace(/"/g, '""') + '"').join(','))
    return [fields.join(','), ...rows].join('\n')
}
