const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const { pool } = require("../config/db");
require("dotenv").config();

const {
  JWT_SECRET,
  JWT_RESET_SECRET,
  JWT_VERIFY_SECRET,
  CLIENT_URL,
  EMAIL_HOST,
  EMAIL_PORT,
  EMAIL_SECURE,
  EMAIL_USER,
  EMAIL_PASS,
  EMAIL_FROM,
} = process.env;

// === Transport email ===
const transporter = nodemailer.createTransport({
  host: EMAIL_HOST,
  port: Number(EMAIL_PORT) || 587,
  secure: String(EMAIL_SECURE) === "true", // true => 465, false => 587
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

async function sendEmail(to, subject, html) {
  await transporter.sendMail({
    from: EMAIL_FROM || EMAIL_USER,
    to,
    subject,
    html,
  });
}

// === Helpers tokens ===
function signToken(payload, secret, expiresIn) {
  return jwt.sign(payload, secret, { expiresIn });
}

// ====================== REGISTER ======================
const register = async (req, res) => {
  const { name, last_name, email, password, role, phone } = req.body;

  if (!name || !last_name ||!email || !password) {
    return res.status(400).json({ message: "Tous les champs sont obligatoires" });
  }

  try {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: "Utilisateur déjà enregistré" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, last_name, email, password, role, phone, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, false)
       RETURNING id, email`,
      [name || null, last_name || null, email, hashedPassword, role || null, phone || null]
    );

    const user = result.rows[0];

    // Crée le token de vérification (24h)
    const verifyToken = signToken({ id: user.id }, JWT_VERIFY_SECRET, "24h");
    const verifyLink = `${CLIENT_URL}/verify-email/${verifyToken}`;

    // Envoie l'email de vérification
    await sendEmail(
      user.email,
      "Vérification de votre email",
      `
        <p>Bonjour,</p>
        <p>Merci de votre inscription. Cliquez sur le lien ci-dessous pour vérifier votre email :</p>
        <p><a href="${verifyLink}" target="_blank" rel="noopener">Vérifier mon email</a></p>
        <p>Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.</p>
      `
    );

    res
      .status(201)
      .json({ message: "Inscription réussie. Vérifiez votre email pour activer votre compte." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// ====================== VERIFY EMAIL ======================
const verifyEmail = async (req, res) => {
  const { token } = req.params;

  try {
    const payload = jwt.verify(token, JWT_VERIFY_SECRET);
    const userId = payload.id;

    const { rows } = await pool.query("SELECT is_verified FROM users WHERE id = $1", [userId]);
    if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable" });

    if (rows[0].is_verified) {
      return res.status(200).json({ message: "Email déjà vérifié" });
    }

    await pool.query("UPDATE users SET is_verified = true, verified_at = NOW() WHERE id = $1", [
      userId,
    ]);

    res.status(200).json({ message: "Email vérifié avec succès" });
  } catch (err) {
    return res.status(400).json({ message: "Lien invalide ou expiré", error: err.message });
  }
};

// ====================== LOGIN ======================
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email et mot de passe requis" });
  }

  try {
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];
    if (!user) return res.status(401).json({ message: "Utilisateur non trouvé" });

    if (!user.is_verified) {
      return res.status(403).json({
        message:
          "Votre email n'est pas vérifié. Veuillez consulter votre boîte de réception pour valider votre compte.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Mot de passe incorrect" });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, is_admin: user.is_admin },
      JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 2 * 60 * 60 * 1000,
    });

    const { password: _, ...userData } = user;
    res.status(200).json({ message: "Connexion réussie", user: userData });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// ====================== LOGOUT ======================
const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  res.status(200).json({ message: "Déconnexion réussie" });
};

// ====================== CURRENT USER ======================
const currentUser = async (req, res) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({ message: "Non authentifié" });
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const userId = payload.id;

    const { rows } = await pool.query(
      "SELECT id, name, last_name, email, role, is_admin, is_verified FROM users WHERE id = $1",
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    res.status(200).json({
      id: rows[0].id,
      name: rows[0].name,
      lastName: rows[0].last_name,
      email: rows[0].email,
      role: rows[0].role,
      isAdmin: rows[0].is_admin,
      isVerified: rows[0].is_verified,
    });
  } catch (err) {
    res.status(401).json({
      message: "Token invalide ou expiré",
      error: err.message,
    });
  }
};

// ====================== FORGOT PASSWORD ======================
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email requis" });

  try {
    const result = await pool.query("SELECT id, email, is_verified FROM users WHERE email = $1", [
      email,
    ]);
    const user = result.rows[0];

    if (!user) return res.status(404).json({ message: "Utilisateur non trouvé" });

    if (!user.is_verified) {
      return res.status(403).json({
        message:
          "Votre email n'est pas vérifié. Veuillez d'abord vérifier votre compte avant de réinitialiser le mot de passe.",
      });
    }

    const resetToken = signToken({ id: user.id }, JWT_RESET_SECRET, "15m");
    const resetLink = `${CLIENT_URL}/reset-password/${resetToken}`;

    await sendEmail(
      user.email,
      "Réinitialisation de votre mot de passe",
      `
        <p>Bonjour,</p>
        <p>Vous avez demandé la réinitialisation de votre mot de passe. Cliquez sur le lien ci-dessous :</p>
        <p><a href="${resetLink}" target="_blank" rel="noopener">Réinitialiser mon mot de passe</a></p>
        <p>Ce lien est valable 15 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
      `
    );

    res.status(200).json({ message: "Un email de réinitialisation a été envoyé." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// ====================== RESET PASSWORD ======================
const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword)
    return res.status(400).json({ message: "Token et nouveau mot de passe requis" });

  try {
    const payload = jwt.verify(token, JWT_RESET_SECRET);
    const userId = payload.id;

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password = $1 WHERE id = $2", [hashed, userId]);

    res.status(200).json({ message: "Mot de passe mis à jour avec succès" });
  } catch (err) {
    res.status(400).json({ message: "Token invalide ou expiré", error: err.message });
  }
};

// (Optionnel) Renvoyer le mail de vérification
const resendVerification = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email requis" });

  try {
    const { rows } = await pool.query("SELECT id, is_verified FROM users WHERE email = $1", [email]);
    if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable" });
    if (rows[0].is_verified) return res.status(200).json({ message: "Email déjà vérifié" });

    const verifyToken = signToken({ id: rows[0].id }, JWT_VERIFY_SECRET, "24h");
    const verifyLink = `${process.env.SERVER_URL}/auth/verify-email/${verifyToken}`;


    await sendEmail(
      email,
      "Vérification de votre email",
      `<p>Cliquez pour vérifier votre email : <a href="${verifyLink}">${verifyLink}</a></p>`
    );

    res.status(200).json({ message: "Email de vérification renvoyé." });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

module.exports = {
  register,
  verifyEmail,
  login,
  logout,
  currentUser,
  forgotPassword,
  resetPassword,
  resendVerification,
};
