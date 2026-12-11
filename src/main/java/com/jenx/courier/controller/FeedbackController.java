package com.jenx.courier.controller;

import com.jenx.courier.model.*;
import com.jenx.courier.repo.*;
import com.jenx.courier.service.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Customer reviews. A review can only be created for a DELIVERED shipment owned by the signed-in customer,
 * one review per shipment. Customers can edit their own reviews; nobody can edit someone else's.
 */
@RestController @RequestMapping("/api/feedback")
public class FeedbackController {
 private final FeedbackRepository feedback;
 private final ShipmentRepository shipments;
 private final AppUserRepository users;
 private final SessionService sessions;
 private final FileStorageService files;

 public FeedbackController(FeedbackRepository feedback, ShipmentRepository shipments, AppUserRepository users,
                           SessionService sessions, FileStorageService files) {
  this.feedback = feedback; this.shipments = shipments; this.users = users; this.sessions = sessions; this.files = files;
 }

 /** Public list of genuine reviews. Customer names are shortened, and only the author gets edit rights. */
 @GetMapping
 public List<Map<String, Object>> list(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser viewer = sessions.requireRole(h, "CUSTOMER");
  Map<Long, String> names = new HashMap<>();
  return feedback.findTop100ByOrderByCreatedAtDesc().stream().map(f -> {
   Map<String, Object> m = new LinkedHashMap<>();
   m.put("id", f.getId());
   m.put("rating", f.getRating());
   m.put("reviewText", f.getReviewText());
   m.put("photoPath", f.getPhotoPath());
   m.put("displayName", names.computeIfAbsent(f.getCustomerId(), id -> shortName(users.findById(id).map(AppUser::getFullName).orElse("Customer"))));
   m.put("createdAt", f.getCreatedAt());
   m.put("updatedAt", f.getUpdatedAt());
   m.put("mine", viewer != null && viewer.getId().equals(f.getCustomerId()));
   return m;
  }).collect(Collectors.toList());
 }

 /** Delivered shipments of the signed-in customer, with whether each already has a review. */
 @GetMapping("/eligible")
 public ResponseEntity<?> eligible(@RequestHeader(value = "Authorization", required = false) String h) {
  AppUser u = sessions.requireRole(h, "CUSTOMER");
  if (u == null) return ResponseEntity.status(403).body(Map.of("message", "Customer sign in required."));
  List<Map<String, Object>> out = shipments.findByCustomerIdOrderByCreatedAtDesc(u.getId()).stream()
    .filter(s -> s.getStatus().equals("DELIVERED"))
    .map(s -> {
     Map<String, Object> m = new LinkedHashMap<>();
     m.put("shipmentId", s.getId());
     m.put("trackingNumber", s.getTrackingNumber());
     m.put("route", s.getSenderCity() + " → " + s.getReceiverCity());
     m.put("reviewed", feedback.findByShipmentId(s.getId()).isPresent());
     return m;
    }).collect(Collectors.toList());
  return ResponseEntity.ok(out);
 }

 @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
 public ResponseEntity<?> create(@RequestHeader(value = "Authorization", required = false) String h,
                                 @RequestParam(value = "shipmentId", required = false) Long shipmentId,
                                 @RequestParam(value = "rating", required = false) Integer rating,
                                 @RequestParam(value = "reviewText", required = false) String reviewText,
                                 @RequestParam(value = "photo", required = false) MultipartFile photo) {
  AppUser u = sessions.requireRole(h, "CUSTOMER");
  if (u == null) return ResponseEntity.status(403).body(Map.of("message", "Customer sign in required."));
  if (shipmentId == null) return error("Choose the delivered shipment you are reviewing.");
  Shipment s = shipments.findById(shipmentId).orElse(null);
  if (s == null || !Objects.equals(s.getCustomerId(), u.getId())) return ResponseEntity.status(403).body(Map.of("message", "You can review only your own shipments."));
  if (!s.getStatus().equals("DELIVERED")) return error("You can review a shipment after it has been delivered.");
  if (feedback.findByShipmentId(shipmentId).isPresent()) return ResponseEntity.status(409).body(Map.of("message", "You have already reviewed this shipment. You can edit that review instead."));
  String validation = validate(rating, reviewText);
  if (validation != null) return error(validation);

  Feedback f = new Feedback();
  f.setCustomerId(u.getId());
  f.setShipmentId(shipmentId);
  f.setRating(rating);
  f.setReviewText(clean(reviewText));
  try {
   if (photo != null && !photo.isEmpty()) f.setPhotoPath(files.storePublic(photo, "feedback", false));
  } catch (IllegalArgumentException | IllegalStateException e) {
   return error(e.getMessage());
  }
  return ResponseEntity.status(201).body(feedback.save(f));
 }

 @PostMapping(value = "/{id}/update", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
 public ResponseEntity<?> update(@PathVariable Long id,
                                 @RequestHeader(value = "Authorization", required = false) String h,
                                 @RequestParam(value = "rating", required = false) Integer rating,
                                 @RequestParam(value = "reviewText", required = false) String reviewText,
                                 @RequestParam(value = "photo", required = false) MultipartFile photo) {
  AppUser u = sessions.requireRole(h, "CUSTOMER");
  if (u == null) return ResponseEntity.status(403).body(Map.of("message", "Customer sign in required."));
  Feedback f = feedback.findById(id).orElse(null);
  if (f == null) return ResponseEntity.notFound().build();
  if (!f.getCustomerId().equals(u.getId())) return ResponseEntity.status(403).body(Map.of("message", "You can edit only your own feedback."));
  String validation = validate(rating, reviewText);
  if (validation != null) return error(validation);
  try {
   if (photo != null && !photo.isEmpty()) f.setPhotoPath(files.storePublic(photo, "feedback", false));
  } catch (IllegalArgumentException | IllegalStateException e) {
   return error(e.getMessage());
  }
  f.setRating(rating);
  f.setReviewText(clean(reviewText));
  return ResponseEntity.ok(feedback.save(f));
 }

 private static String validate(Integer rating, String text) {
  if (rating == null || rating < 1 || rating > 5) return "Choose a rating from 1 to 5 stars.";
  if (text != null && text.length() > 1000) return "Written feedback must be 1000 characters or fewer.";
  return null;
 }
 private static String clean(String text) { return text == null || text.isBlank() ? null : text.trim(); }
 private static ResponseEntity<?> error(String m) { return ResponseEntity.badRequest().body(Map.of("message", m)); }
 private static String shortName(String full) {
  String[] parts = full == null ? new String[0] : full.trim().split("\\s+");
  if (parts.length == 0 || parts[0].isEmpty()) return "Customer";
  return parts.length == 1 ? parts[0] : parts[0] + " " + parts[parts.length - 1].charAt(0) + ".";
 }
}
