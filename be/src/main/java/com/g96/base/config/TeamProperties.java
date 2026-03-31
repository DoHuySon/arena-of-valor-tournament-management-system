package com.g96.base.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import lombok.Data;

@Data
@Configuration
@ConfigurationProperties(prefix = "team")
public class TeamProperties {
    private int maxMembers = 7; // Default value is 7
}