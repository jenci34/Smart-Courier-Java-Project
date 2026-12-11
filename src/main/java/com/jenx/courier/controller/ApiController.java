package com.jenx.courier.controller;

import com.jenx.courier.dto.BookingRequest;
import com.jenx.courier.model.AppUser;
import com.jenx.courier.repo.DeliveryPartnerRepository;
import com.jenx.courier.model.Shipment;
import com.jenx.courier.repo.ShipmentRepository;
import com.jenx.courier.service.FileStorageService;
import com.jenx.courier.service.SessionService;
import com.jenx.courier.service.ShipmentService;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.*;

@RestController @RequestMapping("/api")
public class ApiController {
 private final ShipmentService service;
 private final ShipmentRepository shipments;
 private final SessionService sessions;
 private final FileStorageService files;
 private final DeliveryPartnerRepository partners;

 public ApiController(ShipmentService service, ShipmentRepository shipments, SessionService sessions,
                       FileStorageService files, DeliveryPartnerRepository partners) {
  this.service = service; this.shipments = shipments; this.sessions = sessions;
  this.files = files; this.partners = partners;
 }

 private ResponseEntity<?> denied(String message) { return ResponseEntity.status(403).body(Map.of("message", message)); }
 private ResponseEntity<?> error(String message) { return ResponseEntity.badRequest().body(Map.of("message", message)); }

 @GetMapping("/health")
 public Map<String, String> health() { return Map.of("status", "UP", "application", "JENX Courier API"); }

 @GetMapping("/materials")
 public List<String> materials() { return ShipmentService.MATERIALS; }

 @GetMapping("/shipments")
 public ResponseEntity<?> shipments(@RequestHeader(value = "Authorization", required = false) String h) {
  if (sessions.requireRole(h, "ADMIN") == null) return denied("Admin access required.");
  return ResponseEntity.ok(service.all());
 }

 @GetMapping("/shipments/mine")
 public ResponseEntity<?> mine(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser u = sessions.requireRole(h, "CUSTOMER");
  if (u == null) return denied("Customer sign in required.");
  return ResponseEntity.ok(shipments.findByCustomerIdOrderByCreatedAtDesc(u.getId()));
 }

 @GetMapping("/shipments/{tracking}")
 public ResponseEntity<?> track(@PathVariable String tracking) {
  Shipment s = service.track(tracking.trim()).orElse(null);
  if (s == null) return ResponseEntity.status(404).body(Map.of("message", "No shipment found for this tracking number."));
  Map<String, Object> out = new LinkedHashMap<>();
  out.put("trackingNumber", s.getTrackingNumber());
  out.put("senderCity", s.getSenderCity()); out.put("senderName", s.getSenderName());
  out.put("receiverCity", s.getReceiverCity()); out.put("receiverName", s.getReceiverName());
  out.put("status", s.getStatus()); out.put("estimatedDelivery", s.getEstimatedDelivery());
  out.put("deliveryType", s.getDeliveryType()); out.put("amount", s.getAmount());
  out.put("material", s.getMaterial()); out.put("fragile", s.isFragile());
  return ResponseEntity.ok(out);
 }

 @PostMapping("/shipments")
 public ResponseEntity<?> create(@RequestHeader(value = "Authorization", required = false) String h, @RequestBody BookingRequest request) {
  AppUser u = sessions.requireRole(h, "CUSTOMER");
  if (u == null) return ResponseEntity.status(401).body(Map.of("message", "Please sign in with a customer account before booking."));
  try {
   return ResponseEntity.status(HttpStatus.CREATED).body(service.createFromRequest(request, u.getId()));
  } catch (IllegalArgumentException e) {
   return error(e.getMessage());
  }
 }

 @PostMapping(value = "/shipments/{tracking}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
 public ResponseEntity<?> uploadPhoto(@PathVariable String tracking,
                                      @RequestHeader(value = "Authorization", required = false) String h,
                                      @RequestPart("photo") MultipartFile photo) {
  AppUser u = sessions.requireRole(h, "CUSTOMER");
  if (u == null) return ResponseEntity.status(401).body(Map.of("message", "Customer sign in required."));
  Shipment s = shipments.findByTrackingNumberIgnoreCase(tracking.trim()).orElse(null);
  if (s == null) return ResponseEntity.status(404).body(Map.of("message", "Tracking number not found."));
  if (!Objects.equals(s.getCustomerId(), u.getId())) return denied("You can upload photos only for your own shipment.");
  try {
   s.setPhotoPath(files.storePublic(photo, "", false));
   shipments.save(s);
   return ResponseEntity.ok(Map.of("message", "Parcel photo uploaded.", "photoPath", s.getPhotoPath()));
  } catch (IllegalArgumentException | IllegalStateException e) {
   return error(e.getMessage());
  }
 }

 @PatchMapping("/shipments/{id}/assign")
 public ResponseEntity<?> assign(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String h, @RequestBody Map<String, Object> body) {
  if (sessions.requireRole(h, "ADMIN") == null) return denied("Admin access required.");
  try {
   Long partnerId = Long.valueOf(String.valueOf(body.get("partnerId")));
   return ResponseEntity.ok(service.assign(id, partnerId));
  } catch (NoSuchElementException e) {
   return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
  } catch (Exception e) {
   return error(e.getMessage() == null ? "Assignment failed" : e.getMessage());
  }
 }

 @PatchMapping("/shipments/{id}/status")
 public ResponseEntity<?> status(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String h, @RequestBody Map<String, String> body) {
  AppUser u = sessions.resolve(h);
  if (u == null) return ResponseEntity.status(401).body(Map.of("message", "Please sign in."));
  String next = body.getOrDefault("status", "");
  try {
   if (u.getRole().equals("PARTNER")) {
    if (!ShipmentService.PARTNER_STATUSES.contains(next))
     return error("Partners can update only delivery progress statuses.");
    Shipment current = shipments.findById(id).orElseThrow(() -> new NoSuchElementException("Shipment not found"));
    Long partnerId = partnerOf(u);
    if (partnerId == null || !Objects.equals(current.getPartnerId(), partnerId))
     return denied("This delivery is not assigned to your account.");
   } else if (!u.getRole().equals("ADMIN")) {
    return denied("Admin or assigned delivery partner access required.");
   }
   return ResponseEntity.ok(service.updateStatus(id, next));
  } catch (NoSuchElementException e) {
   return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
  } catch (Exception e) {
   return error(e.getMessage() == null ? "Update failed" : e.getMessage());
  }
 }

 @GetMapping("/admin/summary")
 public ResponseEntity<?> summary(@RequestHeader(value = "Authorization", required = false) String h) {
  if (sessions.requireRole(h, "ADMIN") == null) return denied("Admin access required.");
  return ResponseEntity.ok(service.stats());
 }

 /** Rules-based estimate. Not a trained model. */
 @PostMapping("/ai/estimate")
 public Map<String, Object> estimate(@RequestBody Map<String, Object> data) {
  String from = String.valueOf(data.getOrDefault("senderCity", ""));
  String to = String.valueOf(data.getOrDefault("receiverCity", ""));
  String type = String.valueOf(data.getOrDefault("deliveryType", "STANDARD"));
  double weight = 1;
  try { weight = Double.parseDouble(String.valueOf(data.getOrDefault("weightKg", 1))); } catch (Exception ignored) { }
  boolean intl = "INTERNATIONAL".equalsIgnoreCase(String.valueOf(data.getOrDefault("shipmentType", "")));
  int days = intl
   ? service.internationalDays(String.valueOf(data.getOrDefault("destinationCountry", "")), "EXPRESS".equalsIgnoreCase(type))
   : service.estimateDays(from, to, type, weight);
  return Map.of("estimatedDays", days,
                "estimatedDelivery", LocalDate.now().plusDays(days).toString(),
                "explanation", "Estimate uses route similarity, selected service speed and parcel weight. Actual delivery can vary due to weather, traffic and operational conditions.",
                "modelType", "Baseline rules-based estimate",
                "international", intl);
 }

 private Long partnerOf(AppUser u) {
  return partners.findByUserId(u.getId()).map(p -> p.getId()).orElse(null);
 }
}
