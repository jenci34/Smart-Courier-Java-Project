package com.jenx.courier.config;

import com.jenx.courier.model.AppUser;
import com.jenx.courier.repo.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.security.SecureRandom;

/**
 * Creates the initial administrator. To reset an existing administrator password,
 * set JENX_ADMIN_RESET=true and JENX_ADMIN_PASSWORD to the new password for one
 * startup only, then remove JENX_ADMIN_RESET (or set it to false).
 */
@Configuration
public class AdminBootstrap {
 private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
 private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";

 @Bean
 CommandLineRunner seedAdmin(AppUserRepository users, PasswordEncoder encoder,
                             @Value("${jenx.admin.email:admin@jenx.local}") String email,
                             @Value("${jenx.admin.password:}") String configuredPassword,
                             @Value("${jenx.admin.reset:false}") boolean resetExisting) {
  return args -> {
   AppUser existing = users.findByEmailIgnoreCase(email).orElse(null);

   if (existing != null) {
    if (!"ADMIN".equals(existing.getRole())) {
     throw new IllegalStateException("Configured JENX admin email belongs to a non-admin account. Choose a different JENX_ADMIN_EMAIL.");
    }
    if (resetExisting) {
     if (configuredPassword == null || configuredPassword.length() < 12) {
      throw new IllegalStateException("For an admin reset, set JENX_ADMIN_PASSWORD to at least 12 characters.");
     }
     existing.setPasswordHash(encoder.encode(configuredPassword));
     existing.setSessionToken(null);
     users.save(existing);
     log.warn("JENX administrator password was reset for {}. Remove JENX_ADMIN_RESET=true before the next restart.", email);
    }
    return;
   }

   String password = configuredPassword;
   boolean generated = password == null || password.isBlank();
   if (generated) password = randomPassword(20);
   AppUser a = new AppUser();
   a.setFullName("JENX Administrator");
   a.setEmail(email);
   a.setPhone("0000000000");
   a.setRole("ADMIN");
   a.setPasswordHash(encoder.encode(password));
   users.save(a);
   if (generated) {
    System.out.println("==============================================================");
    System.out.println(" JENX admin created: " + email);
    System.out.println(" Generated password (shown once): " + password);
    System.out.println("==============================================================");
   } else {
    log.info("JENX admin account created for {}", email);
   }
  };
 }

 private static String randomPassword(int length) {
  SecureRandom rnd = new SecureRandom();
  StringBuilder sb = new StringBuilder();
  for (int i = 0; i < length; i++) sb.append(CHARS.charAt(rnd.nextInt(CHARS.length())));
  return sb.toString();
 }
}
