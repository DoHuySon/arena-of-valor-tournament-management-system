package com.g96.base.service.Impl;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;

import com.g96.base.enums.TeamMemberStatus;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.TeamMember;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.User;
import com.g96.base.repository.TeamMemberRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.service.IMailService;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Service
public class MailService implements IMailService {

    private final JavaMailSender mailSender;
    private final SpringTemplateEngine templateEngine;
    private final TournamentRegistrationRepository tournamentRegistrationRepository;
    private final TournamentRepository tournamentRepository;
    private final TeamMemberRepository teamMemberRepository;
    
    @Value("${spring.mail.from}")
    private String mailFrom;

    public MailService(JavaMailSender mailSender, SpringTemplateEngine templateEngine,
                      TournamentRegistrationRepository tournamentRegistrationRepository,
                      TournamentRepository tournamentRepository,
                      TeamMemberRepository teamMemberRepository) {
        this.mailSender = mailSender;
        this.templateEngine = templateEngine;
        this.tournamentRegistrationRepository = tournamentRegistrationRepository;
        this.tournamentRepository = tournamentRepository;
        this.teamMemberRepository = teamMemberRepository;
    }

    /**
     * Send a template email.
     *
     * @param to                the recipient email address
     * @param subject           the email subject
     * @param templateName      the name of the email template
     * @param templateVariables the variables to be replaced in the template
     * @param inlineImages      the inline images to be included in the email
     */
    @Override
    @Async
    public void sendTemplateEmail(String[] to, String subject, String templateName, Map<String, Object> templateVariables,
            Map<String, String> inlineImages) {
        try {
            System.out.println("=== sendTemplateEmail START ===");
            System.out.println("To: " + String.join(", ", to));
            System.out.println("Subject: " + subject);
            System.out.println("Template: " + templateName);
            System.out.println("Variables: " + templateVariables);
            
            Context context = new Context();
            if (templateVariables != null) {
                context.setVariables(templateVariables);
            }
            // Render template thành HTML
            String htmlContent = templateEngine.process(templateName, context);
            System.out.println("HTML content rendered successfully");

            // Tạo MimeMessage
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name());
            helper.setFrom(mailFrom);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true); // true = HTML content
            System.out.println("MimeMessage created successfully");

            // Add inline images if provided
            if (inlineImages != null && !inlineImages.isEmpty()) {
                addInlineImages(helper, inlineImages);
            }

            // Send email
            mailSender.send(message);

            System.out.println("Email sent successfully to: " + String.join(", ", to));
            System.out.println("=== sendTemplateEmail END ===");
        } catch (Exception e) {
            System.err.println("Failed to send email");
            e.printStackTrace();
            throw new RuntimeException(" Failed to send email to " + String.join(", ", to) + ": " + e.getMessage());
        }
    }

    /**
     * Thêm inline images vào email
     */
    private void addInlineImages(MimeMessageHelper helper, Map<String, String> inlineImages)
            throws MessagingException, IOException {

        for (Map.Entry<String, String> entry : inlineImages.entrySet()) {
            String cid = entry.getKey(); // Content ID (dùng trong HTML: <img src="cid:logo">)
            String imagePath = entry.getValue(); // Path đến file image

            try {
                ClassPathResource imageResource = new ClassPathResource(imagePath);
                if (imageResource.exists()) {
                    helper.addInline(cid, imageResource);
                } else {
                    throw new NotFoundException("⚠️ Image not found: " + imagePath);
                }
            } catch (Exception e) {
                throw new RuntimeException("⚠️ Failed to add inline image " + cid + ": " + e.getMessage());
            }
        }

    }

    /**
     * Gửi email đơn giản (chỉ text, không template)
     */
    @Async
    public void sendSimpleEmail(String[] to, String subject, String content) {
        String templateName = "email/simple";
        sendTemplateEmail(to, subject, templateName,
                Map.of("content", content), null);
    }
    @Async
    public void sendPlainTextEmail(String[] to, String subject, String content) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(mailFrom);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(content, false);

            mailSender.send(message);
            System.out.println("Plain text email sent successfully to: " + to);
        } catch (Exception e) {
            System.err.println("Failed to send plain text email to: " + to);
            e.printStackTrace();
            throw new RuntimeException("Failed to send email", e);
        }
    }
    /**
     * Gửi email nhắc nhở thanh toán lệ phí giải đấu
     */
    @Override
    @Async
    public void sendPaymentReminder(Long tournamentRegistrationId, Long tournamentId) {
        System.out.println("=== START sendPaymentReminder ===");
        System.out.println("Tournament Registration ID: " + tournamentRegistrationId);
        System.out.println("Tournament ID: " + tournamentId);
        
        try {
            // Lấy thông tin đăng ký (với team và creator đã được fetch)
            TournamentRegistration registration = tournamentRegistrationRepository.findByIdWithTeamAndCreator(tournamentRegistrationId)
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy đăng ký tham gia"));
            System.out.println("Found registration: " + registration.getId());

            // Lấy thông tin tournament
            Tournament tournament = tournamentRepository.findById(tournamentId)
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy giải đấu"));
            System.out.println("Found tournament: " + tournament.getTitle());

            // Lấy thông tin team
            if (registration.getTeam() == null) {
                System.out.println("ERROR: Registration team is null");
                throw new NotFoundException("Không tìm thấy thông tin đội");
            }
            System.out.println("Found team: " + registration.getTeam().getName());

            // Lấy tất cả thành viên ACTIVE trong team
            List<TeamMember> activeMembers = teamMemberRepository.findAllByTeamAndStatus(
                registration.getTeam(), 
                TeamMemberStatus.ACTIVE
            );
            
            if (activeMembers == null || activeMembers.isEmpty()) {
                System.out.println("ERROR: No active members found in team");
                throw new NotFoundException("Không tìm thấy thành viên nào trong đội");
            }
            
            System.out.println("Found " + activeMembers.size() + " active members");

            // Lấy danh sách email của tất cả thành viên
            List<String> memberEmails = activeMembers.stream()
                .map(member -> member.getUser().getEmail())
                .filter(email -> email != null && !email.isEmpty())
                .collect(Collectors.toList());

            if (memberEmails.isEmpty()) {
                System.out.println("ERROR: No valid emails found");
                throw new NotFoundException("Không có thành viên nào có email");
            }

            System.out.println("Valid emails found: " + memberEmails.size());
            System.out.println("Emails: " + String.join(", ", memberEmails));

            // Format số tiền
            NumberFormat formatter = NumberFormat.getInstance(new Locale("vi", "VN"));
            String formattedFee = formatter.format(registration.getRegistrationFee());
            System.out.println("Registration fee: " + formattedFee);

            // Format ngày đóng đăng ký
            DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
            String closingDate = tournament.getRegistrationCloseDate().format(dateFormatter);
            System.out.println("Closing date: " + closingDate);

            // Gửi email cho từng thành viên
            for (TeamMember member : activeMembers) {
                User user = member.getUser();
                String email = user.getEmail();
                
                if (email == null || email.isEmpty()) {
                    System.out.println("Skipping member without email: " + user.getName());
                    continue;
                }

                // Tạo nội dung email
                Map<String, Object> variables = Map.of(
                    "leaderName", user.getName() != null ? user.getName() : user.getUsername(),
                    "teamName", registration.getTeamName(),
                    "tournamentTitle", tournament.getTitle(),
                    "registrationFee", formattedFee,
                    "closingDate", closingDate
                );

                // Gửi email
                String subject = "[Nhắc nhở] Thanh toán lệ phí giải đấu " + tournament.getTitle();
                System.out.println("Sending email to: " + email + " (" + user.getName() + ")");
                
                sendTemplateEmail(
                    new String[] { email },
                    subject,
                    "email/payment-reminder",
                    variables,
                    null
                );
            }
            
            System.out.println("=== All emails sent successfully ===");
        } catch (Exception e) {
            System.err.println("=== ERROR in sendPaymentReminder ===");
            e.printStackTrace();
            throw e;
        }
    }

}
