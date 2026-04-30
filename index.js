require("dotenv").config();

const express = require("express");
const multer = require("multer");
const { Pool } = require("pg");

const app = express();
const upload = multer();

app.set("view engine", "ejs");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  max: 2
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server started (http://localhost:3000/)!");
});

// Home page: show products
app.get("/", (req, res) => {
  const sql = "SELECT * FROM PRODUCT ORDER BY PROD_ID";

  pool.query(sql, [], (err, result) => {
    let message = "";
    let model = [];

    if (err) {
      message = `Error - ${err.message}`;
    } else {
      message = "success";
      model = result.rows;
    }

    res.render("index", {
      message: message,
      model: model
    });
  });
});

// Input page: form
app.get("/input", (req, res) => {
  res.render("input");
});

// Input page: process uploaded file
app.post("/input", upload.single("filename"), (req, res) => {
  if (!req.file) {
    return res.send("Error: Import file not uploaded");
  }

  const buffer = req.file.buffer;
  const lines = buffer.toString().split(/\r?\n/).filter(line => line.trim() !== "");

  lines.forEach(line => {
    const product = line.split(",");

    const sql = `
      INSERT INTO PRODUCT(prod_id, prod_name, prod_desc, prod_price)
      VALUES ($1, $2, $3, $4)
    `;

    pool.query(sql, product, (err, result) => {
      if (err) {
        console.log(`Insert Error. Error message: ${err.message}`);
      } else {
        console.log("Inserted successfully");
      }
    });
  });

  res.send(`Processing Complete - Processed ${lines.length} records`);
});

// Output page: form
app.get("/output", (req, res) => {
  res.render("output", { message: "" });
});

// Output page: download CSV
app.post("/output", (req, res) => {
  const sql = "SELECT * FROM PRODUCT ORDER BY PROD_ID";

  pool.query(sql, [], (err, result) => {
    if (err) {
      const message = `Error - ${err.message}`;
      res.render("output", { message: message });
    } else {
      let output = "";

      result.rows.forEach(product => {
        output += `${product.prod_id},${product.prod_name},${product.prod_desc},${product.prod_price}\r\n`;
      });

      res.header("Content-Type", "text/csv");
      res.attachment("export.csv");
      return res.send(output);
    }
  });
});