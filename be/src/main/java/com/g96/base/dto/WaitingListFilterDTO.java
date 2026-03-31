package com.g96.base.dto;
import com.g96.base.enums.Position;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WaitingListFilterDTO {

    // List các vị trí để hỗ trợ lọc đa lựa chọn
    private List<Position> positions;

    // Chuỗi tìm kiếm theo tên người chơi hoặc mô tả
    private String searchTerm;
}