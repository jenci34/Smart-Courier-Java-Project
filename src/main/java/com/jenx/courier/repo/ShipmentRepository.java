package com.jenx.courier.repo;
import com.jenx.courier.model.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ShipmentRepository extends JpaRepository<Shipment,Long> {
 Optional<Shipment> findByTrackingNumberIgnoreCase(String trackingNumber);
 List<Shipment> findTop100ByOrderByCreatedAtDesc();
 List<Shipment> findByPartnerIdOrderByCreatedAtDesc(Long partnerId);
 List<Shipment> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
 long countByStatus(String status);
}
