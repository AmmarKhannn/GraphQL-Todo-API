const requests = new Map()
const WINDOW_MS = 1*60*1000
const MAX_REQUEST = 10

export const rateLimiter = (req) => {
    const ip = req.socket.remoteAddress
                        
    const now = Date.now()
    let userRequests = requests.get(ip)
    if (!userRequests || now > userRequests.resetTime) {
        userRequests = {
            count: 0,
            resetTime: now + WINDOW_MS
        }
    }
    userRequests.count++

    requests.set(ip, userRequests)

    const remaining = Math.max(0, MAX_REQUEST - userRequests.count)

    return {
        limit: MAX_REQUEST,
        remaining,
        reset:  Math.max(0, Math.ceil((userRequests.resetTime - Date.now()) / 1000)),
        exceeded: userRequests.count > MAX_REQUEST
    }

}