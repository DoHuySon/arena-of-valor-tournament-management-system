package com.g96.base.service;

import java.time.LocalDateTime;

import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.Transaction;
import com.g96.base.model.User;

public interface IPaymentService {
    Transaction createTransaction(TournamentRegistration registration, long amount, LocalDateTime expiredDate,
            User createdBy);
}
