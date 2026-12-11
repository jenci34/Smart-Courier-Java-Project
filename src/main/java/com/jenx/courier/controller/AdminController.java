package com.jenx.courier.controller;

import com.jenx.courier.model.*;
import com.jenx.courier.repo.*;
import com.jenx.courier.service.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Admin-only operations: partner verification, documents, payouts and analytics. */
@RestController @RequestMapping("/api/admin")
public class AdminController {
 private final SessionService sessions;
 private final DeliveryPartnerRepository partners;
 private final ShipmentRepository shipments;
 private final PartnerService partnerService;

 public AdminController(SessionService sessions, DeliveryPartnerRepository partners, ShipmentRepository shipments, PartnerService partnerService) {
  this.sessions = sessions; this.partners = partners; this.shipments = shipments; this.partnerService = partnerService;
 }

 private boolean isAdmin(String h) { return sessions.requireRole(h, "ADMIN") != null; }
 private static ResponseEntity<?> denied() { return ResponseEntity.status(403).body(Map.of("message", "Admin access required.")); }
 private static ResponseEntity<?> error(String m) { return ResponseEntity.badRequest().body(Map.of("message", m)); }

 @GetMapping("/partners/{id}")
 public ResponseEntity<?> partnerDetails(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String h) {
  if (!isAdmin(h)) return denied();
  DeliveryPartner p = partners.findById(id).orElse(null);
  if (p == null) return ResponseEntity.notFound().build();
  List<Shipment> jobs = shipments.findByPartnerIdOrderByCreatedAtDesc(p.getId());
  BigDecimal earned = jobs.stream().filter(s -> s.getStatus().equals("DELIVERED")).map(Shipment::getPartnerPayout)
    .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
  Map<String, Object> out = new LinkedHashMap<>(partnerService.view(p));
  out.put("assignments", jobs);
  out.put("totalEarnings", earned);
  return ResponseEntity.ok(out);
 }

 @PatchMapping("/partners/{id}/verification")
 public ResponseEntity<?> setVerification(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String h, @RequestBody Map<String, String> body) {
  if (!isAdmin(h)) return denied();
  DeliveryPartner p = partners.findById(id).orElse(null);
  if (p == null) return ResponseEntity.notFound().build();
  String status = body.getOrDefault("status", "").trim().toUpperCase();
  if (!List.of("APPROVED", "REJECTED", "PENDING").contains(status)) return error("Choose APPROVED, REJECTED or PENDING.");
  String note = body.getOrDefault("note", "").trim();
  if (status.equals("REJECTED") && note.isBlank()) return error("Add a reason so the partner knows what to correct.");
  if (status.equals("APPROVED") && (p.getIdentityProofPath() == null || p.getWorkVerificationPath() == null))
   return error("Identity proof and work verification documents must be uploaded before approval.");
  p.setVerificationStatus(status);
  p.setVerificationNote(note.length() > 255 ? note.substring(0, 255) : note);
  partners.save(p);
  return ResponseEntity.ok(partnerService.view(p));
 }

 @GetMapping("/partners/{id}/documents/{type}")
 public ResponseEntity<?> partnerDocument(@PathVariable Long id, @PathVariable String type, @RequestHeader(value = "Authorization", required = false) String h) {
  if (!isAdmin(h)) return denied();
  DeliveryPartner p = partners.findById(id).orElse(null);
  String kind = PartnerService.normaliseKind(type);
  if (p == null || kind == null) return ResponseEntity.notFound().build();
  return partnerService.documentResponse(p, kind);
 }

 @PatchMapping("/shipments/{id}/payout")
 public ResponseEntity<?> setPayout(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String h, @RequestBody Map<String, String> body) {
  if (!isAdmin(h)) return denied();
  Shipment s = shipments.findById(id).orElse(null);
  if (s == null) return ResponseEntity.notFound().build();
  if (!s.getStatus().equals("DELIVERED") || s.getPartnerId() == null) return error("Only delivered, partner-completed shipments have payouts.");
  String status = body.getOrDefault("status", "").trim().toUpperCase();
  if (!List.of("PAID", "PENDING").contains(status)) return error("Choose PAID or PENDING.");
  s.setPayoutStatus(status);
  shipments.save(s);
  return ResponseEntity.ok(s);
 }

 @GetMapping("/analytics")
 public ResponseEntity<?> analytics(@RequestHeader(value = "Authorization", required = false) String h) {
  if (!isAdmin(h)) return denied();
  List<Shipment> all = shipments.findAll();
  List<DeliveryPartner> allPartners = partners.findAll();

  Map<String, Object> out = new LinkedHashMap<>();
  out.put("totalShipments", all.size());
  out.put("statusBreakdown", countBy(all, Shipment::getStatus));
  out.put("materialBreakdown", countBy(all, Shipment::getMaterial));
  out.put("expressShipments", all.stream().filter(s -> "EXPRESS".equals(s.getDeliveryType())).count());
  out.put("fragileShipments", all.stream().filter(Shipment::isFragile).count());
  out.put("revenue", sum(all.stream().filter(s -> !s.getStatus().equals("CANCELLED")).collect(Collectors.toList()), Shipment::getAmount));
  out.put("averageWeightKg", avg(all.stream().map(Shipment::getWeightKg).collect(Collectors.toList())));
  out.put("bookingsLast7Days", lastSevenDays(all));

  Map<String, Object> pay = new LinkedHashMap<>();
  List<Shipment> delivered = all.stream().filter(s -> s.getStatus().equals("DELIVERED")).collect(Collectors.toList());
  pay.put("partnerPayoutsTotal", sum(delivered, Shipment::getPartnerPayout));
  pay.put("paid", sum(delivered.stream().filter(s -> s.getPayoutStatus().equals("PAID")).collect(Collectors.toList()), Shipment::getPartnerPayout));
  pay.put("pending", sum(delivered.stream().filter(s -> !s.getPayoutStatus().equals("PAID")).collect(Collectors.toList()), Shipment::getPartnerPayout));
  out.put("payouts", pay);

  Map<String, Object> pt = new LinkedHashMap<>();
  pt.put("total", allPartners.size());
  pt.put("verificationBreakdown", countBy(allPartners, DeliveryPartner::getVerificationStatus));
  pt.put("availabilityBreakdown", countBy(allPartners, DeliveryPartner::getAvailability));
  out.put("partners", pt);
  return ResponseEntity.ok(out);
 }

 private static <T> Map<String, Long> countBy(List<T> list, Function<T, String> key) {
  Map<String, Long> m = new TreeMap<>();
  for (T t : list) {
   String k = key.apply(t);
   m.merge(k == null || k.isBlank() ? "UNKNOWN" : k, 1L, Long::sum);
  }
  return m;
 }

 private static BigDecimal sum(List<Shipment> list, Function<Shipment, BigDecimal> f) {
  return list.stream().map(f).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
 }

 private static BigDecimal avg(List<BigDecimal> values) {
  if (values.isEmpty()) return BigDecimal.ZERO;
  BigDecimal total = values.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
  return total.divide(BigDecimal.valueOf(values.size()), 2, RoundingMode.HALF_UP);
 }

 private static Map<String, Long> lastSevenDays(List<Shipment> all) {
  Map<String, Long> m = new LinkedHashMap<>();
  LocalDate today = LocalDate.now();
  for (int i = 6; i >= 0; i--) m.put(today.minusDays(i).toString(), 0L);
  for (Shipment s : all) {
   if (s.getCreatedAt() == null) continue;
   String d = s.getCreatedAt().toLocalDate().toString();
   if (m.containsKey(d)) m.merge(d, 1L, Long::sum);
  }
  return m;
 }
}
