package com.g96.base.config;

import java.util.Arrays;
import java.util.List;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.g96.base.security.jwt.CustomJwtAuthenticationConverter;
import com.g96.base.security.jwt.JwtAccessDeniedHandler;
import com.g96.base.security.jwt.JwtAlgorithmProvider;
import com.g96.base.security.jwt.JwtAuthenticationEntryPoint;
import com.g96.base.security.jwt.JwtBlacklistFilter;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.nimbusds.jose.util.Base64;

@Configuration
@EnableWebSecurity
public class SecurityConfiguration {

	@Value("${jwt.base64-secret}")
	private String jwtKey;

	@Value("${spring.cors.allowed-origins}")
	private String allowedOrigins;
	@Value("${spring.cors.allowed-methods}")
	private String allowedMethods;
	@Value("${spring.cors.allowed-headers}")
	private String allowedHeaders;
	@Value("${spring.cors.allow-credentials}")
	private boolean allowCredentials;

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder(10);
	}

	private final String[] publicEndpoints = {
			"/api/matches/global",
			"/payos-webhook/**",
			"/vnpay-ipn",
			"/vnpay-return", // Cho phép truy cập trang chủ
			"/api/test/**",
			"/api/enums/**",
			"/api/auth/**",
			"/api/auth/google",
			"/api/tournaments", // GET list tournaments - public
			"/api/tournaments/*/statuses", // GET tournament statuses - public
			"/api/tournaments/*/winner", // GET tournament winner - public
			"/api/tournaments/*", // GET single tournament detail - public (read-only)
			"/api/seasons", // Cho phép truy cập danh sách mùa giải cho filter
			"/api/discover/**", // Cho phép public access để discover/recommendations cho user chưa đăng nhập
			"/forgot-password",
			"/confirm-reset-password",
			"/reset-password",
			"/swagger-ui/**", // Cho phép truy cập Swagger UI
			"/v3/api-docs/**", // Cho phép truy cập tài liệu API
			"/swagger-resources/**", // Cho phép truy cập tài nguyên Swagger
			"/webjars/**",
			"swagger-ui.html", // Cho phép truy cập webjars
			"/login/**", // Cho phép truy cập login
			"/ws/**", // Cho phép truy cập WebSocket
			"/api/public/**"
	};

	private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
	private final JwtAccessDeniedHandler jwtAccessDeniedHandler;
	private final JwtAlgorithmProvider jwtAlgorithmProvider;
	private final CustomJwtAuthenticationConverter customJwtAuthenticationConverter;
	private final JwtBlacklistFilter jwtBlacklistFilter;

	public SecurityConfiguration(JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint,
			JwtAccessDeniedHandler jwtAccessDeniedHandler,
			JwtAlgorithmProvider jwtAlgorithmProvider,
			CustomJwtAuthenticationConverter customJwtAuthenticationConverter,
			JwtBlacklistFilter jwtBlacklistFilter) {
		this.jwtAuthenticationEntryPoint = jwtAuthenticationEntryPoint;
		this.jwtAccessDeniedHandler = jwtAccessDeniedHandler;
		this.jwtAlgorithmProvider = jwtAlgorithmProvider;
		this.customJwtAuthenticationConverter = customJwtAuthenticationConverter;
		this.jwtBlacklistFilter = jwtBlacklistFilter;
	}

	@Bean
	SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http
				.csrf(csrf -> csrf.disable())
				.cors(cors -> cors
						.configurationSource(corsConfigurationSource()))
				.sessionManagement(session -> session
						.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(authz -> authz
						.requestMatchers(publicEndpoints).permitAll()
						.requestMatchers("/api/tournaments/*/referees/**").authenticated() // Yêu cầu authentication cho
																							// referee endpoints
						.requestMatchers("/api/users/**")
						.hasAnyAuthority("PLAYER", "ADMIN", "TOURNAMENT_LEADER", "REFEREE")
						.anyRequest().authenticated())
				.oauth2ResourceServer(oauth2 -> oauth2
						.jwt(jwt -> jwt
								.decoder(jwtDecoder())
								.jwtAuthenticationConverter(jwtAuthenticationConverter()))
						.authenticationEntryPoint(jwtAuthenticationEntryPoint)
						.accessDeniedHandler(jwtAccessDeniedHandler)
						.bearerTokenResolver(bearerTokenResolver()));

		http.addFilterAfter(jwtBlacklistFilter, BearerTokenAuthenticationFilter.class);
		return http.build();
	}

	// Tùy chỉnh BearerTokenResolver để bỏ qua token cho các public endpoints
	@Bean
	BearerTokenResolver bearerTokenResolver() {
		return request -> {
			String requestPath = request.getRequestURI();
			AntPathMatcher matcher = new AntPathMatcher();

			// Luôn yêu cầu token cho referee endpoints
			if (matcher.match("/api/tournaments/*/referees/**", requestPath)) {
				return new DefaultBearerTokenResolver().resolve(request);
			}

			// Bỏ qua token cho các public endpoints khác
			boolean isPublicEndpoint = Arrays.stream(publicEndpoints)
					.anyMatch(pattern -> matcher.match(pattern, requestPath));
			if (isPublicEndpoint) {
				return null;
			}
			return new DefaultBearerTokenResolver().resolve(request);
		};
	}

	// Cấu hình JwtAuthenticationConverter để sử dụng
	// CustomJwtAuthenticationConverter
	// Chuyển đổi JWT thành Authentication với các quyền được tùy chỉnh
	private JwtAuthenticationConverter jwtAuthenticationConverter() {
		JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
		converter.setJwtGrantedAuthoritiesConverter(customJwtAuthenticationConverter);
		return converter;
	}

	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration corsConfiguration = new CorsConfiguration();
		corsConfiguration.setAllowedOrigins(List.of(allowedOrigins.split(","))); // Split by comma if multiple origins
		corsConfiguration.setAllowedMethods(List.of(allowedMethods.split(","))); // Split by comma if multiple methods
		corsConfiguration.setAllowedHeaders(List.of(allowedHeaders.split(","))); // Split by comma if multiple headers
		corsConfiguration.setAllowCredentials(allowCredentials); // Set allow credentials

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", corsConfiguration);
		return source;
	}

	// Cấu hình JwtDecoder để giải mã và xác thực JWT
	@Bean
	JwtDecoder jwtDecoder() {
		return NimbusJwtDecoder.withSecretKey(getSecretKey())
				.macAlgorithm(jwtAlgorithmProvider.getMacAlgorithm())
				.build();
	}

	// Giải mã chuỗi base64 thành SecretKey
	private SecretKey getSecretKey() {
		byte[] keyBytes = Base64.from(jwtKey).decode();
		return new SecretKeySpec(keyBytes, jwtAlgorithmProvider.getMacAlgorithm().getName());
	}

	// Cấu hình JwtEncoder để tạo JWT
	@Bean
	JwtEncoder jwtEncoder() {
		return new NimbusJwtEncoder(new ImmutableSecret<>(getSecretKey()));
	}

	// Cấu hình AuthenticationManager để sử dụng trong các service
	@Bean
	AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
		return config.getAuthenticationManager();
	}
}
