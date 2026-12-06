-- AlterEnum
BEGIN;
CREATE TYPE "ProductSource_new" AS ENUM ('monarch');
ALTER TABLE "Product" ALTER COLUMN "source" DROP DEFAULT;
ALTER TABLE "Product" ALTER COLUMN "source" TYPE "ProductSource_new" USING ("source"::text::"ProductSource_new");
ALTER TABLE "OrderItem" ALTER COLUMN "source" TYPE "ProductSource_new" USING ("source"::text::"ProductSource_new");
ALTER TYPE "ProductSource" RENAME TO "ProductSource_old";
ALTER TYPE "ProductSource_new" RENAME TO "ProductSource";
DROP TYPE "ProductSource_old";
ALTER TABLE "Product" ALTER COLUMN "source" SET DEFAULT 'monarch';
COMMIT;

-- DropForeignKey
ALTER TABLE "Product" DROP CONSTRAINT "Product_partnerSourceId_fkey";

-- DropForeignKey
ALTER TABLE "PartnerSyncRun" DROP CONSTRAINT "PartnerSyncRun_sourceId_fkey";

-- DropForeignKey
ALTER TABLE "PartnerProductChange" DROP CONSTRAINT "PartnerProductChange_runId_fkey";

-- DropForeignKey
ALTER TABLE "PartnerProductChange" DROP CONSTRAINT "PartnerProductChange_productId_fkey";

-- DropForeignKey
ALTER TABLE "PartnerCategoryMapping" DROP CONSTRAINT "PartnerCategoryMapping_sourceId_fkey";

-- DropForeignKey
ALTER TABLE "PartnerCategoryMapping" DROP CONSTRAINT "PartnerCategoryMapping_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "PartnerMarkupRule" DROP CONSTRAINT "PartnerMarkupRule_sourceId_fkey";

-- DropIndex
DROP INDEX "Product_partnerSourceId_partnerProductId_key";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "partnerLastSyncedAt",
DROP COLUMN "partnerPriceFils",
DROP COLUMN "partnerProductId",
DROP COLUMN "partnerRemovedAt",
DROP COLUMN "partnerSourceId",
DROP COLUMN "partnerUrl";

-- AlterTable
ALTER TABLE "ProductVariant" DROP COLUMN "partnerVariantId";

-- DropTable
DROP TABLE "PartnerSource";

-- DropTable
DROP TABLE "PartnerSyncRun";

-- DropTable
DROP TABLE "PartnerProductChange";

-- DropTable
DROP TABLE "PartnerCategoryMapping";

-- DropTable
DROP TABLE "PartnerMarkupRule";

