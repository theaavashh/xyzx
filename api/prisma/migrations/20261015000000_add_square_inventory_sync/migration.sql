-- AlterTable
-- Square Catalog mapping so inventory events and outbound stock pushes can
-- be resolved against a local product or variant.
ALTER TABLE `products` ADD COLUMN `squareItemId` VARCHAR(191) NULL,
ADD COLUMN `squareItemVariationId` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `products_squareItemId_key` ON `products`(`squareItemId`);

-- CreateIndex
CREATE UNIQUE INDEX `products_squareItemVariationId_key` ON `products`(`squareItemVariationId`);

-- AlterTable
ALTER TABLE `product_variants` ADD COLUMN `squareItemVariationId` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `product_variants_squareItemVariationId_key` ON `product_variants`(`squareItemVariationId`);

-- CreateTable
-- Idempotency ledger for inbound Square/Stripe webhook deliveries.
CREATE TABLE `webhook_events` (
    `id` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `status` ENUM('PROCESSING', 'PROCESSED', 'IGNORED', 'FAILED') NOT NULL DEFAULT 'PROCESSING',
    `payload` JSON NULL,
    `error` TEXT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `webhook_events_provider_status_idx`(`provider`, `status`),
    INDEX `webhook_events_status_createdAt_idx`(`status`, `createdAt` DESC),
    INDEX `webhook_events_createdAt_idx`(`createdAt` DESC),
    UNIQUE INDEX `webhook_events_provider_eventId_key`(`provider`, `eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
