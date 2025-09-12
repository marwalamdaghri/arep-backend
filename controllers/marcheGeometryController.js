const pool = require("../config/db"); 

// Ajouter une géométrie
exports.addGeometry = async (req, res) => {
  try {
    const { marche_id, geometry } = req.body;
    const result = await pool.query(
      "INSERT INTO marche_geometries (marche_id, geometry) VALUES ($1, $2) RETURNING *",
      [marche_id, geometry]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer les géométries d’un marché
exports.getGeometriesByMarche = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "SELECT * FROM marche_geometries WHERE marche_id = $1",
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};
