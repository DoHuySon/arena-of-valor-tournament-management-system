package com.g96.base.dto;

import lombok.*;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TransactionMonthlyRevenueDTO {
    private int month;
    private int year;
    private long revenue;
}
