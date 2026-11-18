-- CreateTable
CREATE TABLE "waitlist" (
    "id_waitlist" SERIAL NOT NULL,
    "id_event" INTEGER NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waitlist_pkey" PRIMARY KEY ("id_waitlist")
);

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_id_event_email_key" ON "waitlist"("id_event", "email");

-- AddForeignKey
ALTER TABLE "waitlist" ADD CONSTRAINT "waitlist_id_event_fkey" FOREIGN KEY ("id_event") REFERENCES "event"("id_event") ON DELETE CASCADE ON UPDATE CASCADE;
