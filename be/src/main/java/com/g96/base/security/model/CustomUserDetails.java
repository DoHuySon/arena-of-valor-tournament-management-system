package com.g96.base.security.model;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import lombok.Builder;

@Builder
public class CustomUserDetails implements UserDetails {

	private String username;
	private String password;
	private String name;
	private boolean isEnabled;
    private boolean isAccountNonLocked;
	private List<GrantedAuthority> authorities;

	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		return authorities;
	}

	@Override
	public String getPassword() {
		return password;
	}

	@Override
	public String getUsername() {
		return username;
	}

	@Override
	public boolean isEnabled() {
		return isEnabled;
	}

	public String getName() {
		return name;
	}
    @Override
    public boolean isAccountNonLocked(){return isAccountNonLocked;}

}
