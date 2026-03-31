package com.g96.base.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.g96.base.enums.Gender;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Builder
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@ToString
@Entity
@Table(name = "users")
public class User implements UserDetails {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private long id;
	private String name;
	private String email;

	@Column(nullable = true)
	private String password;
	@Builder.Default
	@Column(columnDefinition = "TINYINT(1)")
	private boolean isEnabled = false;

	@Column(name = "refresh_token", columnDefinition = "TEXT")
	private String refreshToken;

	@Builder.Default
	@Column(columnDefinition = "TINYINT(1)")
	private boolean isAccountNonExpired = true;
	@Builder.Default
	@Column(columnDefinition = "TINYINT(1)")
	private boolean isAccountNonLocked = true;
	@Builder.Default
	@Column(columnDefinition = "TINYINT(1)")
	private boolean isCredentialsNonExpired = true;

	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		List<GrantedAuthority> authorities = new ArrayList<>();
		if (role != null && role.getName() != null) {
			authorities.add(new SimpleGrantedAuthority(role.getName().toUpperCase()));
		}
		return authorities;
	}

	@Override
	public String getPassword() {
		return this.password;
	}

	@Override
	public String getUsername() {
		return this.email;
	}

	@Override
	public boolean isAccountNonExpired() {
		return this.isAccountNonExpired;
	}

	@Override
	public boolean isAccountNonLocked() {
		return this.isAccountNonLocked;
	}

	@Override
	public boolean isCredentialsNonExpired() {
		return this.isCredentialsNonExpired;
	}

	@Override
	public boolean isEnabled() {
		return this.isEnabled;
	}

	@Column(name = "phone_number")
	private String phoneNumber;

	@Enumerated(EnumType.STRING)
	private Gender gender;

	@Column(name = "identity_card", unique = true)
	private String identityCard;

	@Column(name = "avatar_url")
	private String avatarUrl;

	@Column(name = "date_of_birth")
	private LocalDate dateOfBirth;

	@Column(name = "identity_card_issue_date")
	private LocalDate identityCardIssueDate;

	@Column(name = "identity_card_issue_place")
	private String identityCardIssuePlace;

	@Column(name = "identity_card_front_image")
	private String identityCardFrontImage;

	@Column(name = "identity_card_back_image")
	private String identityCardBackImage;

	@Column(name = "student_card_image")
	private String studentCardImage;

	@ManyToOne(fetch = FetchType.EAGER)
	@JoinColumn(name = "role_id")
	private Role role;

	@OneToMany(mappedBy = "createdBy", fetch = FetchType.LAZY)
	private List<Tournament> createdTournaments;

	@Column(name = "bank_name")
	private String bankName; // Tên ngân hàng (VD: Vietcombank, TPBank)

	@Column(name = "bank_account_number")
	private String bankAccountNumber; // Số tài khoản

	@Column(name = "bank_account_owner_name")
	private String bankAccountOwnerName; // Tên chủ tài khoản
}
