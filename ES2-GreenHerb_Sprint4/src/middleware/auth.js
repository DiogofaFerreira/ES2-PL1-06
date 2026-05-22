const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

function authenticate(req, res, next) {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            code: 'MISSING_TOKEN'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            return res.status(403).json({
                code: 'TOKEN_EXPIRED'
            });
        }

        return res.status(401).json({
            code: 'INVALID_TOKEN'
        });
    }
}

function authorize(...roles) {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                code: 'NOT_AUTHENTICATED'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                code: 'FORBIDDEN'
            });
        }

        next();
    };
}

module.exports = {
    authenticate,
    authorize
};

