import { pool } from './mariadb.js'
import { v4 as uuidv4 } from 'uuid'

const columns = 'id, title, description, state, dueDate, createdAt, updatedAt'

export const getAllTodos = async (state) => {
    let conn
    try {
        conn = await pool.getConnection()
        if (state) {
            return await conn.query(`SELECT ${columns} FROM todoitems WHERE state = ?`, [state])
        }
        return await conn.query(`SELECT ${columns} FROM todoitems`)
    } finally {
        if (conn) conn.release()
    }
}

export const getTodoById = async (id) => {
    let conn
    try {
        conn = await pool.getConnection()
        const rows = await conn.query(`SELECT ${columns} FROM todoitems WHERE id = ?`, [id])
        return rows[0] || null
    } finally {
        if (conn) conn.release()
    }
}

export const addTodo = async (input) => {
    let conn
    const id = uuidv4()
    try {
        conn = await pool.getConnection()
        await conn.query(
            'INSERT INTO todoitems (id, title, description, state, dueDate, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
            [id, input.title, input.description ?? null, input.state ?? 'todo', input.dueDate ?? null]
        )
        const rows = await conn.query(`SELECT ${columns} FROM todoitems WHERE id = ?`, [id])
        return rows[0]
    } finally {
        if (conn) conn.release()
    }
}

export const updateTodo = async (id, input) => {
    let conn
    try {
        conn = await pool.getConnection()
        const fields = ['title', 'description', 'state', 'dueDate'].filter(field => Object.hasOwn(input, field))
        const values = fields.map(field => input[field])
        await conn.query(
            `UPDATE todoitems SET ${fields.map(field => field + ' = ?').join(', ')}, updatedAt = NOW() WHERE id = ?`,
            [...values, id]
        )
        const rows = await conn.query(`SELECT ${columns} FROM todoitems WHERE id = ?`, [id])
        return rows[0] || null
    } finally {
        if (conn) conn.release()
    }
}

export const deleteTodo = async (id) => {
    let conn
    try {
        conn = await pool.getConnection()
        const result = await conn.query('DELETE FROM todoitems WHERE id = ?', [id])
        return result.affectedRows === 1
    } finally {
        if (conn) conn.release()
    }
}
