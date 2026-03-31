package com.g96.base.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

@Data
public class SeasonDTO {
    private Long id;
    private String name;
    
    // Cập nhật định dạng ngày tháng để tương thích với nhiều định dạng từ frontend
    // Chấp nhận cả định dạng ISO đầy đủ và định dạng ngày tháng đơn giản
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd['T'HH:mm:ss[.SSS['Z']]]", timezone = "UTC")
    private LocalDateTime startDate;
    
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd['T'HH:mm:ss[.SSS['Z']]]", timezone = "UTC")
    private LocalDateTime endDate;
    
    // Số lượng giải đấu trong mùa giải này
    private Integer tournamentCount;
}