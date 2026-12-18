import { Coupon } from "../../types";

export const validateCoupon = (
  coupon: Coupon | undefined, 
  subtotal: number, 
  cartItems: any[]
): { isValid: boolean; discountAmount: number; error: string | null } => {
  if (!coupon) {
    return { isValid: false, discountAmount: 0, error: "Invalid privilege coupon code." };
  }

  if (!coupon.enabled || coupon.status === "disabled") {
    return { isValid: false, discountAmount: 0, error: "This privilege coupon is currently inactive." };
  }

  if (coupon.status === "expired" || (coupon.validUntil && new Date(coupon.validUntil).getTime() < Date.now())) {
    return { isValid: false, discountAmount: 0, error: "This privilege coupon has expired." };
  }

  if (coupon.status === "scheduled" || (coupon.validFrom && new Date(coupon.validFrom).getTime() > Date.now())) {
    return { isValid: false, discountAmount: 0, error: "This privilege coupon is not yet active." };
  }

  if (coupon.minOrderValue && subtotal < coupon.minOrderValue) {
    return { isValid: false, discountAmount: 0, error: `Requires a minimum purchase of ₹${coupon.minOrderValue.toLocaleString()} to activate.` };
  }

  if (coupon.usageLimit && coupon.usageCount && coupon.usageCount >= coupon.usageLimit) {
    return { isValid: false, discountAmount: 0, error: "This coupon's usage limit has been reached." };
  }

  // Calculate applicable subtotal (filter by applicable/excluded products & categories)
  let applicableSubtotal = 0;
  let hasApplicableItems = false;

  for (const item of cartItems) {
    const p = item.product;
    const price = p.discountPrice || p.price;
    const itemTotal = price * item.quantity;
    let isApplicable = true;

    if (coupon.excludedProducts && coupon.excludedProducts.includes(p.id)) {
      isApplicable = false;
    }
    if (coupon.excludedCategories && coupon.excludedCategories.includes(p.categoryId)) {
      isApplicable = false;
    }
    
    if (isApplicable && coupon.applicableProducts && coupon.applicableProducts.length > 0) {
      if (!coupon.applicableProducts.includes(p.id)) {
        isApplicable = false;
      }
    }
    
    if (isApplicable && coupon.applicableCategories && coupon.applicableCategories.length > 0) {
      if (!coupon.applicableCategories.includes(p.categoryId)) {
        isApplicable = false;
      }
    }

    if (isApplicable) {
      applicableSubtotal += itemTotal;
      hasApplicableItems = true;
    }
  }

  if (!hasApplicableItems && (coupon.applicableProducts?.length || coupon.applicableCategories?.length)) {
    return { isValid: false, discountAmount: 0, error: "This coupon does not apply to any items in your cart." };
  }

  // Calculate discount based on applicable subtotal
  let discountAmount = 0;
  if (coupon.discountType === "percentage") {
    discountAmount = Math.round(applicableSubtotal * (coupon.discountValue / 100));
  } else {
    // Fixed amount might be limited to applicable subtotal
    discountAmount = Math.min(coupon.discountValue, applicableSubtotal);
  }

  if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
    discountAmount = coupon.maxDiscount;
  }

  return { isValid: true, discountAmount, error: null };
};
