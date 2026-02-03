const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ตั้งค่า Database
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'lanemai'
});

// 1. Login (ใช้ตาราง users ตามภาพ f25969)
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    // เลือก id, name, role มาใช้งาน
    db.query('SELECT id, name, role FROM users WHERE username = ? AND password = ?', 
    [username, password], (err, result) => {
        if (err) return res.status(500).send(err);
        if (result.length > 0) res.json(result[0]);
        else res.status(401).send({ message: "Login failed" });
    });
});

// 2. ดึงเมนู (ใช้ตาราง menu ตามภาพ f25266)
app.get('/data', (req, res) => {
    // เลือก menu_id, menu_name, menu_price, menu_picture
    db.query('SELECT * FROM menu', (err, menus) => {
        if (err) return res.status(500).send(err);
        
        // ข้อมูล Topping และ Drink (ผมจำลองไว้ก่อนเพราะในภาพไม่มีตารางนี้)
        // หากคุณมีตาราง drink หรือ topping ให้แก้ Query ตรงนี้
        const toppings = [
            { name:"ลูกชิ้น", price:10 }, { name:"หมูสับ", price:10 }, { name:"เกี๊ยว", price:10 }
        ];
        const drinks = [
             { name:"น้ำเปล่า", price:10 }, { name:"โค้ก", price:20 }
        ];

        res.json({ menus, toppings, drinks });
    });
});

// 3. สั่งอาหาร (บันทึกลง orders ตามภาพ f252ba)
app.post('/order', (req, res) => {
    const { staff_id, table_no, total, items } = req.body;
    
    // Insert ลงตาราง orders
    // ใช้ customer_id แทน table_no ชั่วคราว (เพราะใน DB ไม่มี field table_id)
    // payment_method default 1, order_status default 1
    const sqlOrder = `INSERT INTO orders 
                     (staff_id, customer_id, total_price, order_date, order_status, payment_method) 
                     VALUES (?, ?, ?, NOW(), 1, 1)`;

    db.query(sqlOrder, [staff_id, table_no, total], (err, result) => {
        if (err) { console.error(err); return res.status(500).send(err); }
        
        const orderId = result.insertId;
        
        // Insert รายการย่อยลง order_details (ตารางที่สร้างเพิ่ม)
        const orderItems = items.map(item => [orderId, item.name, item.price]);
        
        db.query('INSERT INTO order_details (order_id, menu_name, price) VALUES ?', 
        [orderItems], (err, resItems) => {
            if (err) { console.error(err); return res.status(500).send(err); }
            res.json({ message: "Success", orderId });
        });
    });
});

// 4. สรุปยอด (ใช้ total_price จากตาราง orders)
app.get('/sales', (req, res) => {
    db.query('SELECT SUM(total_price) as grand_total FROM orders WHERE DATE(order_date) = CURDATE()', 
    (err, result) => {
        if (err) return res.status(500).send(err);
        res.json(result[0]);
    });
});

app.listen(3000, () => {
    console.log('Server running on port 3000');
});