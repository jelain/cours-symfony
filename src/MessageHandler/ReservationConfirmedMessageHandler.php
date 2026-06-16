<?php

declare(strict_types=1);

namespace App\MessageHandler;

use App\Message\ReservationConfirmedMessage;
use App\Repository\ReservationRepository;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;
use Symfony\Component\Mime\Email;

#[AsMessageHandler]
final class ReservationConfirmedMessageHandler
{
    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly ReservationRepository $reservationRepository,
    ) {}

    public function __invoke(ReservationConfirmedMessage $message): void
    {
        $reservation = $this->reservationRepository->find($message->reservationId);
        if ($reservation === null) {
            return;
        }

        $guest = $reservation->getGuest();
        if ($guest === null) {
            return;
        }

        $subject = 'Confirmation de votre réservation';
        $body = sprintf(
            '<p>Bonjour,</p><p>Votre réservation du <strong>%s</strong> au <strong>%s</strong> est confirmée. Bon séjour !</p>',
            $reservation->getCheckinDate()?->format('d/m/Y'),
            $reservation->getCheckoutDate()?->format('d/m/Y'),
        );

        $this->mailer->send(
            (new Email())
                ->from('noreply@staybook.com')
                ->to($guest->getEmail())
                ->subject($subject)
                ->html($body)
        );
    }
}
