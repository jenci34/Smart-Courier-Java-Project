package com.jenx.courier.service;

import com.jenx.courier.model.AppUser;
import com.jenx.courier.model.DeliveryPartner;
import com.jenx.courier.repo.AppUserRepository;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class PartnerService {
 private final AppUserRepository users;
 private final FileStorageService files;
 public PartnerService(AppUserRepository users, FileStorageService files) { this.users = users; this.files = files; }

 /** Maps a document kind to its stored path. Returns null for unknown kinds. */
 public static String normaliseKind(String type) {
  if (type == null) return null;
  String t = type.trim().toUpperCase();
  return List.of("PHOTO", "IDENTITY", "WORK_VERIFICATION").contains(t) ? t : null;
 }

 /** Streams a private document. Callers must already have checked that the viewer may see it. */
 public ResponseEntity<?> documentResponse(DeliveryPartner p, String kind) {
  String rel = switch (kind) {
   case "PHOTO" -> p.getProfilePhotoPath();
   case "IDENTITY" -> p.getIdentityProofPath();
   default -> p.getWorkVerificationPath();
  };
  Resource r = files.loadPrivate(rel);
  if (r == null) return ResponseEntity.status(404).body(Map.of("message", "This document has not been uploaded."));
  return ResponseEntity.ok().contentType(files.mediaType(rel))
    .header(HttpHeaders.CONTENT_DISPOSITION, "inline").body(r);
 }

 /** Combined account + partner profile view. Never includes password hashes or session tokens. */
 public Map<String, Object> view(DeliveryPartner p) {
  AppUser u = p.getUserId() == null ? null : users.findById(p.getUserId()).orElse(null);
  Map<String, Object> m = new LinkedHashMap<>();
  m.put("partnerId", p.getId());
  m.put("userId", u == null ? null : u.getId());
  m.put("name", u == null ? "" : u.getFullName());
  m.put("email", u == null ? "" : u.getEmail());
  m.put("phone", u == null ? "" : u.getPhone());
  m.put("partnerCode", p.getPartnerCode());
  m.put("vehicleType", p.getVehicleType());
  m.put("vehicleNumber", p.getVehicleNumber());
  m.put("serviceArea", p.getServiceArea());
  m.put("availability", p.getAvailability());
  m.put("verificationStatus", p.getVerificationStatus());
  m.put("verificationNote", p.getVerificationNote());
  m.put("expectedMonthlyEarnings", p.getExpectedMonthlyEarnings());
  m.put("hasProfilePhoto", p.getProfilePhotoPath() != null);
  m.put("hasIdentityProof", p.getIdentityProofPath() != null);
  m.put("hasWorkVerification", p.getWorkVerificationPath() != null);
  return m;
 }
}
