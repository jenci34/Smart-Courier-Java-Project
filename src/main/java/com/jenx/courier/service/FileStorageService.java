package com.jenx.courier.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

/**
 * Stores uploads. File names are generated server-side and the type is detected from the file's
 * leading bytes, so client-supplied names and content types are never trusted.
 * Public files (parcel photos, review photos) live under uploads/ and are served at /uploads/**.
 * Private files (partner identity and verification documents) live outside that path and are only
 * returned through authenticated endpoints.
 */
@Service
public class FileStorageService {
 private static final long MAX_BYTES = 5L * 1024 * 1024;
 private final Path publicRoot;
 private final Path privateRoot;

 public FileStorageService(@Value("${jenx.upload-dir:uploads}") String uploadDir,
                           @Value("${jenx.private-upload-dir:private-uploads}") String privateDir) {
  this.publicRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
  this.privateRoot = Paths.get(privateDir).toAbsolutePath().normalize();
 }

 /** Stores a file publicly and returns its URL path, e.g. /uploads/feedback/abc.jpg */
 public String storePublic(MultipartFile file, String subfolder, boolean allowPdf) {
  String name = save(file, publicRoot.resolve(subfolder), allowPdf);
  return "/uploads/" + (subfolder.isEmpty() ? "" : subfolder + "/") + name;
 }

 /** Stores a file privately and returns a path relative to the private root. */
 public String storePrivate(MultipartFile file, String subfolder, boolean allowPdf) {
  String name = save(file, privateRoot.resolve(subfolder), allowPdf);
  return subfolder + "/" + name;
 }

 public Resource loadPrivate(String relativePath) {
  if (relativePath == null || relativePath.isBlank()) return null;
  Path p = privateRoot.resolve(relativePath).normalize();
  if (!p.startsWith(privateRoot) || !Files.isRegularFile(p)) return null;
  return new FileSystemResource(p);
 }

 public void deletePrivate(String relativePath) {
  if (relativePath == null || relativePath.isBlank()) return;
  try {
   Path p = privateRoot.resolve(relativePath).normalize();
   if (p.startsWith(privateRoot)) Files.deleteIfExists(p);
  } catch (IOException ignored) { /* best effort cleanup */ }
 }

 public MediaType mediaType(String fileName) {
  String n = fileName.toLowerCase();
  if (n.endsWith(".png")) return MediaType.IMAGE_PNG;
  if (n.endsWith(".gif")) return MediaType.IMAGE_GIF;
  if (n.endsWith(".webp")) return MediaType.parseMediaType("image/webp");
  if (n.endsWith(".pdf")) return MediaType.APPLICATION_PDF;
  return MediaType.IMAGE_JPEG;
 }

 private String save(MultipartFile file, Path dir, boolean allowPdf) {
  if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a file first.");
  if (file.getSize() > MAX_BYTES) throw new IllegalArgumentException("File must be 5 MB or smaller.");
  byte[] data;
  try { data = file.getBytes(); } catch (IOException e) { throw new IllegalArgumentException("Could not read the uploaded file."); }
  String ext = detectExtension(data, allowPdf);
  if (ext == null) throw new IllegalArgumentException(allowPdf ? "Only JPG, PNG, WEBP, GIF or PDF files are allowed." : "Only JPG, PNG, WEBP or GIF images are allowed.");
  String name = UUID.randomUUID() + "." + ext;
  try {
   Files.createDirectories(dir);
   Files.write(dir.resolve(name), data);
  } catch (IOException e) {
   throw new IllegalStateException("File could not be saved on the server.");
  }
  return name;
 }

 private static String detectExtension(byte[] d, boolean allowPdf) {
  if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return "jpg";
  if (d.length >= 4 && d[0] == (byte) 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return "png";
  if (d.length >= 4 && d[0] == 'G' && d[1] == 'I' && d[2] == 'F' && d[3] == '8') return "gif";
  if (d.length >= 12 && d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
      && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') return "webp";
  if (allowPdf && d.length >= 4 && d[0] == '%' && d[1] == 'P' && d[2] == 'D' && d[3] == 'F') return "pdf";
  return null;
 }
}
