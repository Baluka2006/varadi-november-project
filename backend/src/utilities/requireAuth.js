const jwt = require("jsonwebtoken");

const requireAuth = (req, res, next) => {
  const [type, token] = (req.headers.authorization || "").split(" ");

  if (type !== "Bearer" || !token) {
    return res.status(401).json({ error: "Be kell jelentkezned." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    req.user = { id: payload.userId, role: payload.role };
    next();
  } catch {
    return res.status(401).json({ error: "Érvénytelen vagy lejárt token." });
  }
};

module.exports = requireAuth;