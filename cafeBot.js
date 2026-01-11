const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// OWNER SETUP QUESTIONS
const cafeQuestions = [
  "Welcome to Vyrox Cafe AI ☕ What is your cafe name?",
  "Nice! Drop your cafe address 📍",
  "What time do you open? (Ex: 9:00 AM)",
  "What time do you close? (Ex: 10:00 PM)",
  "How many tables are available?",
  "Do you accept table booking? (yes/no)",
  "Do you accept pickup orders? (yes/no)",
  "Is your cafe veg only? (yes/no)",
  "Send your menu one by one like: Tea - 20",
  "Any special offers running?",
  "How can customers pay? (GPay / Cash / Card)",
  "How should your bot behave? (friendly / professional / royal / street)"
];

// OWNER TRAINING MODE
exports.trainCafeBot = async (phone, message) => {
  const ref = db.collection("clients").doc(phone);
  const snap = await ref.get();

  if (!snap.exists) {
    await ref.set({
      businessType: "Cafe",
      step: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return cafeQuestions[0];
  }

  const data = snap.data();
  const step = data.step || 0;

  let updates = {};

  switch (step) {
    case 0: updates.businessName = message; break;
    case 1: updates.businessAddress = message; break;
    case 2: updates.openingTime = message; break;
    case 3: updates.closingTime = message; break;
    case 4: updates.tableCount = message; break;
    case 5: updates.acceptsBooking = message.toLowerCase() === "yes"; break;
    case 6: updates.acceptsPickupOrder = message.toLowerCase() === "yes"; break;
    case 7: updates.vegOnly = message.toLowerCase() === "yes"; break;
    case 8:
      updates.menu = admin.firestore.FieldValue.arrayUnion({
        item: message.split("-")[0].trim(),
        price: message.split("-")[1].trim()
      });
      break;
    case 9: updates.specialOffers = message; break;
    case 10: updates.paymentModes = message.split(","); break;
    case 11:
      updates.botTone = message;
      updates.status = "active";
      break;
  }

  updates.step = step + 1;
  await ref.update(updates);

  if (step === cafeQuestions.length - 1) {
    return "✅ Your Cafe Bot is LIVE now! Customers can start chatting 😎🔥";
  }

  return cafeQuestions[step + 1];
};

// CUSTOMER CHAT HANDLER
exports.handleCustomerMessage = async (cafePhone, userMessage) => {
  const snap = await db.collection("clients").doc(cafePhone).get();
  if (!snap.exists) return "Cafe not found.";

  const cafe = snap.data();
  const msg = userMessage.toLowerCase();

  // MENU
  if (msg.includes("menu")) {
    return cafe.menu.map(i => `${i.item} - ₹${i.price}`).join("\n");
  }

  // LOCATION
  if (msg.includes("location") || msg.includes("address")) {
    return `📍 ${cafe.businessAddress}`;
  }

  // OFFER
  if (msg.includes("offer")) {
    return cafe.specialOffers || "No offers today 😄";
  }

  // BOOKING
  if (msg.includes("table") || msg.includes("booking")) {
    if (!cafe.acceptsBooking) return "Sorry, table booking is not available 😕";
    return "Sure! 😊 How many people sir?";
  }

  // PICKUP ORDER
  if (msg.includes("order") || msg.includes("pickup")) {
    if (!cafe.acceptsPickupOrder) return "Pickup not available 😕";
    return "Alright boss 🔥 What would you like to order?";
  }

  return "Hey! 😎 I can help you with Menu, Booking, Location & Offers!";
};
