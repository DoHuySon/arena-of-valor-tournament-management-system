package com.g96.base.util.converter;

import com.g96.base.enums.Position;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Converter
public class PositionSetConverter implements AttributeConverter<Set<Position>, String> {

    private static final String SPLIT_CHAR = ",";

    @Override
    public String convertToDatabaseColumn(Set<Position> attribute) {
        if (attribute == null || attribute.isEmpty()) {
            return "";
        }
        return attribute.stream()
                .map(Position::name)
                .collect(Collectors.joining(SPLIT_CHAR));
    }

    @Override
    public Set<Position> convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isEmpty()) {
            return new HashSet<>();
        }
        return Arrays.stream(dbData.split(SPLIT_CHAR))
                .map(Position::valueOf)
                .collect(Collectors.toSet());
    }
}
