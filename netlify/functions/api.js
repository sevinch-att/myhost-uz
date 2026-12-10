
// MyHost.uz — Netlify server va TiDB

import mysql from "mysql2/promise";

const headers = {
  "Content-Type": "application/json; charset=utf-8"
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers
  });
}

async function connectDB() {
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

  if (!DB_HOST || !DB_USER || !DB_PASSWORD || !DB_NAME) {
    throw new Error("Database sozlamalari kiritilmagan.");
  }

  return mysql.createConnection({
    host: DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true
    },
    connectTimeout: 10000
  });
}

export default async function handler(request) {
  if (request.method !== "GET" && request.method !== "POST") {
    return reply({
      success: false,
      message: "Bu so'rov turi qo'llab-quvvatlanmaydi."
    }, 405);
  }

  let db;

  try {
    db = await connectDB();

    // Fikrlar jadvali mavjud bo'lmasa yaratish
    await db.execute(`
      CREATE TABLE IF NOT EXISTS feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_name VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Barcha ommaviy fikrlarni olish
    if (request.method === "GET") {
      const [rows] = await db.execute(`
        SELECT id, user_name, message, created_at
        FROM feedback
        ORDER BY created_at DESC
        LIMIT 100
      `);

      return reply({
        success: true,
        feedback: rows
      });
    }

    // Yangi fikrni qabul qilish
    const body = await request.json();

    const user_name = String(body.user_name || "").trim();
    const message = String(body.message || "").trim();

    if (!user_name || !message) {
      return reply({
        success: false,
        message: "Ism va xabarni to'ldiring."
      }, 400);
    }

    if (user_name.length > 100 || message.length > 2000) {
      return reply({
        success: false,
        message: "Matn belgilangan uzunlikdan oshib ketdi."
      }, 400);
    }

    // SQL injectiondan himoyalangan parametrli so'rov
    await db.execute(
      "INSERT INTO feedback (user_name, message) VALUES (?, ?)",
      [user_name, message]
    );

    return reply({
      success: true,
      message: "Fikringiz muvaffaqiyatli saqlandi!"
    }, 201);

  } catch (error) {
    console.error("MyHost server xatosi:", error);

    return reply({
      success: false,
      message: "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring."
    }, 500);

  } finally {
    if (db) {
      await db.end().catch(error => {
        console.error("Database ulanishini yopishda xato:", error);
      });
    }
  }
}

