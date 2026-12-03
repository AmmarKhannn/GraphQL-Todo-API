import test from 'node:test'
import assert from 'node:assert/strict'
import { resolvers } from '../resolvers.js'
const context = { user: 'student' }
test('Todo operations and CSV', () => {
    const todo = resolvers.Mutation.addTodo(null, { input: { title: 'Homework' } }, context)
    assert.equal(todo.state, 'todo')
    assert.equal(resolvers.Query.todo(null, { id: todo.id }, context).title, 'Homework')
    resolvers.Mutation.updateTodo(null, { id: todo.id, input: { state: 'done' } }, context)
    assert.equal(resolvers.Query.todos(null, { state: 'done' }, context).length, 1)
    assert.match(resolvers.Query.todosCsv(null, {}, context), /Homework/)
    assert.equal(resolvers.Mutation.deleteTodo(null, { id: todo.id }, context), true)
    assert.throws(() => resolvers.Query.todo(null, { id: todo.id }, context), /not found/)
})
test('Unauthenticated requests are rejected', () => {
    assert.throws(() => resolvers.Query.todos(null, {}, {}), /Not authenticated/)
})

test('Empty title and empty update are rejected', () => {
    assert.throws(() => resolvers.Mutation.addTodo(null, { input: { title: '' } }, context), /Title/)
    assert.throws(() => resolvers.Mutation.updateTodo(null, { id: 'missing', input: {} }, context), /at least one field/)
})
