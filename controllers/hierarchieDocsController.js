const db = require("../config/db");

// === Créer un dossier ===
const createDoc = async (req, res) => {
  const { nom, id_parent, marche_id } = req.body;

  if (!nom || !marche_id) {
    return res.status(400).json({ message: "Champs requis : nom, marche_id" });
  }

  try {
    const userId = req.user?.id; //  récupéré depuis le middleware auth

    const result = await db.query(
      "INSERT INTO hierarchie_docs (nom, id_parent, marche_id, user_id) VALUES ($1, $2, $3, $4) RETURNING *",
      [nom, id_parent || null, marche_id, userId]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Erreur createDoc:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};


// === Récupérer les enfants d’un dossier ===
const getChildren = async (req, res) => {
  const { id_parent } = req.params;
  try {
    const result = await db.query(
      "SELECT * FROM hierarchie_docs WHERE id_parent = $1",
      [id_parent]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Erreur getChildren:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// === Récupérer les dossiers racines d’un marché ===
const getRootDocsByMarche = async (req, res) => {
  const { marche_id } = req.params;
  try {
    const result = await db.query(
      "SELECT * FROM hierarchie_docs WHERE marche_id = $1 AND id_parent IS NULL",
      [marche_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Erreur getRootDocsByMarche:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// === Récupérer l’arborescence complète d’un marché ===
const getTreeByMarche = async (req, res) => {
  const { marche_id } = req.params;
  try {
    const result = await db.query(
      "SELECT * FROM hierarchie_docs WHERE marche_id = $1",
      [marche_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Erreur getTreeByMarche:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// === Endpoint pour récupérer l’arborescence avec les pièces ===
const getDocsTree = async (req, res) => {
  const { marche_id } = req.params;

  try {
    //  Récupérer tous les dossiers du marché
    const docsResult = await db.query(
      "SELECT * FROM hierarchie_docs WHERE marche_id = $1",
      [marche_id]
    );
    const docs = docsResult.rows;

    //  Récupérer toutes les pièces liées à ces dossiers
    const piecesResult = await db.query(
      "SELECT * FROM pieces WHERE hierarchie_id = ANY($1::int[])",
      [docs.map(d => d.id)]
    );
    const pieces = piecesResult.rows;

    //  Ajouter les pièces dans chaque dossier
    const docsWithPieces = docs.map(d => ({
      ...d,
      pieces: pieces.filter(p => p.hierarchie_id === d.id)
    }));

    res.json(docsWithPieces);
  } catch (err) {
    console.error("Erreur getDocsTree:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// === Modifier un dossier ===
const updateDoc = async (req, res) => {
  const { id } = req.params;
  const { nom } = req.body;

  if (!nom) return res.status(400).json({ message: "Nom requis" });

  try {
    const result = await db.query(
      "UPDATE hierarchie_docs SET nom = $1 WHERE id = $2 RETURNING *",
      [nom, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Erreur updateDoc:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// === Supprimer un dossier ===
const deleteDoc = async (req, res) => {
  const { id } = req.params;
  try {
    await db.query("DELETE FROM hierarchie_docs WHERE id = $1", [id]);
    res.json({ message: "Dossier supprimé" });
  } catch (err) {
    console.error("Erreur deleteDoc:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};
// === Compter tous les dossiers ===
const countDocs = async (req, res) => {
  try {
    const result = await db.query("SELECT COUNT(*) FROM hierarchie_docs WHERE id_parent IS NULL");
    res.json({ total: parseInt(result.rows[0].count, 10) });
  } catch (err) {
    console.error("Erreur countDocs:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};


module.exports = {
  createDoc,
  getChildren,
  getTreeByMarche,
  getRootDocsByMarche,
  updateDoc,
  deleteDoc,
  getDocsTree,
  countDocs, 
};
