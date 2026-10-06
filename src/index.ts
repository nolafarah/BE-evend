import express from "express";
import bodyParser from "body-parser";
import router from "./routes/api";
import db from "./utils/database";
import docs from "./docs/route";
import cors from "cors";

async function init() {
  try {
    const result = await db();
    console.log("Database Status: ", result);

    const app = express();
    const PORT = 3000;

    app.get("/", (req, res) => {
      res.status(200).json({
        message: "Server is running",
        data: null,
      });
    });

    app.use(cors());

    //Middleware: untuk parsing request body menjadi json
    //Setiap ada request yang menggunakan data json, bisa diterima dan dibaca dari variabel req.body
    app.use(bodyParser.json());

    //Middleware: jika ada path url dengan pola /api, maka akan mengarah ke router
    app.use("/api", router);
    docs(app);

    app.listen(PORT, () => {
      console.log(`Server is running on https://localhost:${PORT}`);
    });
  } catch (error) {
    console.log(error);
  }
}

init();
