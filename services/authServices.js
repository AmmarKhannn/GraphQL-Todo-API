import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { getAuthUser } from '../databases/authdb.js'

const refreshTokens = new Map()
const sevenDays = 7 * 24 * 60 * 60

const getCookie = (req) => {
    const cookie = (req.headers.cookie || '').split(';').map(value => value.trim())
    return cookie.find(value => value.startsWith('refreshToken='))?.slice(13)
}

const setCookie = (res, token, age) => {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    res.setHeader('Set-Cookie', `refreshToken=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure}`)
    res.setHeader('Cache-Control', 'no-store')
}

const issueTokens = (username, res) => {
    for (const [id, expires] of refreshTokens) {
        if (expires <= Date.now()) refreshTokens.delete(id)
    }
    const id = randomUUID()
    const token = jwt.sign({ username, type: 'refresh' }, process.env.JWT_REFRESH_SECRET,
        { expiresIn: '7d', jwtid: id, algorithm: 'HS256' })
    refreshTokens.set(id, Date.now() + sevenDays * 1000)
    setCookie(res, token, sevenDays)
    const access = jwt.sign({ username, type: 'access' }, process.env.JWT_ACCESS_SECRET,
        { expiresIn: '15m', algorithm: 'HS256' })
    return { username, access_token: access, token_type: 'Bearer', expires_in: '15m' }
}

const readRefresh = (req) => {
    try {
        const token = jwt.verify(getCookie(req), process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] })
        return token.type === 'refresh' ? token : null
    } catch (error) {
        return null
    }
}

export const login = async (username, password, req, res) => {
    const user = await getAuthUser(username)
    if (!user || user.password !== password) throw new Error('Invalid credentials')
    const old = readRefresh(req)
    if (old) refreshTokens.delete(old.jti)
    return issueTokens(username, res)
}

export const refresh = async (req, res) => {
    const token = readRefresh(req)
    if (!token || !refreshTokens.delete(token.jti)) throw new Error('Invalid refresh token')
    const user = await getAuthUser(token.username)
    if (!user) throw new Error('Invalid refresh token')
    return issueTokens(token.username, res)
}

export const logout = (req, res) => {
    const token = readRefresh(req)
    if (token) refreshTokens.delete(token.jti)
    setCookie(res, '', 0)
    return true
}
