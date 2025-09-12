const express = require("express");
const router = express.Router();
const { addMarche, getMarches } = require("../controllers/marcheController");


router.post("/add", addMarche);
router.get('/:id', getMarcheById);  
router.post('/', addMarche);
router.get('/stats', getStats);
module.exports = router;
