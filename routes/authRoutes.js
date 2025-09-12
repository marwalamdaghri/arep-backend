const express = require("express");
const router = express.Router();
const {
  register,
  verifyEmail,
  login,
  logout,
  currentUser,
  forgotPassword,
  resetPassword,
  resendVerification,
} = require("../controllers/authController");

router.post("/register", register);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", resendVerification);

router.post("/login", login);
router.post("/logout", logout);
router.get("/currentUser", currentUser);

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;
