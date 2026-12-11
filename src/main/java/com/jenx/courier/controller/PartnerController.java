package com.jenx.courier.controller;

import com.jenx.courier.model.*;
import com.jenx.courier.repo.*;
import com.jenx.courier.service.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** Delivery partner workspace: dashboard, profile editing and verification document uploads. */
@RestController @RequestMapping("/api/partner")
public class PartnerController {
 private static final Pattern PHONE = Pattern.compile("^\\+?[0-9 ()-]{10,20}$");
 private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
 private static final List<String> VEHICLES = List.of("Two Wheeler", "Three Wheeler", "Four Wheeler", "Van");

 private final SessionService sessions;
 private final AppUserRepository users;
 private final DeliveryPartnerRepository partners;
 private final ShipmentRepository shipments;
 private final PartnerService partnerService;
 private final FileStorageService files;
 private final java.math.BigDecimal share;

 public PartnerController(SessionService sessions, AppUserRepository users, DeliveryPartnerRepository partners,
                          ShipmentRepository shipments, PartnerService partnerService, FileStorageService files,
                          ShipmentService shipmentService) {
  this.sessions = sessions; this.users = users; this.partners = partners; this.shipments = shipments;
  this.partnerService = partnerService; this.files = files; this.share = shipmentService.partnerShare();
 }

 private ResponseEntity<?> error(String msg) { return ResponseEntity.badRequest().body(Map.of("message", msg)); }

 private DeliveryPartner partnerFor(AppUser a) { return partners.findByUserId(a.getId()).orElse(null); }

 @GetMapping("/dashboard")
 public ResponseEntity<?> dashboard(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser a = sessions.requireRole(h, "PARTNER");
  if (a == null) return ResponseEntity.status(403).body(Map.of("message", "Partner sign in required."));
  DeliveryPartner p = partnerFor(a);
  if (p == null) return ResponseEntity.notFound().build();

  List<Shipment> history = shipments.findByPartnerIdOrderByCreatedAtDesc(p.getId());
  List<Shipment> assigned = history.stream().filter(s -> !s.getStatus().equals("DELIVERED") && !s.getStatus().equals("CANCELLED")).collect(Collectors.toList());
  List<Shipment> completed = history.stream().filter(s -> s.getStatus().equals("DELIVERED")).collect(Collectors.toList());

  BigDecimal total = sum(completed, Shipment::getPartnerPayout);
  BigDecimal paid = sum(completed.stream().filter(s -> s.getPayoutStatus().equals("PAID")).collect(Collectors.toList()), Shipment::getPartnerPayout);
  BigDecimal pending = total.subtract(paid);
  var monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
  BigDecimal thisMonth = sum(completed.stream().filter(s -> s.getDeliveredAt() != null && !s.getDeliveredAt().isBefore(monthStart)).collect(Collectors.toList()), Shipment::getPartnerPayout);

  Map<String, Object> totals = new LinkedHashMap<>();
  totals.put("assignedCount", assigned.size());
  totals.put("completedCount", completed.size());
  totals.put("totalEarnings", total);
  totals.put("paidEarnings", paid);
  totals.put("pendingPayments", pending);
  totals.put("thisMonthEarnings", thisMonth);
  totals.put("expectedMonthlyEarnings", p.getExpectedMonthlyEarnings());
  totals.put("partnerSharePercent", share.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP));

  Map<String, Object> out = new LinkedHashMap<>();
  out.put("profile", partnerService.view(p));
  out.put("assigned", assigned);
  out.put("completed", completed);
  out.put("history", history);
  out.put("totals", totals);
  return ResponseEntity.ok(out);
 }

 @PutMapping("/profile")
 public ResponseEntity<?> updateProfile(@RequestHeader(value = "Authorization", required = false) String h, @RequestBody Map<String, Object> body) {
  AppUser a = sessions.requireRole(h, "PARTNER");
  if (a == null) return ResponseEntity.status(403).body(Map.of("message", "Partner sign in required."));
  DeliveryPartner p = partnerFor(a);
  if (p == null) return ResponseEntity.notFound().build();

  String fullName = str(body, "fullName"), phone = str(body, "phone"), email = str(body, "email").toLowerCase();
  if (fullName.isBlank() || fullName.length() > 120) return error("Enter your full name.");
  if (!PHONE.matcher(phone).matches()) return error("Enter a valid mobile number.");
  if (!EMAIL.matcher(email).matches()) return error("Enter a valid email address.");
  AppUser other = users.findByEmailIgnoreCase(email).orElse(null);
  if (other != null && !other.getId().equals(a.getId())) return ResponseEntity.status(409).body(Map.of("message", "This email is already registered."));
  String vehicle = str(body, "vehicleType");
  if (!VEHICLES.contains(vehicle)) return error("Choose a valid vehicle type.");
  BigDecimal expected = null;
  String expectedRaw = str(body, "expectedMonthlyEarnings");
  if (!expectedRaw.isBlank()) {
   try { expected = new BigDecimal(expectedRaw).setScale(2, RoundingMode.HALF_UP); }
   catch (NumberFormatException e) { return error("Expected monthly earnings must be a number."); }
   if (expected.signum() < 0 || expected.compareTo(BigDecimal.valueOf(10_000_000)) > 0) return error("Expected monthly earnings must be between 0 and 1,00,00,000.");
  }

  a.setFullName(fullName); a.setPhone(phone); a.setEmail(email);
  users.save(a);
  p.setVehicleType(vehicle);
  p.setVehicleNumber(truncate(str(body, "vehicleNumber"), 30));
  p.setServiceArea(truncate(str(body, "serviceArea"), 120));
  p.setExpectedMonthlyEarnings(expected);
  partners.save(p);
  return ResponseEntity.ok(partnerService.view(p));
 }

 @PostMapping(value = "/documents/{type}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
 public ResponseEntity<?> uploadDocument(@PathVariable String type,
                                         @RequestHeader(value = "Authorization", required = false) String h,
                                         @RequestPart("file") MultipartFile file) {
  AppUser a = sessions.requireRole(h, "PARTNER");
  if (a == null) return ResponseEntity.status(403).body(Map.of("message", "Partner sign in required."));
  DeliveryPartner p = partnerFor(a);
  if (p == null) return ResponseEntity.notFound().build();
  String kind = PartnerService.normaliseKind(type);
  if (kind == null) return error("Unknown document type.");
  try {
   boolean isPhoto = kind.equals("PHOTO");
   String rel = files.storePrivate(file, "partner-" + p.getId(), !isPhoto);
   switch (kind) {
    case "PHOTO" -> { files.deletePrivate(p.getProfilePhotoPath()); p.setProfilePhotoPath(rel); }
    case "IDENTITY" -> { files.deletePrivate(p.getIdentityProofPath()); p.setIdentityProofPath(rel); p.setVerificationStatus("PENDING"); }
    default -> { files.deletePrivate(p.getWorkVerificationPath()); p.setWorkVerificationPath(rel); p.setVerificationStatus("PENDING"); }
   }
   partners.save(p);
   return ResponseEntity.ok(partnerService.view(p));
  } catch (IllegalArgumentException | IllegalStateException e) {
   return error(e.getMessage());
  }
 }

 @GetMapping("/documents/{type}")
 public ResponseEntity<?> myDocument(@PathVariable String type, @RequestHeader(value = "Authorization", required = false) String h) {
  AppUser a = sessions.requireRole(h, "PARTNER");
  if (a == null) return ResponseEntity.status(403).body(Map.of("message", "Partner sign in required."));
  DeliveryPartner p = partnerFor(a);
  String kind = PartnerService.normaliseKind(type);
  if (p == null || kind == null) return ResponseEntity.notFound().build();
  return partnerService.documentResponse(p, kind);
 }

 private static String str(Map<String, Object> b, String key) {
  Object v = b.get(key);
  return v == null ? "" : String.valueOf(v).trim();
 }
 private static String truncate(String v, int max) { return v.length() > max ? v.substring(0, max) : v; }

 private static BigDecimal sum(List<Shipment> list, Function<Shipment, BigDecimal> f) {
  return list.stream().map(f).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
 }
}
