'use client';

import { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import PageTemplate from '@/components/PageTemplate';
import { clientLogger } from '@/lib/logger';
import {
  useBrandHero,
  emptyBrandHeroForm,
  type BrandHeroForm,
} from '@/features/brand-hero';

export default function BrandHeroPage() {
  const { loading, isUploading, fetchBrandHero, saveBrandHero, uploadImage } = useBrandHero();
  const [form, setForm] = useState<BrandHeroForm>(emptyBrandHeroForm);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    (async () => {
      const data = await fetchBrandHero();
      setForm(data);
    })();
  }, [fetchBrandHero]);

  const setField = <K extends keyof BrandHeroForm>(key: K, value: BrandHeroForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    await saveBrandHero(form);
  };

  const handleImageUpload = async (file: File) => {
    const url = await uploadImage(file);
    if (url) setField('image', url);
  };

  const handleImageUploadClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) handleImageUpload(file);
    };
    input.click();
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageUpload(file);
  };

  return (
    <PageTemplate title="Brand Hero">
      <div className="w-full bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
        <div className="flex justify-between items-center border-b pb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-black">Brand Hero</h2>
            <p className="text-sm text-gray-500 mt-1">Manage the Brand Hero section shown on the storefront</p>
          </div>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-2.5 bg-[#D4AF37] text-white rounded-lg hover:bg-[#B8960C] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium shadow-sm transition-colors"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Eyebrow</label>
            <input
              type="text"
              value={form.eyebrow}
              onChange={(e) => setField('eyebrow', e.target.value)}
              placeholder="A BRAND WE LOVE"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="RAPHARCH"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setField('subtitle', e.target.value)}
              placeholder="Fall, in Full Bloom"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image Alt Text</label>
            <input
              type="text"
              value={form.imageAlt}
              onChange={(e) => setField('imageAlt', e.target.value)}
              placeholder="Woman wearing cashmere"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
            placeholder="Effortless silhouettes, refined details, and timeless pieces..."
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none resize-y"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
            <input
              type="text"
              value={form.buttonText}
              onChange={(e) => setField('buttonText', e.target.value)}
              placeholder="SHOP WITH RAPHARCH"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Button Link</label>
            <input
              type="text"
              value={form.buttonLink}
              onChange={(e) => setField('buttonLink', e.target.value)}
              placeholder="/collections/all"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Image *</label>
          {isUploading ? (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <div className="flex flex-col items-center space-y-2">
                <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
                <div className="text-sm text-gray-600">Uploading...</div>
              </div>
            </div>
          ) : form.image ? (
            <div className="relative w-full max-w-md">
              <img
                src={form.image}
                alt="Brand hero preview"
                className="w-full h-64 object-cover rounded-lg border border-gray-200 bg-gray-100"
                crossOrigin="anonymous"
                onError={(e) => {
                  clientLogger.error('Failed to load image:', form.image);
                  e.currentTarget.src = '';
                }}
              />
              <button
                type="button"
                onClick={() => setField('image', '')}
                className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={handleImageUploadClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleImageUploadClick();
              }}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors max-w-md ${
                dragActive ? 'border-[#D4AF37] bg-[#D4AF37]/10' : 'border-gray-300 hover:border-[#D4AF37] bg-white'
              }`}
            >
              <div className="flex flex-col items-center space-y-2">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                  <Upload className="w-6 h-6 text-gray-400" />
                </div>
                <div className="text-sm text-gray-600">
                  <span className="font-medium text-[#D4AF37]">Click to upload</span> or drag and drop
                </div>
                <p className="text-xs text-gray-400">PNG, JPG, GIF up to 10MB</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActive"
              checked={form.isActive}
              onChange={(e) => setField('isActive', e.target.checked)}
              className="mr-2 h-4 w-4 accent-[#D4AF37] checked:bg-[#D4AF37] checked:border-[#D4AF37] focus:ring-[#D4AF37] border-gray-300 rounded"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700">
              Active (visible on website)
            </label>
          </div>
        </div>
      </div>
    </PageTemplate>
  );
}
