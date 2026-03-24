const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('./jwtSecret');

function signToken(user) {
  const secret = getJwtSecret();
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    secret,
    { expiresIn: '7d' }
  );
}

module.exports = { signToken };
