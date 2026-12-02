-- Annulation d'un événement et remboursement d'une réservation
ALTER TYPE "EventStatus" ADD VALUE 'CANCELLED';
ALTER TYPE "ReservationStatus" ADD VALUE 'REFUNDED';
