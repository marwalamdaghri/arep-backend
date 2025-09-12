// piecesController.js
const { pool } = require("../config/db");
const path = require("path");
const fs = require("fs");

// Liste des pièces d’un dossier
const listByFolder = async (req, res) => {
  const { hierarchie_id } = req.params;
  try {
    const { rows } = await pool.query(
      `SELECT * FROM pieces WHERE hierarchie_id = $1 ORDER BY nom`,
      [hierarchie_id]
    );
    res.json(rows);
  } catch (err) {
    console.error("Erreur listByFolder:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Liste des pièces d’un marché
const listByMarche = async (req, res) => {
  const { marche_id } = req.params;
  try {
    const { rows } = await pool.query(
      `
      SELECT p.*
      FROM pieces p
      JOIN hierarchie_docs d ON d.id = p.hierarchie_id
      WHERE d.marche_id = $1
      ORDER BY p.created_at DESC
      `,
      [marche_id]
    );
    res.json(rows);
  } catch (err) {
    console.error("Erreur listByMarche:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Upload d’une pièce
const uploadPiece = async (req, res) => {
  try {
    const file = req.file;
    const {
      description = "",
      type_piece = "originale",
      hierarchie_id,
      nombre_pieces = 1, // <-- par défaut 1
    } = req.body;

    if (!file) return res.status(400).json({ message: "Fichier requis" });
    if (!hierarchie_id) return res.status(400).json({ message: "hierarchie_id requis" });

    const user_id = req.user?.id;
    if (!user_id) return res.status(401).json({ message: "Utilisateur non authentifié" });

    const fichier_path = `/uploads/${file.filename}`;

    const result = await pool.query(
      `INSERT INTO pieces (nom, description, fichier_path, type_piece, hierarchie_id, user_id, nombre_pieces)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [file.originalname, description, fichier_path, type_piece, hierarchie_id, user_id, nombre_pieces]
    );

    res.status(201).json({ message: "Pièce ajoutée", piece: result.rows[0] });
  } catch (err) {
    console.error("Erreur uploadPiece:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// Mise à jour d’une pièce (nom, description, type_piece, nombre_pieces)
const updatePiece = async (req, res) => {
  const { id } = req.params;
  const { nom, description, type_piece, nombre_pieces } = req.body;

  if (!nom && !description && !type_piece && nombre_pieces === undefined) {
    return res.status(400).json({ message: "Aucun champ à mettre à jour" });
  }

  try {
    const fields = [];
    const values = [];
    let idx = 1;

    if (nom) {
      fields.push(`nom = $${idx++}`);
      values.push(nom);
    }
    if (description) {
      fields.push(`description = $${idx++}`);
      values.push(description);
    }
    if (type_piece) {
      fields.push(`type_piece = $${idx++}`);
      values.push(type_piece);
    }
    if (nombre_pieces !== undefined) {
      fields.push(`nombre_pieces = $${idx++}`);
      values.push(nombre_pieces);
    }

    values.push(id);

    const { rows } = await pool.query(
      `UPDATE pieces SET ${fields.join(", ")}, updated_at = NOW() WHERE id = $${idx} RETURNING *`,
      values
    );

    if (!rows.length) return res.status(404).json({ message: "Pièce introuvable" });
    res.json({ message: "Pièce mise à jour", piece: rows[0] });
  } catch (err) {
    console.error("Erreur updatePiece:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Supprimer une pièce
const deletePiece = async (req, res) => {
  const { id } = req.params;

  try {
    const { rows } = await pool.query(
      `DELETE FROM pieces WHERE id = $1 RETURNING *`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: "Pièce introuvable" });

    const p = rows[0].fichier_path;
    if (p && fs.existsSync(path.join(__dirname, "..", p))) {
      try {
        fs.unlinkSync(path.join(__dirname, "..", p));
      } catch (e) {
        console.warn("Suppression fichier échouée:", e.message);
      }
    }

    res.json({ message: "Pièce supprimée", deleted: rows[0] });
  } catch (err) {
    console.error("Erreur deletePiece:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};
// === Compter toutes les pièces ===
const countPieces = async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT COUNT(*) FROM pieces");
    res.json({ total: parseInt(rows[0].count, 10) });
  } catch (err) {
    console.error("Erreur countPieces:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};



module.exports = {
  listByFolder,
  listByMarche,
  uploadPiece,
  updatePiece,
  deletePiece,
  countPieces,
};
