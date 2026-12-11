package com.jenx.courier.repo;

import com.jenx.courier.model.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
 List<Feedback> findTop100ByOrderByCreatedAtDesc();
 Optional<Feedback> findByShipmentId(Long shipmentId);
}
