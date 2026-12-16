'use client';

import { clientLogger } from '@/lib/logger';
import { authHeaders } from '@/utils/authHeaders';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { CategoryCardItem, CategoryCardForm } from '../types';

function baseUrl() {
  return process.env.NEXT_PUBLIC_API_BASE_URL;
}

export function useCategoryCardQueries() {
  const [items, setItems] = useState<CategoryCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      if (!baseUrl()) {
        clientLogger.error('API_BASE_URL environment variable is not set');
        toast.error('Configuration error: API_BASE_URL is not set');
        return;
      }
      const response = await fetch(
        `${baseUrl()}/api/v1/category-cards`,
        { credentials: 'include', headers: authHeaders() },
      );
      if (response.ok) {
        const data = await response.json();
        setItems(data.data || []);
      } else {
        clientLogger.error('Failed to fetch category cards');
        toast.error('Failed to fetch category cards. Please check your connection and try again.');
      }
    } catch (error) {
      clientLogger.error('Error fetching category cards:', error);
      toast.error('An error occurred while fetching category cards. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const createOrUpdate = useCallback(
    async (form: CategoryCardForm, editingItem: CategoryCardItem | null): Promise<boolean> => {
      try {
        if (!baseUrl()) {
          toast.error('Configuration error: API_BASE_URL is not set');
          return false;
        }
        const url = editingItem
          ? `${baseUrl()}/api/v1/category-cards/${editingItem.id}`
          : `${baseUrl()}/api/v1/category-cards`;
        const response = await fetch(url, {
          method: editingItem ? 'PUT' : 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          credentials: 'include',
          body: JSON.stringify(form),
        });
        if (response.ok) {
          toast.success(
            editingItem
              ? 'Category card updated successfully'
              : 'Category card created successfully',
          );
          await fetchAll();
          return true;
        } else {
          const errorData = await response.json();
          toast.error(errorData.message || 'Failed to save category card');
          return false;
        }
      } catch (error) {
        clientLogger.error('Error saving category card:', error);
        toast.error('An error occurred while saving. Please try again.');
        return false;
      }
    },
    [fetchAll],
  );

  const remove = useCallback(
    async (item: CategoryCardItem): Promise<boolean> => {
      try {
        if (!baseUrl()) {
          toast.error('Configuration error: API_BASE_URL is not set');
          return false;
        }
        const response = await fetch(
          `${baseUrl()}/api/v1/category-cards/${item.id}`,
          {
            method: 'DELETE',
            credentials: 'include',
            headers: authHeaders(),
          },
        );
        if (response.ok) {
          toast.success('Category card deleted successfully');
          await fetchAll();
          return true;
        } else {
          toast.error('Failed to delete category card');
          return false;
        }
      } catch (error) {
        clientLogger.error('Error deleting category card:', error);
        toast.error('An error occurred while deleting. Please try again.');
        return false;
      }
    },
    [fetchAll],
  );

  const toggleStatus = useCallback(
    async (item: CategoryCardItem) => {
      try {
        if (!baseUrl()) {
          toast.error('Configuration error: API_BASE_URL is not set');
          return;
        }
        const response = await fetch(
          `${baseUrl()}/api/v1/category-cards/${item.id}/toggle`,
          {
            method: 'PATCH',
            credentials: 'include',
            headers: authHeaders(),
          },
        );
        if (response.ok) {
          const data = await response.json();
          toast.success(
            `Category card ${(data.data as { isActive: boolean }).isActive ? 'activated' : 'deactivated'} successfully`,
          );
          await fetchAll();
        } else {
          toast.error('Failed to toggle category card status');
        }
      } catch (error) {
        clientLogger.error('Error toggling category card status:', error);
        toast.error('An error occurred while toggling status. Please try again.');
      }
    },
    [fetchAll],
  );

  const reorder = useCallback(
    async (itemId: string, direction: 'up' | 'down') => {
      const currentIndex = items.findIndex((item) => item.id === itemId);
      if (
        (direction === 'up' && currentIndex === 0) ||
        (direction === 'down' && currentIndex === items.length - 1)
      ) {
        return;
      }

      const newOrder = [...items];
      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

      const temp = newOrder[currentIndex].order;
      newOrder[currentIndex].order = newOrder[targetIndex].order;
      newOrder[targetIndex].order = temp;
      newOrder.sort((a, b) => a.order - b.order);

      try {
        if (!baseUrl()) {
          toast.error('Configuration error: API_BASE_URL is not set');
          return;
        }
        const orders = newOrder.map((item, index) => ({
          id: item.id,
          order: index,
        }));
        const response = await fetch(
          `${baseUrl()}/api/v1/category-cards/reorder`,
          {
            method: 'PATCH',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            credentials: 'include',
            body: JSON.stringify({ orders }),
          },
        );
        if (response.ok) {
          setItems(newOrder);
          toast.success('Category cards reordered successfully');
        } else {
          toast.error('Failed to reorder category cards');
          await fetchAll();
        }
      } catch (error) {
        clientLogger.error('Error reordering category cards:', error);
        toast.error('An error occurred while reordering. Please try again.');
        await fetchAll();
      }
    },
    [items, fetchAll],
  );

  const uploadImage = useCallback(
    async (file: File): Promise<string | null> => {
      if (!file) return null;
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image size must be less than 10MB');
        return null;
      }
      if (!file.type.startsWith('image/')) {
        toast.error('Please upload an image file');
        return null;
      }

      setIsUploading(true);
      try {
        if (!baseUrl()) {
          toast.error('Configuration error: API_BASE_URL is not set');
          return null;
        }
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch(
          `${baseUrl()}/api/v1/upload/category-card`,
          {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders(),
            body: formData,
          },
        );
        if (response.ok) {
          const data = await response.json();
          const imageUrl = data.data?.url;
          if (imageUrl) {
            toast.success('Image uploaded successfully');
            return imageUrl;
          } else {
            toast.error('Failed to get image URL from upload response');
            return null;
          }
        } else {
          const errorData = await response.json();
          toast.error(errorData.message || 'Failed to upload image');
          return null;
        }
      } catch (error) {
        clientLogger.error('Error uploading image:', error);
        toast.error('An error occurred while uploading the image');
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [],
  );

  return {
    items,
    isLoading,
    isUploading,
    setItems,
    fetchAll,
    createOrUpdate,
    remove,
    toggleStatus,
    reorder,
    uploadImage,
  };
}
