import { Prisma } from '@prisma/client';
import { ICartRepository, CartItemInput, CartWithItems, CART_REPOSITORY_TOKEN } from '../interfaces/repositories/cart.repository.js';
import { PrismaClient } from '@prisma/client';

const cartInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          images: true,
          slug: true,
          productVariants: {
            select: {
              color: true,
              size: true,
              price: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

const isUniqueViolation = (err: unknown): boolean =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';

export const createCartRepository = (prisma: PrismaClient): ICartRepository => {
  const findOrCreateCart = async (
    sessionId: string,
    userId?: string | null,
  ): Promise<CartWithItems> => {
    if (userId) {
      const [userCart, sessionCart] = await Promise.all([
        prisma.cart.findFirst({ where: { userId }, include: cartInclude }),
        prisma.cart.findFirst({ where: { sessionId }, include: cartInclude }),
      ]);

      if (userCart && sessionCart && userCart.id !== sessionCart.id && !sessionCart.userId) {
        // Merge the guest session cart into the logged-in user's cart.
        for (const item of sessionCart.items) {
          await prisma.cartItem.upsert({
            where: {
              cartId_productId_size_color: {
                cartId: userCart.id,
                productId: item.productId,
                size: item.size ?? '',
                color: item.color ?? '',
              },
            },
            update: {
              quantity: { increment: item.quantity },
            },
            create: {
              cartId: userCart.id,
              productId: item.productId,
              quantity: item.quantity,
              size: item.size ?? '',
              color: item.color ?? '',
            },
          });
        }
        await prisma.cart.delete({ where: { id: sessionCart.id } });
        const merged = await prisma.cart.findUnique({
          where: { id: userCart.id },
          include: cartInclude,
        });
        if (merged) {
          return merged as unknown as CartWithItems;
        }
      }

      if (userCart) {
        return userCart as unknown as CartWithItems;
      }

      if (sessionCart) {
        // Claim the guest cart for this user instead of creating a duplicate.
        const claimed = await prisma.cart.update({
          where: { id: sessionCart.id },
          data: { userId },
          include: cartInclude,
        });
        return claimed as unknown as CartWithItems;
      }
    } else {
      const sessionCart = await prisma.cart.findFirst({
        where: { sessionId },
        include: cartInclude,
      });
      if (sessionCart) {
        return sessionCart as unknown as CartWithItems;
      }
    }

    try {
      const created = await prisma.cart.create({
        data: {
          sessionId,
          userId: userId || null,
        },
        include: cartInclude,
      });
      return created as unknown as CartWithItems;
    } catch (err) {
      // Concurrent request created the cart first; reuse it.
      if (!isUniqueViolation(err)) {
        throw err;
      }
      const existing = await prisma.cart.findFirst({
        where: userId ? { userId } : { sessionId },
        include: cartInclude,
      });
      if (existing) {
        return existing as unknown as CartWithItems;
      }
      throw err;
    }
  };

  const addToCart = async (
    sessionId: string,
    item: CartItemInput,
    userId?: string | null,
  ): Promise<CartWithItems> => {
    const cart = await findOrCreateCart(sessionId, userId);

    await prisma.cartItem.upsert({
      where: {
        cartId_productId_size_color: {
          cartId: cart.id,
          productId: item.productId,
          size: item.size ?? '',
          color: item.color ?? '',
        },
      },
      update: {
        quantity: { increment: item.quantity },
      },
      create: {
        cartId: cart.id,
        productId: item.productId,
        quantity: item.quantity,
        size: item.size ?? '',
        color: item.color ?? '',
      },
    });

    return findOrCreateCart(sessionId, userId);
  };

  const updateCartItemQuantity = async (
    cartItemId: string,
    quantity: number,
    sessionId: string,
    userId?: string | null,
  ): Promise<CartWithItems> => {
    const cart = await findOrCreateCart(sessionId, userId);
    const cartItem = cart.items.find((i) => i.id === cartItemId);

    if (!cartItem) {
      throw new Error('Cart item not found');
    }

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: cartItemId } });
    } else {
      await prisma.cartItem.update({
        where: { id: cartItemId },
        data: { quantity },
      });
    }

    return findOrCreateCart(sessionId, userId);
  };

  const removeCartItem = async (
    cartItemId: string,
    sessionId: string,
    userId?: string | null,
  ): Promise<CartWithItems> => {
    const cart = await findOrCreateCart(sessionId, userId);
    await prisma.cartItem.deleteMany({
      where: { id: cartItemId, cartId: cart.id },
    });
    return findOrCreateCart(sessionId, userId);
  };

  const clearCart = async (
    sessionId: string,
    userId?: string | null,
  ): Promise<void> => {
    const cart = await findOrCreateCart(sessionId, userId);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  };

  const mergeCarts = async (
    fromSessionId: string,
    toUserId: string,
  ): Promise<CartWithItems> => {
    const sessionCart = await prisma.cart.findFirst({
      where: { sessionId: fromSessionId },
      include: { items: true },
    });

    if (!sessionCart || sessionCart.items.length === 0) {
      return findOrCreateCart(fromSessionId, toUserId);
    }

    // findOrCreateCart claims/merges the session cart into the user cart,
    // so the session cart and user cart may already be the same record.
    const userCart = await findOrCreateCart(fromSessionId, toUserId);
    if (sessionCart.id === userCart.id) {
      return userCart;
    }

    for (const item of sessionCart.items) {
      await prisma.cartItem.upsert({
        where: {
          cartId_productId_size_color: {
            cartId: userCart.id,
            productId: item.productId,
            size: item.size ?? '',
            color: item.color ?? '',
          },
        },
        update: {
          quantity: { increment: item.quantity },
        },
        create: {
          cartId: userCart.id,
          productId: item.productId,
          quantity: item.quantity,
          size: item.size ?? '',
          color: item.color ?? '',
        },
      });
    }

    await prisma.cart.delete({ where: { id: sessionCart.id } });

    return findOrCreateCart(fromSessionId, toUserId);
  };

  return {
    findOrCreateCart,
    addToCart,
    updateCartItemQuantity,
    removeCartItem,
    clearCart,
    mergeCarts,
  };
};

export { CART_REPOSITORY_TOKEN };