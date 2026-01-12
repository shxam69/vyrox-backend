const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(
      JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    ),
  });
}

const db = admin.firestore();


// 🔐 Firebase init
if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error("❌ FIREBASE_SERVICE_ACCOUNT missing");
  process.exit(1);
}

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// ✅ IMPORT BOT FUNCTIONS (THIS FIXES YOUR ERROR)
const { trainCafeBot, handleCustomerMessage } = require("./cafeBot");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ✅ WEBHOOK
app.post("/webhook/cafe-webhook", async (req, res) => {
  try {
    const { phone, message, type } = req.body;

    let reply;
    if (type === "owner") {
      reply = await trainCafeBot(phone, message);
    } else {
      reply = await handleCustomerMessage(phone, message);
    }

    res.json({ reply });
  } catch (err) {
    console.error("❌ WEBHOOK ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// 🚀 Railway port
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
