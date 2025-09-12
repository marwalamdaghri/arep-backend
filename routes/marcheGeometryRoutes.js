const express = require("express");
const router = express.Router();
const { addGeometry, getGeometriesByMarche } = require("../controllers/marcheGeometryController");
const authMiddleware = require("../middlewares/auth");

router.post("/add", authMiddleware, addGeometry);
router.get("/:id", getGeometriesByMarche);

module.exports = router;
