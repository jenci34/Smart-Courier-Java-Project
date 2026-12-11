package com.jenx.courier.controller;

import com.jenx.courier.model.*;
import com.jenx.courier.repo.*;
import com.jenx.courier.service.PartnerService;
import com.jenx.courier.service.SessionService;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.regex.Pattern;

@RestController @RequestMapping("/api/auth")
public class AuthController {
 private static final Pattern PHONE = Pattern.compile("^\\+?[0-9 ()-]{10,20}$");
 private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
 private static final List<String> VEHICLES = List.of("Two Wheeler", "Three Wheeler", "Four Wheeler", "Van");
 private static final List<String> AVAILABILITY = List.of("AVAILABLE", "ON_DELIVERY", "OFFLINE", "READY_TO_WORK", "BUSY");

 private final AppUserRepository users;
 private final DeliveryPartnerRepository partners;
 private final PasswordEncoder encoder;
 private final ShipmentRepository shipments;
 private final SessionService sessions;
 private final PartnerService partnerService;

 public AuthController(AppUserRepository users, DeliveryPartnerRepository partners, PasswordEncoder encoder,
                       ShipmentRepository shipments, SessionService sessions, PartnerService partnerService) {
  this.users = users; this.partners = partners; this.encoder = encoder;
  this.shipments = shipments; this.sessions = sessions; this.partnerService = partnerService;
 }

 private Map<String, Object> safe(AppUser u) {
  Map<String, Object> m = new LinkedHashMap<>();
  m.put("id", u.getId()); m.put("name", u.getFullName()); m.put("email", u.getEmail());
  m.put("phone", u.getPhone()); m.put("role", u.getRole());
  return m;
 }

 @PostMapping("/register")
 public ResponseEntity<?> register(@RequestBody Map<String, String> b) {
  String role = b.getOrDefault("role", "CUSTOMER").toUpperCase();
  if (!List.of("CUSTOMER", "PARTNER").contains(role))
   return ResponseEntity.badRequest().body(Map.of("message", "Admin accounts are created by the system administrator."));
  String name = b.getOrDefault("fullName", "").trim(), email = b.getOrDefault("email", "").trim().toLowerCase();
  String phone = b.getOrDefault("phone", "").trim(), password = b.getOrDefault("password", "");
  if (name.isBlank() || email.isBlank() || phone.isBlank() || password.length() < 8)
   return ResponseEntity.badRequest().body(Map.of("message", "Enter all details. Password must contain at least 8 characters."));
  if (!EMAIL.matcher(email).matches()) return ResponseEntity.badRequest().body(Map.of("message", "Enter a valid email address."));
  if (!PHONE.matcher(phone).matches()) return ResponseEntity.badRequest().body(Map.of("message", "Enter a valid mobile number."));
  if (users.findByEmailIgnoreCase(email).isPresent())
   return ResponseEntity.status(409).body(Map.of("message", "This email is already registered."));

  AppUser u = new AppUser();
  u.setFullName(name); u.setEmail(email); u.setPhone(phone); u.setRole(role);
  u.setPasswordHash(encoder.encode(password)); u.setSessionToken(UUID.randomUUID().toString());
  users.save(u);
  if (role.equals("PARTNER")) {
   String vehicle = b.getOrDefault("vehicleType", "Two Wheeler");
   if (!VEHICLES.contains(vehicle)) vehicle = "Two Wheeler";
   DeliveryPartner p = new DeliveryPartner();
   p.setUserId(u.getId()); p.setPartnerCode("JXP" + u.getId());
   p.setVehicleType(vehicle); p.setVehicleNumber(b.getOrDefault("vehicleNumber", "").trim());
   p.setServiceArea(b.getOrDefault("serviceArea", "").trim());
   p.setVerificationStatus("PENDING");
   partners.save(p);
  }
  Map<String, Object> out = safe(u); out.put("token", u.getSessionToken());
  return ResponseEntity.status(201).body(out);
 }

 @PostMapping("/login")
 public ResponseEntity<?> login(@RequestBody Map<String, String> b) {
  String loginEmail = b.getOrDefault("email", "").trim();
  AppUser u = users.findByEmailIgnoreCase(loginEmail).orElse(null);
  if (u == null || !encoder.matches(b.getOrDefault("password", ""), u.getPasswordHash()))
   return ResponseEntity.status(401).body(Map.of("message", "Incorrect email or password."));
  String wanted = b.getOrDefault("role", u.getRole()).toUpperCase();
  if (!u.getRole().equals(wanted)) return ResponseEntity.status(403).body(Map.of("message", "This account does not have the selected role."));
  u.setSessionToken(UUID.randomUUID().toString());
  users.save(u);
  Map<String, Object> out = safe(u); out.put("token", u.getSessionToken());
  return ResponseEntity.ok(out);
 }

 @GetMapping("/me")
 public ResponseEntity<?> me(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser u = sessions.resolve(h);
  return u == null ? ResponseEntity.status(401).body(Map.of("message", "Please sign in.")) : ResponseEntity.ok(safe(u));
 }

 @PostMapping("/logout")
 public ResponseEntity<?> logout(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser u = sessions.resolve(h);
  if (u != null) { u.setSessionToken(null); users.save(u); }
  return ResponseEntity.ok(Map.of("message", "Signed out."));
 }

 @GetMapping("/partners")
 public ResponseEntity<?> listPartners(@RequestHeader(value = "Authorization", required = false) String h) {
  if (sessions.requireRole(h, "ADMIN") == null) return ResponseEntity.status(403).body(Map.of("message", "Admin access required."));
  List<Map<String, Object>> list = new ArrayList<>();
  for (DeliveryPartner p : partners.findAll()) list.add(partnerService.view(p));
  return ResponseEntity.ok(list);
 }

 @PatchMapping("/partners/{id}/availability")
 public ResponseEntity<?> availability(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String h, @RequestBody Map<String, String> b) {
  AppUser a = sessions.resolve(h);
  if (a == null || !List.of("ADMIN", "PARTNER").contains(a.getRole()))
   return ResponseEntity.status(403).body(Map.of("message", "Sign in as a partner or admin."));
  DeliveryPartner p = partners.findById(id).orElse(null);
  if (p == null) return ResponseEntity.notFound().build();
  if (a.getRole().equals("PARTNER") && !Objects.equals(a.getId(), p.getUserId()))
   return ResponseEntity.status(403).body(Map.of("message", "Not your partner profile."));
  String v = b.getOrDefault("availability", "AVAILABLE").toUpperCase();
  if (!AVAILABILITY.contains(v)) return ResponseEntity.badRequest().body(Map.of("message", "Invalid availability."));
  // A partner cannot switch to ON_DELIVERY by hand; the system sets it when a delivery is assigned.
  if (a.getRole().equals("PARTNER") && v.equals("ON_DELIVERY"))
   return ResponseEntity.badRequest().body(Map.of("message", "On-delivery status is set automatically when you are assigned a parcel."));
  if (p.getAvailability().equals("ON_DELIVERY") && a.getRole().equals("PARTNER"))
   return ResponseEntity.badRequest().body(Map.of("message", "Finish your current delivery before changing availability."));
  p.setAvailability(v);
  partners.save(p);
  return ResponseEntity.ok(Map.of("partnerId", p.getId(), "availability", v));
 }

 @GetMapping("/my-profile")
 public ResponseEntity<?> myProfile(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser a = sessions.requireRole(h, "PARTNER");
  if (a == null) return ResponseEntity.status(403).body(Map.of("message", "Partner sign in required."));
  DeliveryPartner p = partners.findByUserId(a.getId()).orElse(null);
  if (p == null) return ResponseEntity.notFound().build();
  return ResponseEntity.ok(partnerService.view(p));
 }

 @GetMapping("/my-shipments")
 public ResponseEntity<?> myShipments(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser a = sessions.requireRole(h, "PARTNER");
  if (a == null) return ResponseEntity.status(403).body(Map.of("message", "Partner sign in required."));
  DeliveryPartner p = partners.findByUserId(a.getId()).orElse(null);
  if (p == null) return ResponseEntity.ok(List.of());
  return ResponseEntity.ok(shipments.findByPartnerIdOrderByCreatedAtDesc(p.getId()));
 }

}
