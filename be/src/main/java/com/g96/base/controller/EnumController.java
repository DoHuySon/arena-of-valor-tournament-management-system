package com.g96.base.controller;

import java.util.Arrays;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.enums.Position;
import com.g96.base.model.RestResponse;

@RequestMapping("/api/enums")
@RestController
public class EnumController {

    @GetMapping("/positions")
    public ResponseEntity<RestResponse<?>> getPositions() {
        var positions = Arrays.stream(Position.values())
                .map(pos -> Map.of(
                        "value", pos.name(),
                        "displayName", pos.getDisplayName()))
                .collect(Collectors.toList());

        return ResponseEntity.ok(
                RestResponse.builder()
                        .code(200)
                        .message("Success")
                        .data(positions)
                        .build());
    }
}
