-- AlterTable
ALTER TABLE "contact_message" ADD COLUMN     "replied_at" TIMESTAMP(3),
ADD COLUMN     "reply" TEXT;

-- AlterTable
ALTER TABLE "waitlist" ADD COLUMN     "notified_at" TIMESTAMP(3);
