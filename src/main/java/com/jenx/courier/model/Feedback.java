package com.jenx.courier.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** A customer review. Only created for a delivered shipment that belongs to the customer. */
@Entity @Table(name = "feedback")
public class Feedback {
 @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
 @Column(name = "customer_id", nullable = false) private Long customerId;
 @Column(name = "shipment_id", nullable = false, unique = true) private Long shipmentId;
 @Column(nullable = false) private Integer rating;
 @Column(name = "review_text", columnDefinition = "TEXT") private String reviewText;
 @Column(name = "photo_path", length = 500) private String photoPath;
 @Column(name = "created_at") private LocalDateTime createdAt = LocalDateTime.now();
 @Column(name = "updated_at") private LocalDateTime updatedAt = LocalDateTime.now();

 public Long getId() { return id; }
 public Long getCustomerId() { return customerId; } public void setCustomerId(Long v) { customerId = v; }
 public Long getShipmentId() { return shipmentId; } public void setShipmentId(Long v) { shipmentId = v; }
 public Integer getRating() { return rating; } public void setRating(Integer v) { rating = v; }
 public String getReviewText() { return reviewText; } public void setReviewText(String v) { reviewText = v; }
 public String getPhotoPath() { return photoPath; } public void setPhotoPath(String v) { photoPath = v; }
 public LocalDateTime getCreatedAt() { return createdAt; } public LocalDateTime getUpdatedAt() { return updatedAt; }
 @PreUpdate public void touch() { updatedAt = LocalDateTime.now(); }
}
