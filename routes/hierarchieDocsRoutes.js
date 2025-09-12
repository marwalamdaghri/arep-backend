const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth");
const {
  createDoc,
  getChildren,
  getTreeByMarche,
  getRootDocsByMarche,
  updateDoc,
  getDocsTree,
  deleteDoc,
  countDocs, // 🔹 ajouté
} = require("../controllers/hierarchieDocsController");

// ➤ Ajouter un dossier
router.post("/", authMiddleware, createDoc);

// ➤ Récupérer les enfants d’un dossier
router.get("/children/:id_parent", authMiddleware, getChildren);

// ➤ Récupérer l’arborescence complète d’un marché
router.get("/tree/:marche_id", authMiddleware, getTreeByMarche);

// ➤ Récupérer les dossiers racines d’un marché
router.get("/root/:marche_id", authMiddleware, getRootDocsByMarche);

// ➤ Modifier un dossier
router.put("/:id", authMiddleware, updateDoc);

// ➤ Supprimer un dossier
router.delete("/:id", authMiddleware, deleteDoc);

// ➤ Endpoint pour récupérer l’arborescence avec les pièces
router.get("/tree-with-pieces/:marche_id", authMiddleware, getDocsTree);

// ➤ Compter tous les dossiers
router.get("/count", authMiddleware, countDocs);

module.exports = router;
