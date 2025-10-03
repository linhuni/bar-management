
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: "localhost",
  user: "root",        // change this
  password: "password",// change this
  database: "bar_system", // change this
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;

// Create a new order
async function createOrder(tab, server) {
  const [result] = await pool.execute(
    "INSERT INTO Sales (item, qty, price, discount, tab, server) VALUES (?, ?, ?, ?, ?, ?)",
    ["", 0, 0, 0, tab, server] // placeholder, updated later
  );
  console.log(`Order ${result.insertId} created.`);
  return result.insertId;
}

// Add an item to an order
async function addItemToOrder(orderId, item, qty, price) {
  await pool.execute(
    "INSERT INTO Sales (id, item, qty, price, discount, tab, server, time) " +
    "SELECT ?, ?, ?, ?, 0, tab, server, NOW() FROM Sales WHERE id = ? LIMIT 1",
    [orderId, item, qty, price, orderId]
  );
  console.log(`Added ${qty} x ${item} to order ${orderId}`);
}

// Remove an item from an order
async function removeItemFromOrder(orderId, item) {
  await pool.execute("DELETE FROM Sales WHERE id=? AND item=?", [orderId, item]);
  console.log(`Removed ${item} from order ${orderId}`);
}

// Calculate order total
async function calculateOrderTotal(orderId) {
  const [rows] = await pool.execute(
    "SELECT SUM((price * qty) * (1 - discount/100)) AS total FROM Sales WHERE id=?",
    [orderId]
  );
  return rows[0].total || 0;
}

// Apply discount to an order
async function applyDiscount(orderId, percent) {
  await pool.execute("UPDATE Sales SET discount=? WHERE id=?", [percent, orderId]);
  console.log(`Applied ${percent}% discount to order ${orderId}`);
}

// Process payment
async function processPayment(orderId, method, amount) {
  await pool.execute(
    "INSERT INTO Payments (order_id, method, amount, time) VALUES (?, ?, ?, NOW())",
    [orderId, method, amount]
  );
  console.log(`Payment of $${amount} by ${method} for order ${orderId}`);
}

// Print receipt
async function printReceipt(orderId) {
  const [rows] = await pool.execute("SELECT * FROM Sales WHERE id=?", [orderId]);
  console.log("=== RECEIPT ===");
  rows.forEach((r) => {
    console.log(`${r.item} x${r.qty} = $${(r.price * r.qty).toFixed(2)}`);
  });
  const total = await calculateOrderTotal(orderId);
  console.log(`Total: $${total.toFixed(2)}`);
  console.log("================");
}

// Get cocktail sales count
async function getCocktailSalesCount(cocktailName, date) {
  const [rows] = await pool.execute(
    "SELECT SUM(qty) AS count FROM Sales WHERE item=? AND DATE(time)=?",
    [cocktailName, date]
  );
  return rows[0].count || 0;
}

// Get daily sales revenue
async function getSalesReport(date) {
  const [rows] = await pool.execute(
    "SELECT SUM((price * qty) * (1 - discount/100)) AS revenue FROM Sales WHERE DATE(time)=?",
    [date]
  );
  return rows[0].revenue || 0;
}

module.exports = {
  createOrder,
  addItemToOrder,
  removeItemFromOrder,
  calculateOrderTotal,
  applyDiscount,
  processPayment,
  printReceipt,
  getCocktailSalesCount,
  getSalesReport,
};
