//define as rotas para os pedidos e as funções que serão chamadas para cada rota, importando o controller de pedidos

const express = require("express");
const router = express.Router();

const orderController = require("../controllers/orderController"); //importa o controller de pedidos para usar as funções definidas nele para cada rota

router.post("/", orderController.createOrder);

router.get("/list", orderController.listOrders);

router.get("/:numeroPedido", orderController.getOrder);

router.put("/:numeroPedido", orderController.updateOrder);

router.delete("/:numeroPedido", orderController.deleteOrder);

module.exports = router;