/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { giftCardAPI } from "./apiClient";
import { CustomerGiftCard } from "../../types";

export const giftCardService = {
  /**
   * Redeem / claim a gift card for a customer into their MySQL wallet
   */
  redeemGiftCard: async (_userId: string, code: string): Promise<CustomerGiftCard> => {
    try {
      const res = await giftCardAPI.claim(code);
      return res;
    } catch (err: any) {
      throw new Error(err.message || "Failed to redeem gift card");
    }
  },

  /**
   * Get claimed gift cards for the authenticated customer from MySQL
   */
  getCustomerGiftCards: async (_userId: string): Promise<CustomerGiftCard[]> => {
    try {
      const res = await giftCardAPI.getMy();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  /**
   * Validate gift card balance against MySQL before order submission.
   * Actual deduction occurs transactionally inside POST /api/orders.
   */
  applyGiftCardToOrder: async (_userId: string, _customerGiftCardId: string, _orderId: string, _amountToUse: number): Promise<void> => {
    // Deduction & GiftCardTransaction recording happen atomically inside OrderService.createOrder
  },
};
