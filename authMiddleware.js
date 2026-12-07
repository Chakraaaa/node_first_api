const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
    const bearer = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') || '');
    if (!bearer) {
        return res.sendStatus(401);
    }

    try {
        const { userId, username } = jwt.verify(bearer[1], process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
        if (!Number.isInteger(userId) || userId < 1) {
            return res.sendStatus(401);
        }
        req.user = { id: userId, username };
    } catch {
        return res.sendStatus(401);
    }

    next();
}

module.exports = authMiddleware;
