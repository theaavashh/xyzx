-- AlterTable
ALTER TABLE `order_items` ADD COLUMN `variantId` VARCHAR(191) NULL,
ADD COLUMN `size` VARCHAR(191) NULL,
ADD COLUMN `color` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `order_items_variantId_idx` ON `order_items`(`variantId`);
