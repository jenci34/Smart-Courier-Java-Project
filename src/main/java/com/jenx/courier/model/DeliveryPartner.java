package com.jenx.courier.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity @Table(name = "delivery_partners")
public class DeliveryPartner {
 @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
 @Column(name = "user_id", unique = true) private Long userId;
 @Column(name = "partner_code", unique = true, nullable = false) private String partnerCode;
 @Column(name = "vehicle_type") private String vehicleType;
 @Column(name = "vehicle_number") private String vehicleNumber;
 @Column(name = "service_area") private String serviceArea;
 @Column(nullable = false, length = 30) private String availability = "AVAILABLE";
 @Column(name = "verification_status", nullable = false, length = 20) private String verificationStatus = "PENDING";
 @Column(name = "verification_note", length = 255) private String verificationNote;
 @Column(name = "profile_photo_path", length = 500) private String profilePhotoPath;
 @Column(name = "identity_proof_path", length = 500) private String identityProofPath;
 @Column(name = "work_verification_path", length = 500) private String workVerificationPath;
 @Column(name = "expected_monthly_earnings", precision = 10, scale = 2) private BigDecimal expectedMonthlyEarnings;

 public Long getId() { return id; }
 public Long getUserId() { return userId; } public void setUserId(Long v) { userId = v; }
 public String getPartnerCode() { return partnerCode; } public void setPartnerCode(String v) { partnerCode = v; }
 public String getVehicleType() { return vehicleType; } public void setVehicleType(String v) { vehicleType = v; }
 public String getVehicleNumber() { return vehicleNumber; } public void setVehicleNumber(String v) { vehicleNumber = v; }
 public String getServiceArea() { return serviceArea; } public void setServiceArea(String v) { serviceArea = v; }
 public String getAvailability() { return availability; } public void setAvailability(String v) { availability = v; }
 public String getVerificationStatus() { return verificationStatus == null ? "PENDING" : verificationStatus; }
 public void setVerificationStatus(String v) { verificationStatus = v; }
 public String getVerificationNote() { return verificationNote; } public void setVerificationNote(String v) { verificationNote = v; }
 public String getProfilePhotoPath() { return profilePhotoPath; } public void setProfilePhotoPath(String v) { profilePhotoPath = v; }
 public String getIdentityProofPath() { return identityProofPath; } public void setIdentityProofPath(String v) { identityProofPath = v; }
 public String getWorkVerificationPath() { return workVerificationPath; } public void setWorkVerificationPath(String v) { workVerificationPath = v; }
 public BigDecimal getExpectedMonthlyEarnings() { return expectedMonthlyEarnings; } public void setExpectedMonthlyEarnings(BigDecimal v) { expectedMonthlyEarnings = v; }
}
