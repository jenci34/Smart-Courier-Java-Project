package com.jenx.courier.service;

import java.util.*;

/**
 * Supported international destinations with sample transit times in working days (min, max).
 * These are planning samples, not guarantees. JENX confirms every international route before pickup.
 */
public final class InternationalRoutes {
 private InternationalRoutes() {}
 public static final Map<String, int[]> DESTINATIONS;
 static {
  Map<String, int[]> m = new LinkedHashMap<>();
  m.put("Singapore", new int[]{4, 6});
  m.put("Malaysia", new int[]{5, 8});
  m.put("Sri Lanka", new int[]{4, 7});
  m.put("United Arab Emirates", new int[]{5, 8});
  m.put("United Kingdom", new int[]{7, 10});
  m.put("United States", new int[]{8, 12});
  m.put("Canada", new int[]{8, 12});
  m.put("Australia", new int[]{9, 14});
  DESTINATIONS = Collections.unmodifiableMap(m);
 }
}
