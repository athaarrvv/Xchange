function adminMiddleware(req, res, next) {
  // authMiddleware must run first — it sets req.userId
  if (!req.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  // We store email in JWT payload as well — let's check it
  if (!req.userEmail || req.userEmail !== adminEmail) {
    return res.status(403).json({ error: 'Admin access only' });
  }

  next();
}

module.exports = adminMiddleware;
