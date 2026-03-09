//configura o servidor Express, define as rotas para os pedidos e inicia o servidor na porta 3000

const express = require("express");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

app.use(express.json());

app.use("/order", orderRoutes);

app.get("/", (req,res)=>{
  res.json({
    message:"API de pedidos funcionando"
  });
});

app.listen(3000, ()=>{
  console.log("Server running on port 3000");
});