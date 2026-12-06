
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "Admin") {
    return res.status(403).json({ error: "Ehhez adminisztrátori jogosultság kell." });
  }
  next();
};

module.exports = requireAdmin;
