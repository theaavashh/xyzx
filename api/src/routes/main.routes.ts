import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middlewares/auth.js';
import { healthCheck } from '../controllers/health.controller.js';
import aboutRoutes from './about.routes.js';
import analyticsRoutes from './analytics.routes.js';
import authRoutes from './auth.routes.js';
import bannerRoutes from './banner.routes.di.js';
import cartRoutes from './cart.routes.di.js';
import categoryRoutes from './category.routes.di.js';
import categoryGridRoutes from './category-grid.routes.js';
import categoryCardRoutes from './category-card.routes.js';
import brandHeroRoutes from './brand-hero.routes.js';
import contentRoutes from './content.routes.js';
import dualCardSectionRoutes from './dual-card-section.routes.js';
import editorialSectionRoutes from './editorial-section.routes.js';
import featuredSectionRoutes from './featured-section.routes.js';
import salesBannerRoutes from './sales-banner.routes.js';
import followSectionRoutes from './follow-section.routes.js';
import footerCatalogRoutes from './footer-catalog.routes.js';
import footerSectionRoutes from './footer-section.routes.js';
import heroBannerRoutes from './hero-banner.routes.js';
import heroSlideRoutes from './hero-slide.routes.di.js';
import imageGridRoutes from './image-grid.routes.js';
import inventoryRoutes from './inventory.routes.di.js';
import jsonLdRoutes from './json-ld.routes.js';
import navigationRoutes from './navigation.routes.js';
import orderRoutes from './order.routes.di.js';
import paymentRoutes from './payment.routes.js';
import productRoutes from './product.routes.di.js';
import rewardRoutes from './reward.routes.js';
import seoRoutes from './seo.routes.js';
import settingsRoutes from './settings.routes.js';
import staffRoutes from './staff.routes.js';
import uploadRoutes from './upload.routes.js';
import userRoutes from './user.routes.di.js';
import userRewardRoutes from './userReward.routes.js';
import colorThemeRoutes from './color-theme.routes.js';
import deliveryRoutes from './delivery.routes.di.js';
import notificationRoutes from './notification.routes.di.js';
import posRoutes from './pos.routes.js';
import addressRoutes from './address.routes.js';
import publicUserRoutes from './public-user.routes.js';
import couponRoutes from './coupon.routes.di.js';
import faqRoutes from './faq.routes.di.js';
import shippingRoutes from './shipping.routes.di.js';
import storeRoutes from './store.routes.di.js';
import storeLocationRoutes from './store-location.routes';
import contactRoutes from './contact.routes';
import turnstileRoutes from './turnstile.routes';
import contactPageRoutes from './contact-page.routes';
import attributeOptionRoutes from './attribute-option.routes';
import promotionalBannerRoutes from './promotional-banner.routes';
import featureConfigRoutes from './feature-config.routes';
import threeImageGridRoutes from './three-image-grid.routes';
import categoryTileGridRoutes from './category-tile-grid.routes';
import shortDescriptionRoutes from './short-description.routes';
import womenItemsRoutes from './women-items.routes';
import webhookRoutes from './webhook.routes';
import squareRoutes from './square.routes';

const router: Router = Router();

router.get('/health', healthCheck);

// Public routes (no auth required)
router.use('/auth', authRoutes);
router.use('/users', publicUserRoutes);
router.use('/content', contentRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/user-rewards', userRewardRoutes);
router.use('/orders', orderRoutes);
router.use('/cart', cartRoutes);
router.use('/faqs', faqRoutes);
router.use('/contact', contactRoutes);
router.use('/turnstile', turnstileRoutes);
router.use('/attribute-options', attributeOptionRoutes);

// Public read-only routes for storefront
router.use('/public/about', aboutRoutes);
router.use('/public/banners', bannerRoutes);
router.use('/public/hero-slides', heroSlideRoutes);
router.use('/public/hero-banners', heroBannerRoutes);
router.use('/public/image-grid', imageGridRoutes);
router.use('/shipping', shippingRoutes);
router.use('/store-section', storeRoutes);
router.use('/public/contact-page', contactPageRoutes);
router.use('/public/store-locations', storeLocationRoutes);
router.use('/public/featured-sections', featuredSectionRoutes);
router.use('/public/category-grid', categoryGridRoutes);
router.use('/public/category-cards', categoryCardRoutes);
router.use('/public/brand-hero', brandHeroRoutes);
router.use('/public/navigation', navigationRoutes);
router.use('/public/footer-catalog', footerCatalogRoutes);
router.use('/public/footer-section', footerSectionRoutes);
router.use('/public/follow-section', followSectionRoutes);
router.use('/public/editorial-sections', editorialSectionRoutes);
router.use('/public/sales-banners', salesBannerRoutes);
router.use('/public/dual-card-sections', dualCardSectionRoutes);
router.use('/public/coupons', couponRoutes);
router.use('/public/promotional-banners', promotionalBannerRoutes);
router.use('/public/feature-configs', featureConfigRoutes);
router.use('/public/three-image-grid', threeImageGridRoutes);
router.use('/public/category-tile-grid', categoryTileGridRoutes);

// Protected routes (require authentication)
const authMiddleware = [authenticateToken];
const adminMiddleware = [authenticateToken, requireAdmin];

router.use('/staff', ...adminMiddleware, staffRoutes);
router.use('/upload', ...adminMiddleware, uploadRoutes);
router.use('/analytics', ...authMiddleware, analyticsRoutes);
router.use('/rewards', ...adminMiddleware, rewardRoutes);
router.use('/payments', paymentRoutes);

// Inbound payment/inventory webhooks. Authenticated by HMAC signature, not by
// a session, so they sit outside the auth middleware chains below.
router.use('/webhooks', webhookRoutes);
router.use('/json-ld', jsonLdRoutes);
router.use('/notifications', ...authMiddleware, notificationRoutes);
router.use('/deliveries', ...authMiddleware, deliveryRoutes);
router.use('/user/addresses', addressRoutes);

// Admin-managed routes (require admin auth)
router.use('/about', ...adminMiddleware, aboutRoutes);
router.use('/inventory', ...adminMiddleware, inventoryRoutes);
router.use('/square', ...adminMiddleware, squareRoutes);
router.use('/banners', ...adminMiddleware, bannerRoutes);
router.use('/hero-slides', ...adminMiddleware, heroSlideRoutes);
router.use('/hero-banners', ...adminMiddleware, heroBannerRoutes);
router.use('/image-grid', ...adminMiddleware, imageGridRoutes);
router.use('/category-grid', ...adminMiddleware, categoryGridRoutes);
router.use('/category-cards', ...adminMiddleware, categoryCardRoutes);
router.use('/brand-hero', ...adminMiddleware, brandHeroRoutes);
router.use('/navigation', ...adminMiddleware, navigationRoutes);
router.use('/footer-catalog', ...adminMiddleware, footerCatalogRoutes);
router.use('/footer-section', ...adminMiddleware, footerSectionRoutes);
router.use('/follow-section', ...adminMiddleware, followSectionRoutes);
router.use('/featured-sections', ...adminMiddleware, featuredSectionRoutes);
router.use('/sales-banners', ...adminMiddleware, salesBannerRoutes);
router.use('/editorial-sections', ...adminMiddleware, editorialSectionRoutes);
router.use('/dual-card-sections', ...adminMiddleware, dualCardSectionRoutes);
router.use('/users', ...authMiddleware, userRoutes);
router.use('/color-theme', ...adminMiddleware, colorThemeRoutes);
router.use('/settings', ...authMiddleware, settingsRoutes);
router.use('/contact-page', ...adminMiddleware, contactPageRoutes);
router.use('/store-locations', ...adminMiddleware, storeLocationRoutes);
router.use('/seo', ...authMiddleware, seoRoutes);
router.use('/pos', ...adminMiddleware, posRoutes);
router.use('/coupons', ...adminMiddleware, couponRoutes);
router.use('/promotional-banners', ...adminMiddleware, promotionalBannerRoutes);
router.use('/feature-configs', ...adminMiddleware, featureConfigRoutes);
router.use('/three-image-grid', ...adminMiddleware, threeImageGridRoutes);
router.use('/category-tile-grid', ...adminMiddleware, categoryTileGridRoutes);
router.use('/short-description', shortDescriptionRoutes);
router.use('/women-items', womenItemsRoutes);

export default router;
