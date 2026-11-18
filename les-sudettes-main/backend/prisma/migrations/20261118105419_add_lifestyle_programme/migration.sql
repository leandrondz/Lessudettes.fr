-- AlterEnum
ALTER TYPE "Category" ADD VALUE 'LIFESTYLE';

-- AlterTable
ALTER TABLE "event" ADD COLUMN     "dress_code" TEXT,
ADD COLUMN     "prestataires" TEXT,
ADD COLUMN     "programme" TEXT;
