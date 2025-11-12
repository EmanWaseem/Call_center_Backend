// backend/middleware/managerAuth.js
module.exports = function(req, res, next) {
  // Manager aur admin dono access kar sakte hain
  if (req.user.role !== 'manager' && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Manager/Admin only.' });
  }
  next();
};