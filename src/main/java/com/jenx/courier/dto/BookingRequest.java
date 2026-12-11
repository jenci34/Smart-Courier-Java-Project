package com.jenx.courier.dto;

import java.math.BigDecimal;

/** Booking payload. Only customer-editable fields are listed, so status, amount and partner cannot be set by the client. */
public record BookingRequest(
 String senderName, String senderPhone, String senderAddress, String senderCity,
 String receiverName, String receiverPhone, String receiverAddress, String receiverCity,
 String parcelType, BigDecimal weightKg, String description, String deliveryType,
 String material, BigDecimal lengthCm, BigDecimal widthCm, BigDecimal heightCm, Boolean fragile,
 String shipmentType, String destinationCountry, BigDecimal declaredValue, String contentsDescription,
 Boolean restrictedItemsConfirmed) {}
