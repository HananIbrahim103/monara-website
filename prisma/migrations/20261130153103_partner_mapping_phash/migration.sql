-- AlterTable
ALTER TABLE "PartnerCategoryMapping" ADD COLUMN     "occasionSlug" TEXT,
ADD COLUMN     "partnerName" TEXT;

-- AlterTable
ALTER TABLE "ProductImage" ADD COLUMN     "phash" TEXT;
