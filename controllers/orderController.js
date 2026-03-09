const pool = require("../db"); //importa o pool de conexões do banco de dados para usar nas funções do controller de pedidos


// cria um novo pedido

exports.createOrder = async (req,res)=>{

  const { numeroPedido, valorTotal, dataCriacao, items } = req.body;

  if(!numeroPedido || !valorTotal || !dataCriacao || !items){ //verifica se os campos obrigatórios estão presentes, caso contrário retorna um erro
    return res.status(400).json({message:"Campos obrigatórios faltando"});
  }

  const client = await pool.connect();

  try{

    await client.query("BEGIN");

    const creationDate = new Date(dataCriacao).toISOString(); //converte a data de criação para o formato ISO, que é o formato aceito pelo PostgreSQL para datas

    await client.query( //insere o pedido na tabela Order, usando os dados do JSON recebido
      `INSERT INTO "Order"(orderId,value,creationDate)
       VALUES ($1,$2,$3)`,
      [numeroPedido,valorTotal,creationDate]
    );

    for(const item of items){ //para cada item do pedido, insere um registro na tabela Items, associando o item ao pedido usando o numeroPedido como chave estrangeira

      await client.query( 
        `INSERT INTO Items(orderId,productId,quantity,price)
         VALUES ($1,$2,$3,$4)`,
        [
          numeroPedido, //associa o item ao pedido usando o numeroPedido como chave estrangeira
          parseInt(item.idItem),
          item.quantidadeItem,
          item.valorItem
        ]
      );

    }

    await client.query("COMMIT"); //se tudo der certo, confirma a transação no banco

    res.status(201).json({ //retorna uma resposta de sucesso com os dados do pedido criado, formatando o JSON de acordo com o modelo definido na API
      orderId:numeroPedido,
      value:valorTotal,
      creationDate,
      items:items.map(i=>({
        productId:parseInt(i.idItem),
        quantity:i.quantidadeItem,
        price:i.valorItem
      }))
    });

  }catch(err){

    await client.query("ROLLBACK");

    res.status(500).json({
      error:err.message
    });

  }finally{

    client.release();

  }

};

//Listar pedidos
exports.listOrders = async (req,res)=>{ //consulta o banco para listar todos os pedidos, incluindo os itens associados a cada pedido, e retorna os dados formatados em JSON de acordo com o modelo definido na API

  try{

    const orders = await pool.query(`SELECT * FROM "Order"`);

    const result = [];

    for(const order of orders.rows){

      const items = await pool.query(
        `SELECT productId,quantity,price FROM Items WHERE orderId=$1`, 
        [order.orderid]
      );

      result.push({
        orderId:order.orderid,
        value:order.value,
        creationDate:order.creationdate,
        items:items.rows
      });

    }

    res.json(result);

  }catch(err){

    res.status(500).json({error:err.message});

  }

};

//Buscar pedido por ID

exports.getOrder = async (req,res)=>{

  const id = req.params.numeroPedido;

  try{

    const order = await pool.query(
      `SELECT * FROM "Order" WHERE orderId=$1`,
      [id]
    );

    if(order.rows.length === 0){
      return res.status(404).json({message:"Order not found"});
    }

    const items = await pool.query(
      `SELECT productId,quantity,price FROM Items WHERE orderId=$1`,
      [id]
    );

    res.json({
      orderId:order.rows[0].orderid,
      value:order.rows[0].value,
      creationDate:order.rows[0].creationdate,
      items:items.rows
    });

  }catch(err){

    res.status(500).json({error:err.message});

  }

};

//Atualizar pedido 

exports.updateOrder = async (req,res)=>{

  const id = req.params.numeroPedido;

  const { numeroPedido, valorTotal, dataCriacao, items } = req.body; //recebe os dados do pedido atualizado no corpo da requisição, incluindo o numeroPedido, valorTotal, dataCriacao e a lista de items

  const client = await pool.connect();

  try{

    await client.query("BEGIN");

    const orderCheck = await client.query(
      `SELECT * FROM "Order" WHERE orderId=$1`,//o id=$1 é uma forma de evitar SQL injection, passando o valor do id como um parâmetro separado, em vez de concatenar diretamente na query
      [id]
    );

    if(orderCheck.rows.length === 0){
      return res.status(404).json({message:"Order not found"});
    }

    await client.query(
      `UPDATE "Order"
       SET orderId=$1,value=$2,creationDate=$3
       WHERE orderId=$4`,
      [
        numeroPedido,
        valorTotal,
        dataCriacao,
        id
      ]
    );

    await client.query(
      `DELETE FROM Items WHERE orderId=$1`,
      [id]
    );

    for(const item of items){

      await client.query(
        `INSERT INTO Items(orderId,productId,quantity,price)
         VALUES ($1,$2,$3,$4)`,
        [
          numeroPedido,
          parseInt(item.idItem),
          item.quantidadeItem,
          item.valorItem
        ]
      );

    }

    await client.query("COMMIT");

    res.json({message:"Order updated"});

  }catch(err){

    await client.query("ROLLBACK");

    res.status(500).json({error:err.message});

  }finally{

    client.release();

  }

};

//Deletar pedido

exports.deleteOrder = async (req,res)=>{

  const id = req.params.numeroPedido;

  try{

    await pool.query(`DELETE FROM Items WHERE orderId=$1`,[id]);

    await pool.query(`DELETE FROM "Order" WHERE orderId=$1`,[id]);

    res.json({message:"Order deleted"});

  }catch(err){

    res.status(500).json({error:err.message});

  }

};