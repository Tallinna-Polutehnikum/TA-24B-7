const express = require("express");
const app = express();
const PORT = 3000;


const mysql = require("mysql2/promise");

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "mysql",
  database: "film_database"
});

app.use(express.static(__dirname));
app.use("/api", require("./routes")(db));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});