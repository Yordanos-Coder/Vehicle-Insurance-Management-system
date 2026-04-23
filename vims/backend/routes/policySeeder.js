import express from "express";
import Policy from "../models/policy.js";

const router = express.Router();

router.post("/seed", async (req, res) => {
  try {

    const data = [
      {
        code: "PC-1600",
        title: "Private Car (≤1600 cc)",
        category: "Private Car",
        subCategory: "≤1600cc",
        description: "Third-party insurance for small private cars",
        premium: 2641,
        premiumRatePercent: 1.02,
        compensation: { death: 40000, injury: 15000, propertyDamage: 100000 },
        shortTermRules: { upTo1MonthPct: 0.30, upTo2MonthPct: 0.50, upTo3MonthPct: 0.70 }
      },
      {
        code: "PC-2000",
        title: "Private Car (1601-2000 cc)",
        category: "Private Car",
        subCategory: "1601-2000cc",
        description: "Third-party insurance for medium private cars",
        premium: 3200,
        premiumRatePercent: 1.05,
        compensation: { death: 40000, injury: 15000, propertyDamage: 100000 },
        shortTermRules: { upTo1MonthPct: 0.30, upTo2MonthPct: 0.50, upTo3MonthPct: 0.70 }
      },
      {
        code: "PC-2001",
        title: "Private Car (>2000 cc)",
        category: "Private Car",
        subCategory: ">2000cc",
        description: "Third-party insurance for large engine cars",
        premium: 4360,
        premiumRatePercent: 1.10,
        compensation: { death: 40000, injury: 15000, propertyDamage: 100000 },
        shortTermRules: { upTo1MonthPct: 0.30, upTo2MonthPct: 0.50, upTo3MonthPct: 0.70 }
      },
      {
        code: "TAXI-STD",
        title: "Taxi / Commercial Car",
        category: "Commercial",
        subCategory: "Taxi",
        description: "Commercial vehicles (taxi)",
        premium: 5500,
        premiumRatePercent: 1.10,
        compensation: { death: 40000, injury: 15000, propertyDamage: 100000 }
      },
      {
        code: "TRK-MED",
        title: "Truck (Medium Load)",
        category: "Truck",
        subCategory: "Medium",
        description: "Truck premium by loading capacity",
        premium: 7200,
        premiumRatePercent: 1.25,
        compensation: { death: 40000, injury: 15000, propertyDamage: 100000 }
      }
    ];
    for (const p of data) {
      const exist = await Policy.findOne({ code: p.code });
      if (!exist) await Policy.create(p);
    }

    res.json({ message: "Policies seeded" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

export default router;