import test from 'node:test'
import assert from 'node:assert/strict'
import { validateTodo, toCsv } from '../services/todoService.js'

test('Checks todo input', () => {
    assert.equal(validateTodo({ title: ' Homework ' }, true).title, 'Homework')
    assert.throws(() => validateTodo({ title: '' }, true))
    assert.throws(() => validateTodo({}, false))
    assert.throws(() => validateTodo({ dueDate: '2026-02-30' }, false))
})

test('Creates CSV', () => {
    assert.ok(toCsv([{ title: 'Homework, "math"' }]).includes('"Homework, ""math"""'))
})
