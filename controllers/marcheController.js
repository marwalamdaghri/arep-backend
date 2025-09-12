const { pool } = require("../config/db");

// Ajouter un marché
const addMarche = async (req, res) => {
  const {
    num_marche,
    objet,
    annee,
    num_boite,
    organisme,
    type_communaute_publique,
    geom,
    longitude,
    latitude
  } = req.body;

  const userId = req.user?.id; // récupéré via le middleware d'auth

  if (!num_marche || !objet || !annee) {
    return res.status(400).json({ message: "Champs requis : num_marche, objet, annee" });
  }

  try {
    let query, values;

    if (geom) {
      // geom fourni en WKT
      query = `
        INSERT INTO marches (
          num_marche, objet, annee, num_boite, organisme, type_communaute_publique, geom, user_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_GeomFromText($7), 4326), $8)
        RETURNING 
          id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
          ST_Y(geom) AS latitude, ST_X(geom) AS longitude, user_id
      `;
      values = [num_marche, objet, annee, num_boite, organisme, type_communaute_publique, geom, userId];
    } else if (longitude !== undefined && latitude !== undefined) {
      // longitude/latitude fournis
      query = `
        INSERT INTO marches (
          num_marche, objet, annee, num_boite, organisme, type_communaute_publique, geom, user_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_MakePoint($7, $8), 4326), $9)
        RETURNING 
          id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
          ST_Y(geom) AS latitude, ST_X(geom) AS longitude, user_id
      `;
      values = [num_marche, objet, annee, num_boite, organisme, type_communaute_publique, longitude, latitude, userId];
    } else {
      // pas de coordonnées
      query = `
        INSERT INTO marches (
          num_marche, objet, annee, num_boite, organisme, type_communaute_publique, user_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING 
          id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
          NULL AS latitude, NULL AS longitude, user_id
      `;
      values = [num_marche, objet, annee, num_boite, organisme, type_communaute_publique, userId];
    }

    const result = await pool.query(query, values);
    res.status(201).json({ message: "Marché ajouté avec succès", marche: result.rows[0] });
  } catch (err) {
    console.error("Erreur ajout marché:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

//  Modifier un marché
const updateMarche = async (req, res) => {
  const { id } = req.params;
  const {
    num_marche,
    objet,
    annee,
    num_boite,
    organisme,
    type_communaute_publique,
    geom,
    longitude,
    latitude
  } = req.body;

  try {
    let query, values;

    if (geom) {
      query = `
        UPDATE marches
        SET num_marche=$1, objet=$2, annee=$3, num_boite=$4, organisme=$5, 
            type_communaute_publique=$6, geom=ST_SetSRID(ST_GeomFromText($7), 4326)
        WHERE id=$8
        RETURNING id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
                  ST_Y(geom) AS latitude, ST_X(geom) AS longitude, user_id
      `;
      values = [num_marche, objet, annee, num_boite, organisme, type_communaute_publique, geom, id];
    } else if (longitude !== undefined && latitude !== undefined) {
      query = `
        UPDATE marches
        SET num_marche=$1, objet=$2, annee=$3, num_boite=$4, organisme=$5, 
            type_communaute_publique=$6, geom=ST_SetSRID(ST_MakePoint($7, $8), 4326)
        WHERE id=$9
        RETURNING id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
                  ST_Y(geom) AS latitude, ST_X(geom) AS longitude, user_id
      `;
      values = [num_marche, objet, annee, num_boite, organisme, type_communaute_publique, longitude, latitude, id];
    } else {
      query = `
        UPDATE marches
        SET num_marche=$1, objet=$2, annee=$3, num_boite=$4, organisme=$5, type_communaute_publique=$6, geom=NULL
        WHERE id=$7
        RETURNING id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
                  NULL AS latitude, NULL AS longitude, user_id
      `;
      values = [num_marche, objet, annee, num_boite, organisme, type_communaute_publique, id];
    }

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Marché non trouvé" });
    }

    res.json({ message: "Marché mis à jour avec succès", marche: result.rows[0] });
  } catch (err) {
    console.error("Erreur update marché:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

const deleteMarche = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "UPDATE marches SET deleted = true WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Marché non trouvé" });
    }

    res.json({ message: "Marché marqué comme supprimé", marche: result.rows[0] });
  } catch (err) {
    console.error("Erreur suppression marché:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};
const getMarches = async (req, res) => {
  try {
    const { search, num_marche, objet, organisme, annee, num_boite, type, page, limit } = req.query;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 25;
    const offset = (pageNum - 1) * limitNum;

    let query = `
      SELECT 
        id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
        created_at, ST_Y(geom) AS latitude, ST_X(geom) AS longitude, user_id
      FROM marches
      WHERE deleted = false
    `;
    const values = [];
    let index = 1;

    // Recherche globale
    if (search) {
      query += ` AND (
        num_marche ILIKE $${index} OR
        objet ILIKE $${index} OR
        organisme ILIKE $${index} OR
        CAST(annee AS TEXT) ILIKE $${index} OR
        num_boite ILIKE $${index}
      )`;
      values.push(`%${search}%`);
      index++;
    }

    // Filtres spécifiques
    if (num_marche) { query += ` AND num_marche ILIKE $${index}`; values.push(`%${num_marche}%`); index++; }
    if (objet) { query += ` AND objet ILIKE $${index}`; values.push(`%${objet}%`); index++; }
    if (organisme) { query += ` AND organisme ILIKE $${index}`; values.push(`%${organisme}%`); index++; }
    if (annee) { query += ` AND annee = $${index}`; values.push(annee); index++; }
    if (num_boite) { query += ` AND num_boite ILIKE $${index}`; values.push(`%${num_boite}%`); index++; }
    if (type) { query += ` AND type_communaute_publique = $${index}`; values.push(type); index++; }

    query += " ORDER BY created_at DESC";
    query += ` LIMIT $${index} OFFSET $${index + 1}`;
    values.push(limitNum, offset);

    const result = await pool.query(query, values);

    // Récupérer le nombre total
    let countQuery = `SELECT COUNT(*) FROM marches WHERE deleted = false`;
    const countValues = [];
    let countIndex = 1;

    if (search) {
      countQuery += ` AND (
        num_marche ILIKE $${countIndex} OR
        objet ILIKE $${countIndex} OR
        organisme ILIKE $${countIndex} OR
        CAST(annee AS TEXT) ILIKE $${countIndex} OR
        num_boite ILIKE $${countIndex}
      )`;
      countValues.push(`%${search}%`);
      countIndex++;
    }

    if (num_marche) { countQuery += ` AND num_marche ILIKE $${countIndex}`; countValues.push(`%${num_marche}%`); countIndex++; }
    if (objet) { countQuery += ` AND objet ILIKE $${countIndex}`; countValues.push(`%${objet}%`); countIndex++; }
    if (organisme) { countQuery += ` AND organisme ILIKE $${countIndex}`; countValues.push(`%${organisme}%`); countIndex++; }
    if (annee) { countQuery += ` AND annee = $${countIndex}`; countValues.push(annee); countIndex++; }
    if (num_boite) { countQuery += ` AND num_boite ILIKE $${countIndex}`; countValues.push(`%${num_boite}%`); countIndex++; }
    if (type) { countQuery += ` AND type_communaute_publique = $${countIndex}`; countValues.push(type); countIndex++; }

    const totalResult = await pool.query(countQuery, countValues);
    const totalItems = parseInt(totalResult.rows[0].count, 10);
    const totalPages = Math.ceil(totalItems / limitNum);

    //  Réponse conforme à MarchesPage
    res.json({
      data: result.rows,
      page: pageNum,
      limit: limitNum,
      totalPages,
      totalItems,
    });
  } catch (err) {
    console.error("Erreur récupération marchés:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};


// Statistiques
const getStats = async (req, res) => {
  try {
    const statsByYear = await pool.query(`
      SELECT annee, COUNT(*) AS total
      FROM marches
      GROUP BY annee
      ORDER BY annee DESC
    `);

    const statsByOrganisme = await pool.query(`
      SELECT organisme, COUNT(*) AS total
      FROM marches
      GROUP BY organisme
      ORDER BY total DESC
    `);

    res.json({ byYear: statsByYear.rows, byOrganisme: statsByOrganisme.rows });
  } catch (err) {
    console.error("Erreur stats marchés:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// 🔎 Récupérer un marché par ID
const getMarcheById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        id, num_marche, objet, annee, num_boite, organisme, type_communaute_publique,
        created_at, ST_Y(geom) AS latitude, ST_X(geom) AS longitude, user_id
      FROM marches
      WHERE id = $1
      LIMIT 1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Marché non trouvé" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Erreur récupération marché:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

module.exports = { addMarche, getMarches, getStats,updateMarche,deleteMarche, getMarcheById };
