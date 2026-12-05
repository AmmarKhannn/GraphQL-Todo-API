import jwt from 'jsonwebtoken'
import { getAuthUser } from '../databases/authdb.js'

export const verifyToken = async (authHeader) => {
    if(!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
        return null
    }

    const token = authHeader.substring(7) // remove 'Bearer ' prefix

    try {
        const decodedToken = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] })
        if (decodedToken.type !== 'access') return null

        const user = await getAuthUser(decodedToken.username)
        if(!user) {
            return null
        }

        return user

    } catch (err) {
        return null
    }
}