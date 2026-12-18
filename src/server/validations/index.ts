import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email().optional(),
  code: z.string().optional(),
  verificationProof: z.string().optional(),
  token: z.string().optional(),
  newPassword: z.string().min(6),
}).refine((data) => Boolean(data.token || (data.email && (data.code || data.verificationProof))), {
  message: 'Reset token or email + verification code/proof is required',
});

export const otpLoginSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().min(6).optional(),
  name: z.string().optional(),
  verificationProof: z.string().min(1),
}).refine((data) => Boolean(data.email || data.phone), {
  message: 'Email or phone is required',
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

export const addressSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(1),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().min(1),
  postalCode: z.string().min(1),
  country: z.string().default('India'),
  isDefault: z.boolean().optional(),
  tag: z.string().optional(),
});

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  quantity: z.number().int().positive().default(1),
});

export const orderItemInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  sku: z.string().optional(),
  selectedColor: z.string().optional(),
  quantity: z.number().int().positive().max(100),
});

export const orderShippingAddressSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(5),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().min(1),
  postalCode: z.string().min(3),
  country: z.string().default('India'),
  tag: z.string().optional(),
});

export const orderSchema = z.object({
  addressId: z.string().uuid().optional(),
  shippingAddress: orderShippingAddressSchema.optional(),
  items: z.array(orderItemInputSchema).optional(),
  couponCode: z.string().optional(),
  giftCardCode: z.string().optional(),
  giftCardId: z.string().optional(),
  shippingMethodId: z.string().optional(),
  shippingMethodName: z.string().optional(),
  idempotencyKey: z.string().min(8).max(128).optional(),
  notes: z.string().max(1000).optional(),
  paymentGateway: z.enum(['STRIPE', 'RAZORPAY', 'PAYPAL', 'COD', 'WALLET']),
}).refine((data) => Boolean(data.addressId || data.shippingAddress), {
  message: 'Shipping address or addressId is required',
});

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  comment: z.string().optional(),
  images: z.array(z.string()).optional(),
});

export const productSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  sku: z.string().min(1),
  description: z.string().min(1),
  shortDesc: z.string().optional(),
  basePrice: z.number().positive(),
  comparePrice: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  categoryId: z.string().uuid(),
  subCategoryId: z.string().uuid().optional(),
  brandId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isNew: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
});
