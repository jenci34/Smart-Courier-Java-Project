package com.jenx.courier.service;

import com.jenx.courier.dto.BookingRequest;
import com.jenx.courier.model.DeliveryPartner;
import com.jenx.courier.model.Shipment;
import com.jenx.courier.repo.DeliveryPartnerRepository;
import com.jenx.courier.repo.ShipmentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.*;
import java.time.*;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class ShipmentService {
 public static final List<String> MATERIALS = List.of("Electronics", "Glass", "Plastic", "Clothes", "Documents", "Food", "Others");
 public static final List<String> ALL_STATUSES = List.of("BOOKED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED");
 public static final List<String> PARTNER_STATUSES = List.of("PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED");
 private static final Pattern PHONE = Pattern.compile("^\\+?[0-9 ()-]{10,20}$");

 private final ShipmentRepository repo;
 private final DeliveryPartnerRepository partners;
 private final BigDecimal partnerShare;

 public ShipmentService(ShipmentRepository repo, DeliveryPartnerRepository partners,
                        @Value("${jenx.partner-share:0.70}") double partnerShare) {
  this.repo = repo;
  this.partners = partners;
  this.partnerShare = BigDecimal.valueOf(partnerShare).setScale(2, RoundingMode.HALF_UP);
 }

 public List<Shipment> all() { return repo.findTop100ByOrderByCreatedAtDesc(); }
 public Optional<Shipment> track(String code) { return repo.findByTrackingNumberIgnoreCase(code); }

 /**
  * Validates a booking and saves it. Domestic and international bookings use the same form and the same
  * rules for sender, weight and parcel size. International bookings add destination, declared value and contents.
  * Status, amount and partner are always set here, never by the client.
  */
 public Shipment createFromRequest(BookingRequest r, Long customerId) {
  boolean intl = "INTERNATIONAL".equalsIgnoreCase(r.shipmentType());
  requireText(r.senderName(), "Sender name"); requireText(r.receiverName(), "Receiver name");
  requireText(r.senderAddress(), "Pickup address"); requireText(r.receiverAddress(), "Delivery address");
  requireText(r.senderCity(), "Pickup city");
  requirePhone(r.senderPhone(), "Sender phone"); requirePhone(r.receiverPhone(), "Receiver phone");
  if (r.weightKg() == null || r.weightKg().compareTo(BigDecimal.ZERO) <= 0 || r.weightKg().compareTo(BigDecimal.valueOf(500)) > 0)
   throw new IllegalArgumentException("Weight must be between 0.1 and 500 kg.");
  BigDecimal l = positiveDim(r.lengthCm(), "Length"), w = positiveDim(r.widthCm(), "Width"), h = positiveDim(r.heightCm(), "Height");
  String material = r.material() == null || r.material().isBlank() ? "Others" : r.material().trim();
  if (!MATERIALS.contains(material)) throw new IllegalArgumentException("Choose a valid parcel material.");
  boolean fragile = Boolean.TRUE.equals(r.fragile()) || material.equals("Glass");

  String receiverCity;
  if (intl) {
   String dest = r.destinationCountry() == null ? "" : r.destinationCountry().trim();
   if (!InternationalRoutes.DESTINATIONS.containsKey(dest))
    throw new IllegalArgumentException("Choose a supported destination country.");
   BigDecimal value = r.declaredValue();
   if (value == null || value.compareTo(BigDecimal.ONE) < 0 || value.compareTo(BigDecimal.valueOf(500000)) > 0)
    throw new IllegalArgumentException("Declared value must be between 1 and 5,00,000.");
   requireText(r.contentsDescription(), "Contents description");
   if (r.contentsDescription().trim().length() > 300) throw new IllegalArgumentException("Contents description must be 300 characters or fewer.");
   if (!Boolean.TRUE.equals(r.restrictedItemsConfirmed()))
    throw new IllegalArgumentException("Confirm that the parcel contains no restricted items.");
   receiverCity = dest;
  } else {
   requireText(r.receiverCity(), "Delivery city");
   receiverCity = r.receiverCity().trim();
  }

  Shipment s = new Shipment();
  s.setCustomerId(customerId);
  s.setSenderName(r.senderName().trim()); s.setSenderPhone(r.senderPhone().trim());
  s.setSenderAddress(r.senderAddress().trim()); s.setSenderCity(r.senderCity().trim());
  s.setReceiverName(r.receiverName().trim()); s.setReceiverPhone(r.receiverPhone().trim());
  s.setReceiverAddress(r.receiverAddress().trim()); s.setReceiverCity(receiverCity);
  s.setParcelType(r.parcelType() == null || r.parcelType().isBlank() ? "Other" : r.parcelType().trim());
  s.setWeightKg(r.weightKg().setScale(2, RoundingMode.HALF_UP));
  s.setDescription(r.description() == null ? null : r.description().trim());
  s.setMaterial(material);
  s.setLengthCm(l); s.setWidthCm(w); s.setHeightCm(h);
  s.setFragile(fragile);
  boolean express = "EXPRESS".equalsIgnoreCase(r.deliveryType());
  s.setDeliveryType(express ? "EXPRESS" : "STANDARD");
  s.setInternational(intl);
  if (intl) {
   s.setDestinationCountry(receiverCity);
   s.setDeclaredValue(r.declaredValue().setScale(2, RoundingMode.HALF_UP));
   s.setContentsDescription(r.contentsDescription().trim());
  }
  s.setTrackingNumber("JX" + Long.toString(System.currentTimeMillis(), 36).toUpperCase() + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
  s.setStatus("BOOKED");

  BigDecimal chargeable = chargeableWeight(r.weightKg(), l, w, h);
  double kg = chargeable.doubleValue();
  int days;
  double amount;
  if (intl) {
   days = internationalDays(receiverCity, express);
   amount = 650 + Math.max(0, kg - 0.5) * 420 + (fragile ? 25 : 0) + (express ? 200 : 0);
  } else {
   days = estimateDays(s.getSenderCity(), receiverCity, s.getDeliveryType(), kg);
   amount = 65 + Math.max(0, kg - 0.5) * 32 + (days == 1 ? 90 : 0) + (fragile ? 25 : 0);
  }
  s.setEstimatedDays(days);
  s.setEstimatedDelivery(LocalDate.now().plusDays(days));
  s.setAmount(BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP));
  return repo.save(s);
 }

 /** Volumetric weight (L x W x H / 5000) is used when it is higher than the actual weight. */
 public BigDecimal chargeableWeight(BigDecimal actual, BigDecimal l, BigDecimal w, BigDecimal h) {
  if (l == null || w == null || h == null) return actual;
  BigDecimal volumetric = l.multiply(w).multiply(h).divide(BigDecimal.valueOf(5000), 2, RoundingMode.HALF_UP);
  return actual.max(volumetric);
 }

 /** Sample transit days for an international route. Express takes the shorter end of the range. */
 public int internationalDays(String country, boolean express) {
  int[] range = InternationalRoutes.DESTINATIONS.getOrDefault(country, new int[]{7, 10});
  return express ? range[0] : range[1];
 }

 public Shipment assign(Long shipmentId, Long partnerId) {
  Shipment s = repo.findById(shipmentId).orElseThrow(() -> new NoSuchElementException("Shipment not found"));
  if (s.getStatus().equals("DELIVERED") || s.getStatus().equals("CANCELLED"))
   throw new IllegalArgumentException("This shipment is already " + s.getStatus().toLowerCase() + ".");
  DeliveryPartner next = partners.findById(partnerId).orElseThrow(() -> new IllegalArgumentException("Partner not found."));
  if (!"APPROVED".equals(next.getVerificationStatus()))
   throw new IllegalArgumentException("Approve this partner's verification before assigning deliveries.");
  if (!List.of("AVAILABLE", "READY_TO_WORK").contains(next.getAvailability()))
   throw new IllegalArgumentException("Choose a partner who is Available or Ready to work.");
  if (s.getPartnerId() != null && !s.getPartnerId().equals(partnerId))
   partners.findById(s.getPartnerId()).ifPresent(p -> { p.setAvailability("AVAILABLE"); partners.save(p); });
  s.setPartnerId(partnerId);
  next.setAvailability("ON_DELIVERY");
  partners.save(next);
  return repo.save(s);
 }

 public Shipment updateStatus(Long id, String status) {
  Shipment s = repo.findById(id).orElseThrow(() -> new NoSuchElementException("Shipment not found"));
  if (!ALL_STATUSES.contains(status)) throw new IllegalArgumentException("Invalid shipment status");
  if (s.getStatus().equals("DELIVERED") || s.getStatus().equals("CANCELLED"))
   throw new IllegalArgumentException("A " + s.getStatus().toLowerCase() + " shipment cannot be changed.");
  s.setStatus(status);
  if (s.getPartnerId() != null && (status.equals("DELIVERED") || status.equals("CANCELLED"))) {
   partners.findById(s.getPartnerId()).ifPresent(p -> { p.setAvailability("AVAILABLE"); partners.save(p); });
  }
  if (status.equals("DELIVERED")) {
   s.setDeliveredAt(LocalDateTime.now());
   s.setPartnerPayout(s.getAmount().multiply(partnerShare).setScale(2, RoundingMode.HALF_UP));
   s.setPayoutStatus("PENDING");
  }
  return repo.save(s);
 }

 public Map<String, Object> stats() {
  Map<String, Object> m = new LinkedHashMap<>();
  m.put("total", repo.count());
  m.put("booked", repo.countByStatus("BOOKED"));
  m.put("inTransit", repo.countByStatus("IN_TRANSIT"));
  m.put("delivered", repo.countByStatus("DELIVERED"));
  return m;
 }

 public int estimateDays(String from, String to, String type, double kg) {
  int days = from != null && to != null && from.trim().equalsIgnoreCase(to.trim()) ? 1 : 3;
  if (type != null && type.equalsIgnoreCase("EXPRESS")) days = Math.max(1, days - 1);
  if (kg > 10) days++;
  return Math.min(days, 5);
 }

 public BigDecimal partnerShare() { return partnerShare; }

 private static void requireText(String v, String label) {
  if (v == null || v.isBlank()) throw new IllegalArgumentException(label + " is required.");
 }
 private static void requirePhone(String v, String label) {
  if (v == null || !PHONE.matcher(v.trim()).matches()) throw new IllegalArgumentException(label + " must be a valid phone number.");
 }
 private static BigDecimal positiveDim(BigDecimal v, String label) {
  if (v == null || v.compareTo(BigDecimal.ZERO) <= 0 || v.compareTo(BigDecimal.valueOf(300)) > 0)
   throw new IllegalArgumentException(label + " must be between 0.1 and 300 cm.");
  return v.setScale(2, RoundingMode.HALF_UP);
 }
}
