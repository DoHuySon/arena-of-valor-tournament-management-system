package com.g96.base.repository;

import java.util.List;

import com.g96.base.model.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.g96.base.model.User;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    User findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByPhoneNumber(String phoneNumber);

    boolean existsByIdentityCard(String identityCard);

    void deleteById(long id);

    List<User> findByNameContainingIgnoreCase(String name);

    /**
     * Tìm kiếm người dùng theo tên hoặc email
     */
    List<User> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(String name, String email);

    List<User> getUsersByRoleIs(Role role);

    List<User> findByRoleId(long roleId);

    Page<User> findByRole_Id(Long roleId, Pageable pageable);

    List<User> findByEmailContainingIgnoreCase(String email);

    /**
     * Count users by role name
     */
    @Query("SELECT COUNT(u) FROM User u WHERE u.role.name = :roleName")
    long countByRoleName(@Param("roleName") String roleName);
}
