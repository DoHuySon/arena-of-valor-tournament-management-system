package com.g96.base.util;

import org.springframework.context.ApplicationEvent;

public class Events {
  public static class TournamentCancelledEvent extends ApplicationEvent {
        private final Long tournamentId;

        public TournamentCancelledEvent(Object source, Long tournamentId) {
            super(source);
            this.tournamentId = tournamentId;
        }

        public Long getTournamentId() {
            return tournamentId;
        }
    }

    public static class RefundRequestedEvent extends ApplicationEvent {
        private final Long registrationId;
        private final long amountToRefund;
        private final String reason;

        public RefundRequestedEvent(Object source, Long registrationId, long amountToRefund, String reason) {
            super(source);
            this.registrationId = registrationId;
            this.amountToRefund = amountToRefund;
            this.reason = reason;
        }

        public Long getRegistrationId() {
            return registrationId;
        }

        public long getAmountToRefund() {
            return amountToRefund;
        }

        public String getReason() {
            return reason;
        }
    }
}