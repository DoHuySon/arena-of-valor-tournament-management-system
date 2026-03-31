package com.g96.base.security.service;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Service;

import com.g96.base.model.User;
import com.g96.base.repository.UserRepository;
import com.g96.base.security.model.CustomUserDetails;

@Service
public class CustomUserDetailsService implements UserDetailsService {

	private final UserRepository userRepository;

	public CustomUserDetailsService(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	// Load user by username (email in this case) for authentication
	// Throw BadCredentialsException if user not found
	// Throw ForbiddenException if user is not enabled
	// Return UserDetails with username, password, enabled status, and authorities
	@Override
	public UserDetails loadUserByUsername(String email) {
		User user = userRepository.findByEmail(email);
		if (user == null) {
			throw new BadCredentialsException("Người dùng không tồn tại");
		}
		List<GrantedAuthority> authorities = Stream
				.of(new SimpleGrantedAuthority(user.getRole().getName()))
				.collect(Collectors.toList());

		return CustomUserDetails.builder()
				.username(user.getEmail())
				.password(user.getPassword())
				.name(user.getName())
				.isEnabled(user.isEnabled())
                .isAccountNonLocked(user.isAccountNonLocked())
				.authorities(authorities)
				.build();
	}
}
