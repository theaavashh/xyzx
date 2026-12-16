'use client';

import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { clientLogger } from '@/lib/logger';
import { authHeaders } from '@/utils/authHeaders';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

export interface BrandHeroForm {
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  buttonText: string;
  buttonLink: string;
  image: string;
  imageAlt: string;
  isActive: boolean;
}

export const emptyBrandHeroForm: BrandHeroForm = {
  eyebrow: '',
  title: '',
  subtitle: '',
  description: '',
  buttonText: '',
  buttonLink: '',
  image: '',
  imageAlt: '',
  isActive: true,
};

export function useBrandHero() {
  const [loading, setLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fetchBrandHero = useCallback(async (): Promise<BrandHeroForm> => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/brand-hero`, {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        const data = json.data;
        if (!data) return emptyBrandHeroForm;
        return {
          eyebrow: data.eyebrow ?? '',
          title: data.title ?? '',
          subtitle: data.subtitle ?? '',
          description: data.description ?? '',
          buttonText: data.buttonText ?? '',
          buttonLink: data.buttonLink ?? '',
          image: data.image ?? '',
          imageAlt: data.imageAlt ?? '',
          isActive: data.isActive ?? true,
        };
      }
      return emptyBrandHeroForm;
    } catch (error) {
      clientLogger.error('Error fetching brand hero:', error);
      return emptyBrandHeroForm;
    }
  }, []);

  const saveBrandHero = useCallback(async (form: BrandHeroForm): Promise<boolean> => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/brand-hero`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success('Brand hero updated successfully');
        return true;
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || 'Failed to update brand hero');
        return false;
      }
    } catch (error) {
      clientLogger.error('Error saving brand hero:', error);
      toast.error('An error occurred while saving');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadImage = useCallback(async (file: File): Promise<string | null> => {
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
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE}/api/v1/upload/brand-hero`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        const imageUrl = data.data?.url;
        if (imageUrl) {
          toast.success('Image uploaded successfully');
          return imageUrl;
        }
        toast.error('Failed to get image URL from upload response');
        return null;
      }
      const err = await res.json().catch(() => ({}));
      toast.error(err.message || 'Failed to upload image');
      return null;
    } catch (error) {
      clientLogger.error('Error uploading brand hero image:', error);
      toast.error('An error occurred while uploading the image');
      return null;
    } finally {
      setIsUploading(false);
    }
  }, []);

  return { loading, isUploading, fetchBrandHero, saveBrandHero, uploadImage };
}
