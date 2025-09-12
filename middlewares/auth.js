const jwt = require("jsonwebtoken");
require("dotenv").config();

const JWT_SECRET = process.env.JWT_SECRET;

const authMiddleware = (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({ message: "Accès refusé : utilisateur non connecté" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // contient { id, email, role, is_admin }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Token invalide ou expiré", error: err.message });
  }
};

module.exports = authMiddleware;
