/**
 * Single source for JWT signing/verification (REST + Socket.IO).
 */
function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_secret_change_me';
}

module.exports = { getJwtSecret };
