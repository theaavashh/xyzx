import type { Request, RequestHandler, Response } from 'express';
import { categoryCardRepository } from '../repositories/category-card.repository';
import {
  asyncHandler,
  sendBadRequest,
  sendCreated,
  sendNotFound,
  sendSuccess,
} from '../utils';

export const getActiveCategoryCards: RequestHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const items = await categoryCardRepository.findActiveCategoryCards();
    sendSuccess(res, items);
  },
);

export const getAllCategoryCards: RequestHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const items = await categoryCardRepository.findAllCategoryCards();
    sendSuccess(res, items);
  },
);

export const getCategoryCardById: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const item = await categoryCardRepository.findCategoryCardById(id);
    if (!item) {
      sendNotFound(res, 'Category card not found');
      return;
    }
    sendSuccess(res, item);
  },
);

export const createCategoryCard: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { title, buttonText, image, link, order, isActive } = req.body;
    const item = await categoryCardRepository.createCategoryCard({
      title,
      buttonText,
      image,
      link,
      order: order ?? 0,
      isActive: isActive ?? true,
    });
    sendCreated(res, item, 'Category card created successfully');
  },
);

export const updateCategoryCard: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { title, buttonText, image, link, order, isActive } = req.body;

    const exists = await categoryCardRepository.existsById(id);
    if (!exists) {
      sendNotFound(res, 'Category card not found');
      return;
    }

    const updateData: Record<string, unknown> = {};
    if (title !== undefined) updateData.title = title;
    if (buttonText !== undefined) updateData.buttonText = buttonText;
    if (image !== undefined) updateData.image = image;
    if (link !== undefined) updateData.link = link;
    if (order !== undefined) updateData.order = order;
    if (isActive !== undefined) updateData.isActive = isActive;

    const item = await categoryCardRepository.updateCategoryCard(id, updateData);
    sendSuccess(res, item, 'Category card updated successfully');
  },
);

export const deleteCategoryCard: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const exists = await categoryCardRepository.existsById(id);
    if (!exists) {
      sendNotFound(res, 'Category card not found');
      return;
    }
    await categoryCardRepository.deleteCategoryCard(id);
    sendSuccess(res, null, 'Category card deleted successfully');
  },
);

export const toggleCategoryCardStatus: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    try {
      const updated = await categoryCardRepository.toggleCategoryCardStatus(id);
      sendSuccess(
        res,
        updated,
        `Category card ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
      );
    } catch {
      sendNotFound(res, 'Category card not found');
    }
  },
);

export const reorderCategoryCards: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { orders } = req.body;
    if (!Array.isArray(orders)) {
      sendBadRequest(res, 'Orders must be an array');
      return;
    }
    await categoryCardRepository.reorderCategoryCards(orders);
    sendSuccess(res, null, 'Category cards reordered successfully');
  },
);
