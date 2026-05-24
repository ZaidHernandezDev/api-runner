import express from "express";
import cors from "cors";
import runnerRoutes from "./routes/runner";
import requestsRoutes from "./routes/requests";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(runnerRoutes);
app.use(requestsRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
