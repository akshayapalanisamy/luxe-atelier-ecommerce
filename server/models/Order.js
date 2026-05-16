// server/models/Order.js
const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name:     { type: String, required: true },
  image:    { type: String },
  price:    { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
});

const shippingSchema = new mongoose.Schema({
  fullName: String,
  address:  String,
  city:     String,
  country:  String,
  zip:      String,
});

const orderSchema = new mongoose.Schema(
  {
    user:          { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    orderNumber:   { type: String, unique: true },
    items:         [orderItemSchema],
    shipping:      shippingSchema,
    subtotal:      { type: Number, required: true },
    shippingCost:  { type: Number, default: 0 },
    total:         { type: Number, required: true },
    status:        { type: String, enum: ["Processing","Shipped","Delivered","Cancelled"], default: "Processing" },
    paymentMethod: { type: String, default: "card" },
    paidAt:        Date,
    deliveredAt:   Date,
  },
  { timestamps: true }
);

// Auto-generate order number
orderSchema.pre("save", async function (next) {
  if (!this.orderNumber) {
    const count = await mongoose.model("Order").countDocuments();
    this.orderNumber = `ORD-${String(count + 1).padStart(4, "0")}`;
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
