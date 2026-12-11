package com.jenx.courier.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="app_users")
public class AppUser {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(name="full_name",nullable=false) private String fullName;
 @Column(nullable=false,unique=true) private String email;
 @Column(nullable=false) private String phone;
 @Column(name="password_hash",nullable=false) private String passwordHash;
 @Column(nullable=false) private String role;
 @Column(name="preferred_language") private String preferredLanguage="en";
 @Column(name="session_token",length=80) private String sessionToken;
 @Column(name="created_at") private LocalDateTime createdAt=LocalDateTime.now();
 public Long getId(){return id;} public String getFullName(){return fullName;} public void setFullName(String v){fullName=v;}
 public String getEmail(){return email;} public void setEmail(String v){email=v==null?null:v.trim().toLowerCase();}
 public String getPhone(){return phone;} public void setPhone(String v){phone=v;}
 public String getPasswordHash(){return passwordHash;} public void setPasswordHash(String v){passwordHash=v;}
 public String getRole(){return role;} public void setRole(String v){role=v;}
 public String getPreferredLanguage(){return preferredLanguage;} public void setPreferredLanguage(String v){preferredLanguage=v;}
 public String getSessionToken(){return sessionToken;} public void setSessionToken(String v){sessionToken=v;}
}
