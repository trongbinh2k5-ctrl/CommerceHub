import { Router } from "express";
import { Coupon } from "./coupon.model";

const router = Router();

router.get("/", async (_req, res) => {
  const now = new Date();
  const activeCoupons = await Coupon.find({
    isActive: true,
    startsAt: { $lte: now },
    expiresAt: { $gt: now },
    $expr: { $lt: ["$usedCount", "$maxUses"] },
  })
    .select("code type value minSubtotal startsAt expiresAt maxUses usedCount")
    .sort({ value: -1, expiresAt: 1 })
    .limit(12)
    .lean();

  res.json({
    success: true,
    data: activeCoupons.map((coupon) => ({
      _id: coupon._id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minSubtotal: coupon.minSubtotal || 0,
      startsAt: coupon.startsAt,
      expiresAt: coupon.expiresAt,
      remainingUses: Math.max(0, coupon.maxUses - (coupon.usedCount || 0)),
    })),
  });
});

export default router;
