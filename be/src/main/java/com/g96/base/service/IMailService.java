package com.g96.base.service;

import java.util.Map;

public interface IMailService {
    void sendTemplateEmail(String[] to, String subject, String templateName, Map<String, Object> templateVariables,
            Map<String, String> inlineImages);
    void sendSimpleEmail(String[] to, String subject, String body);
    void sendPlainTextEmail(String[] to, String subject, String body);
    void sendPaymentReminder(Long tournamentRegistrationId, Long tournamentId);
}
