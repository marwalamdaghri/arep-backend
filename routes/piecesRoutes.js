const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const {
  uploadPiece,
  listByFolder,
  listByMarche,
  updatePiece,
  deletePiece,
  countPieces, // 🔹 ajouté
} = require("../controllers/piecesController");
const auth = require("../middlewares/auth");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});
const upload = multer({ storage });

router.use(auth);

// ➤ Liste des pièces d’un dossier
router.get("/folder/:hierarchie_id", listByFolder);

// ➤ Liste des pièces d’un marché
router.get("/marche/:marche_id", listByMarche);

// ➤ Upload d’une pièce
router.post("/upload", upload.single("file"), uploadPiece);

// ➤ Mise à jour d’une pièce
router.put("/:id", updatePiece);

// ➤ Supprimer une pièce
router.delete("/:id", deletePiece);

// ➤ Compter toutes les pièces
router.get("/count", countPieces);

module.exports = router;
