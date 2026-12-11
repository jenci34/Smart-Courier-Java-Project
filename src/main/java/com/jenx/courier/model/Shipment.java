package com.jenx.courier.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.*;

@Entity @Table(name = "shipments")
public class Shipment {
 @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
 @Column(name = "tracking_number", unique = true, nullable = false) private String trackingNumber;
 @Column(name = "partner_id") private Long partnerId;
 @Column(name = "customer_id") private Long customerId;
 @Column(name = "photo_path", length = 500) private String photoPath;
 @Column(name = "sender_name", nullable = false) private String senderName;
 @Column(name = "sender_phone", nullable = false) private String senderPhone;
 @Column(name = "sender_address", nullable = false, columnDefinition = "TEXT") private String senderAddress;
 @Column(name = "sender_city", nullable = false) private String senderCity;
 @Column(name = "receiver_name", nullable = false) private String receiverName;
 @Column(name = "receiver_phone", nullable = false) private String receiverPhone;
 @Column(name = "receiver_address", nullable = false, columnDefinition = "TEXT") private String receiverAddress;
 @Column(name = "receiver_city", nullable = false) private String receiverCity;
 @Column(name = "parcel_type", nullable = false) private String parcelType;
 @Column(name = "weight_kg", nullable = false) private BigDecimal weightKg;
 private String description;
 @Column(length = 30) private String material = "Others";
 @Column(name = "length_cm", precision = 8, scale = 2) private BigDecimal lengthCm;
 @Column(name = "width_cm", precision = 8, scale = 2) private BigDecimal widthCm;
 @Column(name = "height_cm", precision = 8, scale = 2) private BigDecimal heightCm;
 @Column(nullable = false) private boolean fragile = false;
 @Column(nullable = false) private boolean international = false;
 @Column(name = "destination_country", length = 60) private String destinationCountry;
 @Column(name = "declared_value", precision = 12, scale = 2) private BigDecimal declaredValue;
 @Column(name = "contents_description", length = 300) private String contentsDescription;
 @Column(name = "delivery_type") private String deliveryType = "STANDARD";
 @Column(nullable = false) private String status = "BOOKED";
 @Column(name = "estimated_days") private Integer estimatedDays = 3;
 @Column(name = "estimated_delivery") private LocalDate estimatedDelivery;
 @Column(nullable = false) private BigDecimal amount = BigDecimal.ZERO;
 @Column(name = "partner_payout", nullable = false, precision = 10, scale = 2) private BigDecimal partnerPayout = BigDecimal.ZERO;
 @Column(name = "payout_status", nullable = false, length = 20) private String payoutStatus = "NONE";
 @Column(name = "delivered_at") private LocalDateTime deliveredAt;
 @Column(name = "created_at") private LocalDateTime createdAt = LocalDateTime.now();
 @Column(name = "updated_at") private LocalDateTime updatedAt = LocalDateTime.now();

 public Long getId() { return id; }
 public Long getCustomerId() { return customerId; } public void setCustomerId(Long v) { customerId = v; }
 public String getPhotoPath() { return photoPath; } public void setPhotoPath(String v) { photoPath = v; }
 public Long getPartnerId() { return partnerId; } public void setPartnerId(Long v) { partnerId = v; }
 public String getTrackingNumber() { return trackingNumber; } public void setTrackingNumber(String v) { trackingNumber = v; }
 public String getSenderName() { return senderName; } public void setSenderName(String v) { senderName = v; }
 public String getSenderPhone() { return senderPhone; } public void setSenderPhone(String v) { senderPhone = v; }
 public String getSenderAddress() { return senderAddress; } public void setSenderAddress(String v) { senderAddress = v; }
 public String getSenderCity() { return senderCity; } public void setSenderCity(String v) { senderCity = v; }
 public String getReceiverName() { return receiverName; } public void setReceiverName(String v) { receiverName = v; }
 public String getReceiverPhone() { return receiverPhone; } public void setReceiverPhone(String v) { receiverPhone = v; }
 public String getReceiverAddress() { return receiverAddress; } public void setReceiverAddress(String v) { receiverAddress = v; }
 public String getReceiverCity() { return receiverCity; } public void setReceiverCity(String v) { receiverCity = v; }
 public String getParcelType() { return parcelType; } public void setParcelType(String v) { parcelType = v; }
 public BigDecimal getWeightKg() { return weightKg; } public void setWeightKg(BigDecimal v) { weightKg = v; }
 public String getDescription() { return description; } public void setDescription(String v) { description = v; }
 public String getMaterial() { return material; } public void setMaterial(String v) { material = v; }
 public BigDecimal getLengthCm() { return lengthCm; } public void setLengthCm(BigDecimal v) { lengthCm = v; }
 public BigDecimal getWidthCm() { return widthCm; } public void setWidthCm(BigDecimal v) { widthCm = v; }
 public BigDecimal getHeightCm() { return heightCm; } public void setHeightCm(BigDecimal v) { heightCm = v; }
 public boolean isFragile() { return fragile; } public void setFragile(boolean v) { fragile = v; }
 public boolean isInternational() { return international; } public void setInternational(boolean v) { international = v; }
 public String getDestinationCountry() { return destinationCountry; } public void setDestinationCountry(String v) { destinationCountry = v; }
 public BigDecimal getDeclaredValue() { return declaredValue; } public void setDeclaredValue(BigDecimal v) { declaredValue = v; }
 public String getContentsDescription() { return contentsDescription; } public void setContentsDescription(String v) { contentsDescription = v; }
 public String getDeliveryType() { return deliveryType; } public void setDeliveryType(String v) { deliveryType = v; }
 public String getStatus() { return status; } public void setStatus(String v) { status = v; }
 public Integer getEstimatedDays() { return estimatedDays; } public void setEstimatedDays(Integer v) { estimatedDays = v; }
 public LocalDate getEstimatedDelivery() { return estimatedDelivery; } public void setEstimatedDelivery(LocalDate v) { estimatedDelivery = v; }
 public BigDecimal getAmount() { return amount; } public void setAmount(BigDecimal v) { amount = v; }
 public BigDecimal getPartnerPayout() { return partnerPayout; } public void setPartnerPayout(BigDecimal v) { partnerPayout = v; }
 public String getPayoutStatus() { return payoutStatus == null || payoutStatus.isBlank() ? "NONE" : payoutStatus; }
 public void setPayoutStatus(String v) { payoutStatus = v; }
 public LocalDateTime getDeliveredAt() { return deliveredAt; } public void setDeliveredAt(LocalDateTime v) { deliveredAt = v; }
 public LocalDateTime getCreatedAt() { return createdAt; } public LocalDateTime getUpdatedAt() { return updatedAt; }
 @PreUpdate public void touch() { updatedAt = LocalDateTime.now(); }
}
