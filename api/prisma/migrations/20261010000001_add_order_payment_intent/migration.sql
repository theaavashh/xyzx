-- AlterTable
ALTER TABLE `orders` ADD COLUMN `stripePaymentIntentId` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `orders_stripePaymentIntentId_key` ON `orders`(`stripePaymentIntentId`);
