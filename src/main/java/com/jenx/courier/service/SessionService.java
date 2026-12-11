package com.jenx.courier.service;

import com.jenx.courier.model.AppUser;
import com.jenx.courier.repo.AppUserRepository;
import org.springframework.stereotype.Service;

/** Resolves the signed-in user from an "Authorization: Bearer <token>" header. */
@Service
public class SessionService {
 private final AppUserRepository users;
 public SessionService(AppUserRepository users) { this.users = users; }

 public AppUser resolve(String header) {
  if (header == null || !header.startsWith("Bearer ")) return null;
  String token = header.substring(7).trim();
  if (token.isEmpty()) return null;
  return users.findBySessionToken(token).orElse(null);
 }

 public AppUser requireRole(String header, String role) {
  AppUser u = resolve(header);
  return (u != null && role.equals(u.getRole())) ? u : null;
 }
}
