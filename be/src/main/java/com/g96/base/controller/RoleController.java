package com.g96.base.controller;

import com.g96.base.dto.RoleDTO;
import com.g96.base.service.IRoleService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
public class RoleController {

    private final IRoleService roleService;
    public  RoleController(IRoleService roleService) {
        this.roleService = roleService;
    }

    @GetMapping
    public ResponseEntity<List<RoleDTO>> getRoleList() {
        List<RoleDTO> roles = roleService.getRoleList();
        return ResponseEntity.ok(roles);
    }
}