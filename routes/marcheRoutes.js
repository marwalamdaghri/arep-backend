const express = require("express");
const router = express.Router();
const {
  addMarche,
  getMarches,
  getStats,
  getMarcheById,
  deleteMarche,
  updateMarche
} = require("../controllers/marcheController");

const authMiddleware = require("../middlewares/auth");

router.post("/add", authMiddleware, addMarche); 
router.get("/", getMarches);
router.get("/stats/global", getStats);
router.get("/:id", getMarcheById);
router.put("/:id", authMiddleware, updateMarche);
router.delete("/:id", authMiddleware, deleteMarche);

module.exports = router;
