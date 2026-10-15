const express = require("express");

module.exports = (db) => {
  const router = express.Router();

  router.get("/films", async (req, res) => {
    try {
      const [films] = await db.query("SELECT * FROM films ORDER BY title");
      res.json(films);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Database error" });
    }
  });

  return router;
};