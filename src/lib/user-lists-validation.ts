import { z } from "zod";

export const MAX_DB_CART_QUANTITY = 10;
export const MAX_GUEST_CART_QUANTITY = 99;
export const MAX_DB_LIST_ITEMS = 50;

const uuidField = z.string().trim().uuid("Invalid painting identifier.");

export const cartMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add"),
    productId: uuidField,
  }),
  z.object({
    action: z.literal("set"),
    productId: uuidField,
    quantity: z.number().int().min(1).max(MAX_DB_CART_QUANTITY),
  }),
  z.object({
    action: z.literal("remove"),
    productId: uuidField,
  }),
  z.object({
    action: z.literal("clear"),
  }),
  z.object({
    action: z.literal("merge"),
    items: z
      .array(
        z.object({
          productId: uuidField,
          quantity: z.number().int().min(1).max(MAX_GUEST_CART_QUANTITY),
        })
      )
      .max(MAX_DB_LIST_ITEMS),
  }),
  z.object({
    action: z.literal("sync"),
    items: z
      .array(
        z.object({
          productId: uuidField,
          quantity: z.number().int().min(1).max(MAX_DB_CART_QUANTITY),
        })
      )
      .max(MAX_DB_LIST_ITEMS),
  }),
]);

export const wishlistMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle"),
    productId: uuidField,
  }),
  z.object({
    action: z.literal("remove"),
    productId: uuidField,
  }),
  z.object({
    action: z.literal("merge"),
    productIds: z.array(uuidField).max(MAX_DB_LIST_ITEMS),
  }),
  z.object({
    action: z.literal("sync"),
    productIds: z.array(uuidField).max(MAX_DB_LIST_ITEMS),
  }),
]);
